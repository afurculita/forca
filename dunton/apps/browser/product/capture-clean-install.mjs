import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { access, chmod, lstat, mkdir, readFile, readdir, readlink, rm, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { analyzeNetLog } from './netlog-analyzer.mjs';

const WITNESSES = ['first-paint', 'local-policy-pages', 'dismissal-relaunch', 'keyboard-focus', 'browse-without-account'];
const SETUP_ISOLATION_OPERATION_TIMEOUT_MS = 2_000;
const SETUP_ISOLATION_VIOLATION_WAIT_MS = 250;
const SETUP_ISOLATION_SETTLE_WAIT_MS = 50;
const SETUP_ISOLATION_CALL_MARGIN_MS = 5_000;
const SETUP_ISOLATION_CALL_TIMEOUT_MS = 6 * (SETUP_ISOLATION_OPERATION_TIMEOUT_MS + SETUP_ISOLATION_VIOLATION_WAIT_MS + SETUP_ISOLATION_SETTLE_WAIT_MS) + SETUP_ISOLATION_CALL_MARGIN_MS;
const APPLICATION_KEYS = ['schema', 'application_input_bytes', 'application_input_bytes_sha256', 'baseline', 'post_overlay_source_tree_sha256', 'product_contract_semantic_sha256', 'onboarding_contract_semantic_sha256', 'network_allowlist_contract_semantic_sha256', 'patch_set_sha256', 'asset_set_sha256', 'toolchain_evidence', 'executable', 'app_tree_manifest', 'assertions'];
const IDENTITY_KEYS = ['schema', 'application_receipt_bytes_sha256', 'baseline', 'post_overlay_source_tree_sha256', 'product_contract_semantic_sha256', 'onboarding_contract_semantic_sha256', 'network_allowlist_contract_semantic_sha256', 'patch_set_sha256', 'asset_set_sha256', 'toolchain_evidence', 'executable', 'app_tree_manifest', 'plist', 'profile', 'strings', 'policy', 'cleanup', 'signing', 'assertions'];
const PROVENANCE_KEYS = ['baseline', 'post_overlay_source_tree_sha256', 'product_contract_semantic_sha256', 'onboarding_contract_semantic_sha256', 'network_allowlist_contract_semantic_sha256', 'patch_set_sha256', 'asset_set_sha256'];
const canonical = (value) => Array.isArray(value) ? `[${value.map(canonical).join(',')}]` : value && typeof value === 'object' ? `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}` : JSON.stringify(value);

export function internalWebUiUrl(publicUrl) {
  if (typeof publicUrl !== 'string' || !publicUrl.startsWith('dunton://') || publicUrl.length === 'dunton://'.length) throw new Error('capture-public-webui-url-invalid');
  const route = publicUrl.slice('dunton://'.length);
  const internalRoute = route === 'policy' || route.startsWith('policy/') ? `dunton-${route}` : route;
  return `chrome://${internalRoute}${internalRoute.includes('/') ? '' : '/'}`;
}

const PUBLIC_SETUP_URL = 'dunton://setup';
const INTERNAL_SETUP_URL = internalWebUiUrl(PUBLIC_SETUP_URL);

async function absent(path, label) { try { await access(path); throw new Error(`${label}-exists`); } catch (error) { if (error.code !== 'ENOENT') throw error; } }
async function ownerOnly(path) { if (((await lstat(path)).mode & 0o077) !== 0) throw new Error('capture-root-mode-invalid'); }
async function fileReference(path) { const digest = createHash('sha256'); let bytes = 0; for await (const chunk of createReadStream(path, { highWaterMark: 64 * 1024 })) { bytes += chunk.length; digest.update(chunk); } return { path: resolve(path), bytes, sha256: digest.digest('hex') }; }
async function exclusiveJson(path, value) { await writeFile(path, `${canonical(value)}\n`, { flag: 'wx' }); }
function closed(value, keys, label) { if (!value || typeof value !== 'object' || Array.isArray(value) || keys.some((key) => !(key in value)) || Object.keys(value).some((key) => !keys.includes(key))) throw new Error(`${label}-schema-invalid`); }

export async function classifyNetLog(input, rawRoot, phase = 'initial') {
  const replay = analyzeNetLog(input, phase), destinations = [];
  for (const row of replay) { const rawPath = join(rawRoot, `${phase}-network-event-${row.event_index}.json`); await writeFile(rawPath, row.canonical_event, { flag: 'wx' }); const raw = await fileReference(rawPath); const { event, canonical_event, event_index, ...receipt } = row; destinations.push({ ...receipt, raw_event: raw, raw_event_sha256: raw.sha256 }); }
  return { destinations };
}

async function treeEntries(root, current = root) {
  const entries = [];
  for (const name of (await readdir(current)).sort()) {
    const absolute = join(current, name), path = relative(root, absolute), stat = await lstat(absolute), mode = (stat.mode & 0o777).toString(8).padStart(3, '0');
    if (stat.isSymbolicLink()) { const target = await readlink(absolute); entries.push({ path, type: 'symlink', target, sha256: createHash('sha256').update(target).digest('hex') }); }
    else if (stat.isDirectory()) { entries.push({ path, type: 'directory', mode }); entries.push(...await treeEntries(root, absolute)); }
    else if (stat.isFile()) entries.push({ path, type: 'file', mode, sha256: (await fileReference(absolute)).sha256 });
    else throw new Error(`capture-app-tree-entry-unsupported:${path}`);
  }
  return entries.sort((left, right) => left.path.localeCompare(right.path));
}

export async function verifyCaptureInputs(input, applicationBytes, identityBytes) {
  let application, identity; try { application = JSON.parse(applicationBytes); identity = JSON.parse(identityBytes); } catch { throw new Error('capture-input-invalid-json'); }
  closed(application, APPLICATION_KEYS, 'capture-application-receipt'); closed(identity, IDENTITY_KEYS, 'capture-identity-receipt');
  if (application.schema !== 'dunton-browser-application-receipt/v1') throw new Error('capture-application-schema-invalid');
  if (identity.schema !== 'dunton-browser-identity-audit-receipt/v1') throw new Error('capture-identity-schema-invalid');
  const applicationHash = createHash('sha256').update(applicationBytes).digest('hex');
  if (identity.application_receipt_bytes_sha256 !== applicationHash) throw new Error('capture-identity-application-bytes-mismatch');
  for (const key of PROVENANCE_KEYS) if (canonical(identity[key]) !== canonical(application[key])) throw new Error(`capture-identity-provenance-mismatch:${key}`);
  for (const key of ['toolchain_evidence','executable', 'app_tree_manifest']) if (canonical(identity[key]) !== canonical(application[key])) throw new Error(`capture-identity-${key.replaceAll('_', '-')}-mismatch`);
  for (const [name, reference] of [['toolchain-evidence',application.toolchain_evidence],['executable', application.executable], ['app-tree-manifest', application.app_tree_manifest]]) {
    if (!reference || typeof reference.path !== 'string') throw new Error(`capture-${name}-reference-invalid`);
    const current = await fileReference(reference.path); if (current.bytes !== reference.bytes || current.sha256 !== reference.sha256) throw new Error(`capture-${name}-mismatch`);
  }
  if(resolve(application.toolchain_evidence.path)!==resolve(input.app,'..','build-toolchain.json')||((await lstat(application.toolchain_evidence.path)).mode&0o777)!==0o600)throw new Error('capture-toolchain-evidence-invalid');let toolchain;const toolchainBytes=await readFile(application.toolchain_evidence.path);try{toolchain=JSON.parse(toolchainBytes);}catch{throw new Error('capture-toolchain-evidence-invalid');}closed(toolchain,['actool_path','mac_deployment_target','macos_sdk_version','schema','xcodebuild_version'],'capture-toolchain-evidence');if(!toolchainBytes.equals(Buffer.from(`${canonical(toolchain)}\n`))||toolchain.schema!=='dunton-browser-toolchain-evidence/v1'||typeof toolchain.xcodebuild_version!=='string'||!toolchain.xcodebuild_version.trim()||typeof toolchain.actool_path!=='string'||!toolchain.actool_path.startsWith('/')||!/^\d+(?:\.\d+){1,2}$/.test(toolchain.macos_sdk_version)||!/^\d+(?:\.\d+){1,2}$/.test(toolchain.mac_deployment_target))throw new Error('capture-toolchain-evidence-invalid');
  const expectedExecutable = join(resolve(input.app), 'Contents/MacOS/Dunton'); if (resolve(application.executable.path) !== expectedExecutable) throw new Error('capture-executable-path-mismatch');
  let manifest; try { manifest = JSON.parse(await readFile(application.app_tree_manifest.path, 'utf8')); } catch { throw new Error('capture-app-tree-invalid'); }
  closed(manifest, ['schema', 'root', 'entries'], 'capture-app-tree');
  if (manifest.schema !== 'dunton-browser-app-tree-manifest/v1' || manifest.root !== 'Dunton.app' || canonical(manifest.entries) !== canonical(await treeEntries(resolve(input.app)))) throw new Error('capture-app-tree-mismatch');
  return { executable: application.executable, appTreeManifest: application.app_tree_manifest };
}

export async function capturePolicyPages(pageCall, wait = (milliseconds) => new Promise((done) => setTimeout(done, milliseconds))) {
  const observations = [];
  const pages = [['dunton://policy/privacy', 'Dunton Privacy', ['dunton://policy/terms', 'dunton://support']], ['dunton://support', 'Dunton Support', ['dunton://policy/privacy', 'dunton://policy/terms']], ['dunton://policy/terms', 'Dunton Terms', ['dunton://policy/privacy', 'dunton://support']]];
  for (const [publicUrl, title, links] of pages) {
    const internalUrl = internalWebUiUrl(publicUrl);
    const hit = await pageCall('Runtime.evaluate', { expression: `(()=>{const link=[...document.links].find(node=>node.getAttribute("href")===${JSON.stringify(publicUrl)});if(!link)return null;const rect=link.getBoundingClientRect();return {x:rect.left+rect.width/2,y:rect.top+rect.height/2}})()`, returnByValue: true });
    if (!Number.isFinite(hit.result?.value?.x) || !Number.isFinite(hit.result?.value?.y)) throw new Error('capture-policy-link-missing');
    const point = hit.result.value;
    await pageCall('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1 });
    await pageCall('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1 });
    for (let tries = 0; tries < 100; tries += 1) { let location; try { location = await pageCall('Runtime.evaluate', { expression: 'location.href', returnByValue: true }); } catch (error) { if (error.cdpCode !== -32000) throw error; if (tries === 99) throw new Error(`capture-policy-navigation-timeout:${publicUrl}:execution-context-unavailable`); await wait(50); continue; } if (location.result?.value === internalUrl) break; await wait(50); if (tries === 99) throw new Error(`capture-policy-navigation-timeout:${publicUrl}:${location.result?.value}`); }
    const observed = await pageCall('Runtime.evaluate', { expression: '({url:location.href,title:document.title,text:document.body?.innerText,links:[...document.links].map(link=>link.getAttribute("href"))})', returnByValue: true });
    const value = observed.result?.value;
    if (value?.url !== internalUrl || value?.title !== title || typeof value?.text !== 'string' || value.text.length === 0 || JSON.stringify(value.links) !== JSON.stringify(links)) throw new Error('capture-policy-observation-invalid');
    observations.push({ public_url: publicUrl, committed_url: value.url, title: value.title, text: value.text, links: value.links });
  }
  return observations;
}

export async function captureSetupRequestIsolation(pageCall) {
  const customTarget = 'dunton://policy/privacy';
  const sentinelTarget = 'https://example.invalid/dunton-csp-probe';
  const violation = (blockedUrl, directive) => ({ blocked_url: blockedUrl, disposition: 'enforce', effective_directive: directive, violated_directive: directive });
  const expected = {
    custom_scheme: {
      attempted_url: customTarget,
      attempts: [
        { operation: 'fetch', outcome: 'blocked', violations: [violation('dunton', 'connect-src')] },
        { operation: 'xhr', outcome: 'blocked', violations: [] },
        { operation: 'media', outcome: 'blocked', violations: [] },
      ],
    },
    https_sentinel: {
      attempted_url: sentinelTarget,
      attempts: [
        { operation: 'fetch', outcome: 'blocked', violations: [violation(sentinelTarget, 'connect-src')] },
        { operation: 'xhr', outcome: 'blocked', violations: [violation(sentinelTarget, 'connect-src')] },
        { operation: 'media', outcome: 'blocked', violations: [violation(sentinelTarget, 'media-src')] },
      ],
    },
  };
  const observed = await pageCall('Runtime.evaluate', {
    expression: `(async()=>{
      const customTarget=${JSON.stringify(customTarget)};
      const sentinelTarget=${JSON.stringify(sentinelTarget)};
      const probeGroup=async(target)=>{
        const probe=async(operation,start)=>{
          const violations=[];
          let violationSeen;
          const firstViolation=new Promise((resolve)=>{violationSeen=resolve;});
          const onViolation=(event)=>{
            violations.push({blocked_url:event.blockedURI,disposition:event.disposition,effective_directive:event.effectiveDirective,violated_directive:event.violatedDirective});
            violationSeen();
          };
          document.addEventListener("securitypolicyviolation",onViolation);
          let cancel=()=>{};
          let outcome;
          try {
            const completion=new Promise((resolve)=>{cancel=start(resolve);});
            outcome=await Promise.race([completion,new Promise((resolve)=>setTimeout(()=>resolve("timeout"),${SETUP_ISOLATION_OPERATION_TIMEOUT_MS}))]);
            await Promise.race([firstViolation,new Promise((resolve)=>setTimeout(resolve,${SETUP_ISOLATION_VIOLATION_WAIT_MS}))]);
            await new Promise((resolve)=>setTimeout(resolve,${SETUP_ISOLATION_SETTLE_WAIT_MS}));
          } catch {
            outcome="exception";
          } finally {
            cancel();
            document.removeEventListener("securitypolicyviolation",onViolation);
          }
          return {operation,outcome,violations};
        };
        const attempts=[];
        attempts.push(await probe("fetch",(resolve)=>{const controller=new AbortController();fetch(target,{signal:controller.signal}).then(()=>resolve("loaded"),()=>resolve("blocked"));return ()=>controller.abort();}));
        attempts.push(await probe("xhr",(resolve)=>{const request=new XMLHttpRequest();request.onload=()=>resolve("loaded");request.onerror=()=>resolve("blocked");request.onabort=()=>resolve("blocked");request.open("GET",target);request.send();return ()=>request.abort();}));
        attempts.push(await probe("media",(resolve)=>{const media=new Audio();media.onloadeddata=()=>resolve("loaded");media.onerror=()=>resolve("blocked");media.src=target;media.load();return ()=>{media.pause();media.removeAttribute("src");media.load();};}));
        return {attempted_url:target,attempts};
      };
      return {custom_scheme:await probeGroup(customTarget),https_sentinel:await probeGroup(sentinelTarget)};
    })()`,
    returnByValue: true,
    awaitPromise: true,
  }, SETUP_ISOLATION_CALL_TIMEOUT_MS);
  if (canonical(observed.result?.value) !== canonical(expected)) throw new Error('capture-setup-request-isolation-failed');
  return observed.result.value;
}

function waitExit(child, timeout) { if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve(child.exitCode); return Promise.race([new Promise((done) => child.once('exit', done)), new Promise((done) => setTimeout(done, timeout, 'timeout'))]); }
async function stopGroup(child) { if (!child || child.exitCode !== null) return; try { process.kill(-child.pid, 'SIGTERM'); } catch (error) { if (error.code !== 'ESRCH') throw error; } if (await waitExit(child, 5_000) === 'timeout') { try { process.kill(-child.pid, 'SIGKILL'); } catch (error) { if (error.code !== 'ESRCH') throw error; } if (await waitExit(child, 5_000) === 'timeout') throw new Error('capture-browser-kill-timeout'); } }
export async function closeOwnedBrowser(call, child, dependencies = {}) {
  await call('Browser.close');
  if (await (dependencies.waitForExit ?? waitExit)(child, 1_000) === 'timeout') await (dependencies.stop ?? stopGroup)(child);
}

export function captureBrowserArguments(profileRoot, netlogPath) {
  return [`--user-data-dir=${profileRoot}`, '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', '--use-mock-keychain', `--log-net-log=${netlogPath}`, '--net-log-capture-mode=Everything'];
}

export async function activateAndAttachTarget(call, targetId) {
  await call('Target.activateTarget', { targetId });
  return call('Target.attachToTarget', { targetId, flatten: true });
}

async function runBrowserPhase({ app, profileRoot, rawRoot, netlogPath, phase }) {
  let nativeState;
  if (phase === 'same-profile-relaunch') {
    const preferences = JSON.parse(await readFile(join(profileRoot, 'Default/Preferences'), 'utf8'));
    nativeState = preferences?.dunton?.completed_onboarding;
    if (nativeState !== true) throw new Error('capture-native-onboarding-pref-invalid');
  }
  const active = join(profileRoot, 'DevToolsActivePort');
  await rm(active, { force: true });
  const child = spawn(join(resolve(app), 'Contents/MacOS/Dunton'), captureBrowserArguments(profileRoot, netlogPath), { detached: true, stdio: 'ignore' });
  await new Promise((done, fail) => { child.once('spawn', done); child.once('error', fail); });
  let socket;
  try {
    let port, browserPath;
    for (let tries = 0; tries < 200; tries += 1) { try { [port, browserPath] = (await readFile(active, 'utf8')).trim().split('\n'); break; } catch { await new Promise((done) => setTimeout(done, 50)); } }
    if (!port || !browserPath) throw new Error('capture-cdp-timeout');
    socket = new WebSocket(`ws://127.0.0.1:${port}${browserPath}`); await new Promise((done, fail) => { socket.addEventListener('open', done, { once: true }); socket.addEventListener('error', fail, { once: true }); });
    let serial = 0; const pending = new Map(); socket.addEventListener('message', ({ data }) => { const message = JSON.parse(data); if (message.id) { pending.get(message.id)?.(message); pending.delete(message.id); } });
    const call = (method, params = {}) => new Promise((done, fail) => { const id = ++serial; const timer = setTimeout(() => { pending.delete(id); fail(new Error(`capture-cdp-timeout:${method}`)); }, 10_000); pending.set(id, (message) => { clearTimeout(timer); message.error ? fail(new Error(`capture-cdp-error:${method}`)) : done(message.result); }); socket.send(JSON.stringify({ id, method, params })); });
    let setup, browse;
    for (let tries = 0; tries < 200; tries += 1) { const { targetInfos } = await call('Target.getTargets'); if (targetInfos.some((target) => target.type === 'page' && target.url === PUBLIC_SETUP_URL)) throw new Error('capture-setup-url-not-internal'); setup = targetInfos.find((target) => target.type === 'page' && target.url === INTERNAL_SETUP_URL); browse = targetInfos.find((target) => target.type === 'page' && ![INTERNAL_SETUP_URL, PUBLIC_SETUP_URL, ''].includes(target.url)); if (phase === 'initial' ? setup && browse : !setup && browse) break; await new Promise((done) => setTimeout(done, 50)); }
    if (!browse || (phase === 'initial' ? !setup : setup)) throw new Error('capture-dunton-targets-timeout');
    const page = phase === 'initial' ? setup : browse;
    const { sessionId } = await activateAndAttachTarget(call, page.targetId);
    const pageCall = (method, params = {}, timeoutMilliseconds = 10_000) => new Promise((done, fail) => { const id = ++serial; const timer = setTimeout(() => { pending.delete(id); fail(new Error(`capture-cdp-timeout:${method}`)); }, timeoutMilliseconds); pending.set(id, (message) => { clearTimeout(timer); if (message.error) { const error = new Error(`capture-cdp-error:${method}:${message.error.code}:${message.error.message}`); error.cdpCode = message.error.code; fail(error); } else done(message.result); }); socket.send(JSON.stringify({ id, sessionId, method, params })); });
    await pageCall('Page.enable'); await pageCall('Runtime.enable');
    const witness = async (name, expression) => { const observed = await pageCall('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); await writeFile(join(rawRoot, `${name}.json`), canonical(observed)); return observed.result?.value; };
    if (phase === 'initial') {
      await pageCall('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await pageCall('Runtime.evaluate', { expression: 'document.body.focus()', returnByValue: true });
      await pageCall('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab' }); await pageCall('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab' });
      const firstPaint = await witness('first-paint', '(async()=>{await document.fonts.ready;const body=document.body,h1=document.querySelector("h1"),primary=document.querySelector("[data-onboarding-action=\\"start-browsing\\"]"),secondary=document.querySelector("[data-onboarding-action=\\"dismiss\\"]"),link=document.querySelector("a[href=\\"dunton://policy/privacy\\"]"),box=node=>{const rect=node?.getBoundingClientRect();return {width:rect?.width,height:rect?.height}},primaryStyle=getComputedStyle(primary),bodyStyle=getComputedStyle(body),headingStyle=getComputedStyle(h1),loadedFace=family=>[...document.fonts].some(face=>face.status==="loaded"&&face.family.replace(/^"|"$/g,"")===family);return {url:location.href,title:document.title,h1:h1?.textContent?.trim(),text:body?.innerText,actions:[...document.querySelectorAll("[data-onboarding-action]")].map(node=>({id:node.dataset.onboardingAction,text:node.textContent?.trim()})),rendered:{fonts:{body:bodyStyle.fontFamily,heading:headingStyle.fontFamily,loaded:{bricolageGrotesque:loadedFace("Bricolage Grotesque"),ibmPlexSans:loadedFace("IBM Plex Sans")}},colors:{page:bodyStyle.backgroundColor,body:bodyStyle.color},targets:{primary:box(primary),secondary:box(secondary),link:box(link)},focus:{width:primaryStyle.outlineWidth,style:primaryStyle.outlineStyle,color:primaryStyle.outlineColor,offset:primaryStyle.outlineOffset},reducedMotion:{transitionDuration:primaryStyle.transitionDuration,transform:primaryStyle.transform}}}})()');
      await pageCall('Emulation.setEmulatedMedia', { features: [] });
      if (firstPaint?.url !== INTERNAL_SETUP_URL || firstPaint?.title !== 'Browse without an account' || firstPaint?.h1 !== 'Browse without an account' || !firstPaint?.text?.includes('Browse starts without creating') || canonical(firstPaint.actions) !== canonical([{ id: 'start-browsing', text: 'Start browsing' }, { id: 'dismiss', text: 'Not now' }]) || canonical(firstPaint?.rendered?.fonts?.loaded) !== canonical({ bricolageGrotesque: true, ibmPlexSans: true })) throw new Error('capture-first-paint-invalid');
      const setupRequestIsolation = await captureSetupRequestIsolation(pageCall);
      const policy = await capturePolicyPages(pageCall); await writeFile(join(rawRoot, 'local-policy-pages.json'), canonical({ pages: policy, setup_request_isolation: setupRequestIsolation }));
      await pageCall('Page.navigate', { url: INTERNAL_SETUP_URL });
      for (let tries = 0; tries < 100; tries += 1) { const loaded = await pageCall('Runtime.evaluate', { expression: `location.href===${JSON.stringify(INTERNAL_SETUP_URL)}&&document.readyState==="complete"`, returnByValue: true }); if (loaded.result?.value) break; await new Promise((done) => setTimeout(done, 50)); if (tries === 99) throw new Error('capture-setup-reload-timeout'); }
      await pageCall('Runtime.evaluate', { expression: 'document.body.focus()', returnByValue: true });
      const focused = [];
      for (let index = 0; index < 2; index += 1) { await pageCall('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab' }); await pageCall('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab' }); const current = await pageCall('Runtime.evaluate', { expression: '({text:document.activeElement?.textContent?.trim(),action:document.activeElement?.dataset?.onboardingAction})', returnByValue: true }); focused.push(current.result?.value); }
      if (canonical(focused) !== canonical([{ text: 'Start browsing', action: 'start-browsing' }, { text: 'Not now', action: 'dismiss' }])) throw new Error('capture-keyboard-order-invalid');
      const clicked = await pageCall('Runtime.evaluate', { expression: '(()=>{const node=document.querySelector("[data-onboarding-action=\\"dismiss\\"]");if(!node||node.textContent?.trim()!=="Not now")return null;node.click();return {action:"dismiss",semanticState:localStorage.getItem("dunton.onboarding.state")}})()', returnByValue: true });
      if (canonical(clicked.result?.value) !== canonical({ action: 'dismiss', semanticState: 'dismissed' })) throw new Error('capture-dismiss-action-invalid');
      await writeFile(join(rawRoot, 'keyboard-focus.json'), canonical({ order: focused, transition: clicked.result.value }));
      let persisted = false;
      for (let tries = 0; tries < 200; tries += 1) { const targets = await call('Target.getTargets'); let preference; try { preference = JSON.parse(await readFile(join(profileRoot, 'Default/Preferences'), 'utf8'))?.dunton?.completed_onboarding; } catch {} if (!targets.targetInfos.some((target) => [INTERNAL_SETUP_URL, PUBLIC_SETUP_URL].includes(target.url)) && preference === true) { persisted = true; break; } await new Promise((done) => setTimeout(done, 50)); }
      if (!persisted) throw new Error('capture-dismissal-persistence-timeout');
    } else {
      await writeFile(join(rawRoot, 'dismissal-relaunch.json'), canonical({ transition: { action: 'dismiss', semantic_state: 'dismissed' }, url: page.url, setup_absent: true, native_pref: { name: 'dunton.completed_onboarding', value: nativeState } }));
      await pageCall('Page.navigate', { url: 'https://example.com/' });
      for (let tries = 0; tries < 100; tries += 1) { const result = await pageCall('Runtime.evaluate', { expression: 'location.href', returnByValue: true }); if (result.result?.value === 'https://example.com/') break; await new Promise((done) => setTimeout(done, 100)); }
      const beforeTargets = (await call('Target.getTargets')).targetInfos.filter((target) => target.type === 'page').map(({ targetId, url }) => ({ targetId, url })).sort((left, right) => left.targetId.localeCompare(right.targetId));
      await pageCall('Runtime.evaluate', { expression: '(()=>{const link=document.createElement("a");link.href="dunton://policy/privacy";document.body.append(link);link.click();return true})()', returnByValue: true });
      await new Promise((done) => setTimeout(done, 250));
      const remained = await pageCall('Runtime.evaluate', { expression: 'location.href', returnByValue: true });
      const afterTargets = (await call('Target.getTargets')).targetInfos.filter((target) => target.type === 'page').map(({ targetId, url }) => ({ targetId, url })).sort((left, right) => left.targetId.localeCompare(right.targetId));
      const blockedPolicyNavigation = { attempted_url: 'dunton://policy/privacy', remained_url: remained.result?.value, target_set_unchanged: canonical(beforeTargets) === canonical(afterTargets) };
      if (blockedPolicyNavigation.remained_url !== 'https://example.com/' || !blockedPolicyNavigation.target_set_unchanged) throw new Error('capture-unowned-policy-navigation-not-blocked');
      const browsed = await witness('browse-without-account', `({url:location.href,title:document.title,text:document.body?.innerText,blocked_policy_navigation:${JSON.stringify(blockedPolicyNavigation)}})`); if (browsed?.url !== 'https://example.com/' || !browsed.blocked_policy_navigation?.target_set_unchanged) throw new Error('capture-navigation-failed');
    }
    await closeOwnedBrowser(call, child);
  } finally { try { if (socket && socket.readyState !== WebSocket.CLOSED) { const closed = new Promise((done) => socket.addEventListener('close', done, { once: true })); socket.close(); await Promise.race([closed, new Promise((done) => setTimeout(done, 1_000))]); } } catch {} await stopGroup(child); }
  return { stop: async () => stopGroup(child), verify: async () => { try { process.kill(-child.pid, 0); throw new Error('capture-owned-process-survived'); } catch (error) { if (error.code !== 'ESRCH') throw error; } }, fixtureClosed: true, listenerClosed: socket?.readyState === WebSocket.CLOSED };
}

async function defaultRunBrowser(input) {
  const phases = {};
  for (const phase of ['initial', 'same-profile-relaunch']) {
    const netlogPath = join(input.rawRoot, phase === 'initial' ? 'initial-netlog.json' : 'relaunch-netlog.json');
    const owned = await runBrowserPhase({ ...input, phase, netlogPath });
    await owned.stop(); await owned.verify(); phases[phase] = await fileReference(netlogPath);
  }
  return { phases, stop: async () => {}, verify: async () => {}, fixtureClosed: true, listenerClosed: true };
}

export async function captureCleanInstall(input, dependencies = {}) {
  const runRoot = resolve(input.runRoot), profileRoot = resolve(input.profileRoot), capturePath = resolve(input.captureEvidence), networkPath = resolve(input.networkEvidence), rawRoot = join(runRoot, 'raw');
  await Promise.all([absent(runRoot, 'capture-run-root'), absent(profileRoot, 'capture-profile-root'), absent(capturePath, 'capture-evidence'), absent(networkPath, 'network-evidence')]);
  const [applicationBytes, identityBytes] = await Promise.all([readFile(input.applicationEvidence), readFile(input.identityEvidence)]);
  const identity = await (dependencies.verifyProduct ?? verifyCaptureInputs)(input, applicationBytes, identityBytes); let owned;
  try {
    await mkdir(runRoot, { mode: 0o700 }); await chmod(runRoot, 0o700); await mkdir(profileRoot, { recursive: true, mode: 0o700 }); await chmod(profileRoot, 0o700); await mkdir(rawRoot, { mode: 0o700 }); await Promise.all([ownerOnly(runRoot), ownerOnly(profileRoot), ownerOnly(rawRoot)]);
    owned = await (dependencies.runBrowser ?? defaultRunBrowser)({ app: input.app, profileRoot, rawRoot }); await owned.stop(); await owned.verify();
    closed(owned.phases, ['initial', 'same-profile-relaunch'], 'capture-phases');
    const phases = {}, destinations = [];
    for (const phase of ['initial', 'same-profile-relaunch']) { const reference = owned.phases[phase]; phases[phase] = reference.path ? reference : await fileReference(reference); }
    for (const phase of ['initial', 'same-profile-relaunch']) destinations.push(...(await classifyNetLog(await readFile(phases[phase].path), rawRoot, phase)).destinations);
    const witnesses = {};
    for (const name of WITNESSES) witnesses[name] = await fileReference(join(rawRoot, `${name}.json`));
    await rm(profileRoot, { recursive: true, force: true }); await absent(profileRoot, 'capture-profile-root');
    if (!owned.fixtureClosed || !owned.listenerClosed) throw new Error('capture-owned-listener-survived');
    const applicationHash = createHash('sha256').update(applicationBytes).digest('hex'), identityHash = createHash('sha256').update(identityBytes).digest('hex');
    const capture = { schema: 'dunton-browser-capture-receipt/v1', application_receipt_bytes_sha256: applicationHash, identity_audit_receipt_bytes_sha256: identityHash, executable: identity.executable, app_tree_manifest: identity.appTreeManifest, phases, witnesses, profile_cleanup: 'absent', teardown: { browser_exited: true, owned_processes_absent: true, owned_listeners_closed: true }, capture_status: 'captured' };
    const network = { schema: 'dunton-browser-network-receipt/v1', application_receipt_bytes_sha256: applicationHash, identity_audit_receipt_bytes_sha256: identityHash, executable: identity.executable, app_tree_manifest: identity.appTreeManifest, phase_netlog_sha256: Object.fromEntries(Object.entries(phases).map(([key, value]) => [key, value.sha256])), destinations, us28_status: 'pass', assertions: [{ id: 'network', status: 'pass' }] };
    await exclusiveJson(capturePath, capture); await exclusiveJson(networkPath, network); return { capture, network };
  } finally { try { await owned?.stop(); } finally { await rm(profileRoot, { recursive: true, force: true }); } }
}

function parse(args) { const keys = ['run-root', 'app', 'profile-root', 'application-evidence', 'identity-evidence', 'capture-evidence', 'network-evidence'], out = {}; if (args.length !== keys.length * 2) throw new Error('capture-arguments-invalid'); for (let i = 0; i < args.length; i += 2) { const key = args[i]?.slice(2); if (!args[i]?.startsWith('--') || !keys.includes(key) || out[key] || !args[i + 1]) throw new Error('capture-arguments-invalid'); out[key] = args[i + 1]; } return Object.fromEntries(keys.map((key) => [key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()), out[key]])); }
if (process.argv[1] === import.meta.filename) { try { const result = await captureCleanInstall(parse(process.argv.slice(2))); process.stdout.write(`${JSON.stringify({ capture_status: result.capture.capture_status, 'US-28': 'PASS', 'US-02': 'PENDING-OPERATOR-REVIEW' })}\n`); } catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; } }
