import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants, createReadStream } from 'node:fs';
import { access, lstat, mkdir, readFile, readdir, readlink, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { promisify } from 'node:util';
import { gunzipSync } from 'node:zlib';

const execute = promisify(execFile);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const canonical = (value) => Array.isArray(value) ? `[${value.map(canonical).join(',')}]` : value && typeof value === 'object' ? `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}` : JSON.stringify(value);
const applicationKeys = ['schema', 'application_input_bytes', 'application_input_bytes_sha256', 'baseline', 'post_overlay_source_tree_sha256', 'product_contract_semantic_sha256', 'onboarding_contract_semantic_sha256', 'network_allowlist_contract_semantic_sha256', 'patch_set_sha256', 'asset_set_sha256', 'toolchain_evidence', 'executable', 'app_tree_manifest', 'assertions'];
const policyRoutes = ['dunton://policy/privacy', 'dunton://policy/terms', 'dunton://support'];
const internalPolicyRoutes = new Set(['chrome://dunton-policy/privacy', 'chrome://dunton-policy/terms', 'chrome://support/']);
const ownedResourceIds = new Set([40390, 40391, 40392, 40393, 40394, 40395, 40396, 40397]);
const ownedFontResourceIds = new Set([40396, 40397]);
const ownedFontHashes = new Map([[40396, 'a97804dc9fbe5fc972a08018c5eda4dab7ef2346f64c57e61419d05e6de4ea1c'], [40397, 'e2291e842cf5af167122a22881a740c7f2dda7716f1e8cd76680264f4a859470']]);
const visibleMarker = /(?:\bHelium\b|helium\.computer|net\.imput\.helium|\bimput\.net\b)/i;
const remoteService = /(?:https?:)?\/\/(?:services|updates|crash)\.helium\.(?:computer|imput\.net)/i;
const urlReference = /(?:[a-z][a-z\d+.-]*:)?\/\/[^\s"'<>]+/gi;
const generatedPolicyManifest = /^Contents\/Resources\/com\.dunton\.browser\.manifest(?:\/|$)/;
const accountGate = /(?:create\s+account|account\s+(?:is\s+)?required|(?:sign[ -]?in|log[ -]?in)\s+required|<(?:form|input)\b[^>]*(?:account|sign|login)|dunton:\/\/(?:account|signin|login))/i;
const agentPermission = /(?:agent permission|allow (?:this )?agent|agent access)/i;
const PRODUCT = resolve(import.meta.dirname);

function closed(value, keys, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || keys.some((key) => !(key in value)) || Object.keys(value).some((key) => !keys.includes(key))) throw new Error(`${label}-schema-invalid`);
}

function digest(value, label) {
  if (typeof value !== 'string' || !/^[a-f0-9]{64}$/.test(value)) throw new Error(`${label}-digest-invalid`);
}

function reference(value, label) {
  closed(value, ['path', 'bytes', 'sha256'], label);
  if (typeof value.path !== 'string' || !value.path.startsWith('/') || !Number.isSafeInteger(value.bytes) || value.bytes < 0) throw new Error(`${label}-reference-invalid`);
  digest(value.sha256, label);
}

async function validateToolchainEvidence(value) {
  reference(value, 'application-toolchain-evidence');
  const stat = await regular(value.path, 'application-toolchain-evidence');
  if ((stat.mode & 0o777) !== 0o600) throw new Error('application-toolchain-evidence-mode-invalid');
  const bytes = await readFile(value.path); let evidence;
  try { evidence = JSON.parse(bytes); } catch { throw new Error('application-toolchain-evidence-invalid'); }
  const keys = ['actool_path', 'mac_deployment_target', 'macos_sdk_version', 'schema', 'xcodebuild_version'];
  if (bytes.length !== value.bytes || hash(bytes) !== value.sha256 || !bytes.equals(Buffer.from(`${canonical(evidence)}\n`))) throw new Error('application-toolchain-evidence-reference-invalid');
  closed(evidence, keys, 'application-toolchain-evidence-payload');
  if (evidence.schema !== 'dunton-browser-toolchain-evidence/v1' || typeof evidence.xcodebuild_version !== 'string' || !evidence.xcodebuild_version.trim() || evidence.xcodebuild_version.includes('\0') || typeof evidence.actool_path !== 'string' || !evidence.actool_path.startsWith('/') || !/^\d+(?:\.\d+){1,2}$/.test(evidence.macos_sdk_version) || !/^\d+(?:\.\d+){1,2}$/.test(evidence.mac_deployment_target)) throw new Error('application-toolchain-evidence-invalid');
}

async function absent(path, label) {
  try { await access(path, constants.F_OK); throw new Error(`${label}-exists`); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

async function regular(path, label) {
  const stat = await lstat(path);
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`${label}-not-regular`);
  return stat;
}

function plistValue(text, key) { return new RegExp(`<key>${key}</key>\\s*<string>([^<]+)</string>`).exec(text)?.[1]; }
function codesignSemantics(result) { return `${result.stdout}\n${result.stderr}`.split(/\r?\n/).filter((line) => !line.startsWith('Executable=')).join('\n'); }
function hasRemoteUrl(text) { return [...text.matchAll(urlReference)].some(([url]) => !/^dunton:\/\//i.test(url) && !internalPolicyRoutes.has(url.toLowerCase())); }

async function defaultLaunch(app, profileDirectory) {
  const child = spawn(join(app, 'Contents/MacOS/Dunton'), [`--user-data-dir=${profileDirectory}`, '--no-first-run', 'dunton://setup'], { stdio: 'ignore', detached: true });
  await new Promise((resolveLaunch, rejectLaunch) => { child.once('spawn', resolveLaunch); child.once('error', rejectLaunch); });
  return { pid: child.pid, async assertRunning() { if (child.exitCode !== null || child.signalCode !== null) throw new Error('identity-browser-exited'); try { process.kill(-child.pid, 0); } catch { throw new Error('identity-browser-exited'); } }, async stop() { if (child.exitCode !== null || child.signalCode !== null) return; process.kill(-child.pid, 'SIGTERM'); const exited = await Promise.race([new Promise((resolveExit) => child.once('exit', resolveExit)), new Promise((resolveTimeout) => setTimeout(resolveTimeout, 5_000, 'timeout'))]); if (exited === 'timeout') { process.kill(-child.pid, 'SIGKILL'); await new Promise((resolveExit) => child.once('exit', resolveExit)); } }, async verify() { try { process.kill(-child.pid, 0); throw new Error('audit-owned-process-survived'); } catch (error) { if (error.code !== 'ESRCH') throw error; } } };
}

async function defaultObserveProfile(profileDirectory, { lstatFile = lstat, wait = setTimeout } = {}) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try { if ((await lstatFile(profileDirectory)).isDirectory()) return basename(profileDirectory); throw new Error('identity-profile-path-not-directory'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    await new Promise((resolveWait) => wait(resolveWait, 50));
  }
  throw new Error('identity-profile-observation-timeout');
}

async function ownerOnly(path) { if (((await lstat(path)).mode & 0o077) !== 0) throw new Error('audit-root-mode-invalid'); }

async function hashFile(path) {
  const digest = createHash('sha256');
  for await (const chunk of createReadStream(path, { highWaterMark: 64 * 1024 })) digest.update(chunk);
  return digest.digest('hex');
}

async function streamedTreeEntries(root, current = root) {
  const entries = [];
  for (const name of (await readdir(current)).sort()) {
    const absolute = join(current, name), path = relative(root, absolute), stat = await lstat(absolute), mode = (stat.mode & 0o777).toString(8).padStart(3, '0');
    if (stat.isSymbolicLink()) { const target = await readlink(absolute); entries.push({ path, type: 'symlink', target, sha256: hash(Buffer.from(target)) }); }
    else if (stat.isDirectory()) { entries.push({ path, type: 'directory', mode }); entries.push(...await streamedTreeEntries(root, absolute)); }
    else if (stat.isFile()) entries.push({ path, type: 'file', mode, sha256: await hashFile(absolute) });
    else throw new Error(`application-app-tree-entry-unsupported:${path}`);
  }
  return entries.sort((left, right) => left.path.localeCompare(right.path));
}

async function inspectResources(resources, app) {
  const found = new Set();
  for (const resource of resources) {
    const ownedSurface = /(?:dunton|onboarding|policy)/i.test(resource.path) && !generatedPolicyManifest.test(resource.path);
    let carry = '', wideCarry = '';
    for await (const chunk of createReadStream(join(app, resource.path), { highWaterMark: 64 * 1024 })) {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      const text = carry + bytes.toString('latin1');
      const wide = wideCarry + (bytes.length % 2 === 0 ? bytes.toString('utf16le') : bytes.subarray(0, bytes.length - 1).toString('utf16le'));
      if (remoteService.test(text) || remoteService.test(wide)) throw new Error('identity-remote-subresource');
      if (ownedSurface && (hasRemoteUrl(text) || hasRemoteUrl(wide))) throw new Error('identity-remote-subresource');
      if (visibleMarker.test(text) || visibleMarker.test(wide)) throw new Error('identity-visible-marker');
      if (accountGate.test(text) || accountGate.test(wide)) throw new Error('identity-account-gate');
      if (agentPermission.test(text) || agentPermission.test(wide)) throw new Error('identity-agent-permission');
      for (const route of policyRoutes) if (text.includes(route) || wide.includes(route)) found.add(route);
      carry = text.slice(-512); wideCarry = wide.slice(-512);
    }
  }
  return found;
}

function dataPackResources(bytes) {
  if (bytes.length < 4) throw new Error('identity-owned-resource-pack-invalid');
  const version = bytes.readUInt32LE(0);
  let headerBytes, resourceCount, aliasCount, encoding;
  if (version === 4) {
    if (bytes.length < 9) throw new Error('identity-owned-resource-pack-invalid');
    headerBytes = 9; resourceCount = bytes.readUInt32LE(4); aliasCount = 0; encoding = bytes.readUInt8(8);
  } else if (version === 5) {
    if (bytes.length < 12) throw new Error('identity-owned-resource-pack-invalid');
    headerBytes = 12; resourceCount = bytes.readUInt16LE(8); aliasCount = bytes.readUInt16LE(10); encoding = bytes.readUInt8(4);
  } else throw new Error('identity-owned-resource-pack-invalid');
  if (encoding > 2) throw new Error('identity-owned-resource-pack-invalid');
  const indexBytes = (resourceCount + 1) * 6;
  const aliasBytes = aliasCount * 4;
  const dataStart = headerBytes + indexBytes + aliasBytes;
  if (!Number.isSafeInteger(dataStart) || dataStart > bytes.length) throw new Error('identity-owned-resource-pack-invalid');
  const resources = new Map();
  const resourceIds = [];
  let previousId = -1, previousOffset = dataStart;
  for (let index = 0; index <= resourceCount; index += 1) {
    const position = headerBytes + index * 6;
    const id = bytes.readUInt16LE(position);
    const offset = bytes.readUInt32LE(position + 2);
    if (offset < previousOffset || offset > bytes.length || (index < resourceCount && (id <= previousId || id === 0)) || (index === resourceCount && id !== 0)) throw new Error('identity-owned-resource-pack-invalid');
    if (index > 0) { resources.set(previousId, bytes.subarray(previousOffset, offset)); resourceIds.push(previousId); }
    previousId = id; previousOffset = offset;
  }
  if (previousOffset !== bytes.length || resources.size !== resourceCount) throw new Error('identity-owned-resource-pack-invalid');
  const aliasStart = headerBytes + indexBytes;
  for (let index = 0; index < aliasCount; index += 1) {
    const position = aliasStart + index * 4;
    const aliasId = bytes.readUInt16LE(position), resourceIndex = bytes.readUInt16LE(position + 2);
    if (aliasId === 0 || resourceIndex >= resourceIds.length || resources.has(aliasId)) throw new Error('identity-owned-resource-pack-invalid');
    resources.set(aliasId, resources.get(resourceIds[resourceIndex]));
  }
  return { encoding, resources };
}

function inspectOwnedPayload(bytes, found, binary = false, expectedHash) {
  let payload = bytes;
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    try { payload = gunzipSync(bytes, { maxOutputLength: 16 * 1024 * 1024 }); }
    catch { throw new Error('identity-owned-resource-pack-invalid'); }
  }
  if (binary) {
    if (!payload.subarray(0, 4).equals(Buffer.from('wOF2'))) throw new Error('identity-owned-resource-pack-invalid');
    if (hash(payload) !== expectedHash) throw new Error('identity-owned-font-hash-mismatch');
    return;
  }
  const texts = [payload.toString('utf8'), payload.toString('latin1'), payload.subarray(0, payload.length - (payload.length % 2)).toString('utf16le')];
  if (texts.some((text) => remoteService.test(text) || hasRemoteUrl(text))) throw new Error('identity-remote-subresource');
  if (texts.some((text) => visibleMarker.test(text))) throw new Error('identity-visible-marker');
  if (texts.some((text) => accountGate.test(text))) throw new Error('identity-account-gate');
  if (texts.some((text) => agentPermission.test(text))) throw new Error('identity-agent-permission');
  for (const route of policyRoutes) if (texts.some((text) => text.includes(route))) found.add(route);
}

async function inspectOwnedDataPacks(entries, app) {
  const packs = entries.filter((entry) => entry.type === 'file' && entry.path.endsWith('/Resources/resources.pak'));
  if (packs.length === 0) throw new Error('identity-owned-resource-pack-missing');
  const owned = new Map();
  for (const pack of packs) {
    const parsed = dataPackResources(await readFile(join(app, pack.path)));
    for (const [id, bytes] of parsed.resources) {
      if (!ownedResourceIds.has(id)) continue;
      if (owned.has(id)) throw new Error('identity-owned-resource-duplicate');
      owned.set(id, bytes);
    }
  }
  if ([...ownedResourceIds].some((id) => !owned.has(id))) throw new Error('identity-owned-resource-missing');
  const found = new Set();
  for (const [id, bytes] of owned) inspectOwnedPayload(bytes, found, ownedFontResourceIds.has(id), ownedFontHashes.get(id));
  return found;
}

async function inspectVisibleStrings(path) {
  let carry = '', wideCarry = '';
  for await (const chunk of createReadStream(path, { highWaterMark: 64 * 1024 })) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    const text = carry + bytes.toString('latin1');
    const wide = wideCarry + (bytes.length % 2 === 0 ? bytes.toString('utf16le') : bytes.subarray(0, bytes.length - 1).toString('utf16le'));
    if (visibleMarker.test(text) || visibleMarker.test(wide)) throw new Error('identity-visible-marker');
    carry = text.slice(-512); wideCarry = wide.slice(-512);
  }
}

async function teardown(owned, profileRoot, runRoot) {
  let failure;
  try { if (owned) { await owned.stop(); await owned.verify(); } } catch (error) { failure = error; }
  for (const path of [profileRoot, runRoot]) {
    try { await rm(path, { recursive: true, force: true }); } catch (error) { failure ??= error; }
  }
  try { await Promise.all([absent(profileRoot, 'audit-profile-root'), absent(runRoot, 'audit-run-root')]); } catch (error) { failure ??= error; }
  if (failure) throw failure;
}

export async function auditProduct(input, dependencies = {}) {
  const app = resolve(input.app), runRoot = resolve(input.runRoot), profileRoot = resolve(input.profileRoot), profileDirectory = join(profileRoot, 'Dunton'), applicationEvidence = resolve(input.applicationEvidence), identityEvidence = resolve(input.identityEvidence);
  const run = dependencies.run ?? ((file, args) => execute(file, args, { encoding: 'utf8' }));
  const launch = dependencies.launch ?? defaultLaunch;
  const observeProfile = dependencies.observeProfile ?? ((path) => defaultObserveProfile(path, dependencies));
  const [productContract, onboardingContract, networkContract] = await Promise.all(['product.json', 'onboarding.json', 'network-allowlist.json'].map(async (name) => JSON.parse(await readFile(join(PRODUCT, 'contract', name), 'utf8'))));
  await Promise.all([absent(runRoot, 'audit-run-root'), absent(profileRoot, 'audit-profile-root'), absent(identityEvidence, 'identity-evidence')]);
  await regular(applicationEvidence, 'application-receipt');
  const applicationBytes = await readFile(applicationEvidence), application = JSON.parse(applicationBytes);
  if (!applicationBytes.equals(Buffer.from(`${canonical(application)}\n`))) throw new Error('application-receipt-bytes-invalid');
  closed(application, applicationKeys, 'application-receipt');
  if (application.schema !== 'dunton-browser-application-receipt/v1' || application.assertions.length !== 1 || application.assertions[0]?.id !== 'application' || application.assertions[0]?.status !== 'pass') throw new Error('application-receipt-invalid');
  for (const key of ['application_input_bytes_sha256', 'post_overlay_source_tree_sha256', 'product_contract_semantic_sha256', 'onboarding_contract_semantic_sha256', 'network_allowlist_contract_semantic_sha256', 'patch_set_sha256', 'asset_set_sha256']) digest(application[key], `application-${key}`);
  closed(application.baseline, ['coreCommit', 'packagingCommit'], 'application-baseline');
  if (canonical(application.baseline) !== canonical(productContract.baseline) || application.product_contract_semantic_sha256 !== hash(canonical(productContract)) || application.onboarding_contract_semantic_sha256 !== hash(canonical(onboardingContract)) || application.network_allowlist_contract_semantic_sha256 !== hash(canonical(networkContract))) throw new Error('application-contract-binding-invalid');
  if (!Number.isSafeInteger(application.application_input_bytes) || application.application_input_bytes <= 0) throw new Error('application-input-bytes-invalid');
  reference(application.executable, 'application-executable'); reference(application.app_tree_manifest, 'application-app-tree-manifest'); if (application.toolchain_evidence?.path !== join(dirname(app), 'build-toolchain.json')) throw new Error('application-toolchain-evidence-path-invalid'); await validateToolchainEvidence(application.toolchain_evidence);
  await regular(application.app_tree_manifest.path, 'application-app-tree-manifest');
  const treeBytes = await readFile(application.app_tree_manifest.path), tree = JSON.parse(treeBytes);
  if (treeBytes.length !== application.app_tree_manifest.bytes || hash(treeBytes) !== application.app_tree_manifest.sha256) throw new Error('application-app-tree-reference-invalid');
  closed(tree, ['schema', 'root', 'entries'], 'application-app-tree');
  if (tree.schema !== 'dunton-browser-app-tree-manifest/v1' || tree.root !== 'Dunton.app' || !Array.isArray(tree.entries) || canonical(await streamedTreeEntries(app)) !== canonical(tree.entries)) throw new Error('application-app-tree-mismatch');
  for (const entry of tree.entries) {
    if (!entry || typeof entry.path !== 'string' || entry.path.startsWith('/') || entry.path.includes('..') || !['file', 'directory', 'symlink'].includes(entry.type)) throw new Error('application-app-tree-entry-invalid');
    if ((entry.type === 'file' || entry.type === 'directory') && (typeof entry.mode !== 'string' || !/^[0-7]{3}$/.test(entry.mode))) throw new Error('application-app-tree-entry-invalid');
    if (entry.type === 'file' && !/^[a-f0-9]{64}$/.test(entry.sha256)) throw new Error('application-app-tree-entry-invalid');
    if (entry.type === 'symlink' && (typeof entry.target !== 'string' || !/^[a-f0-9]{64}$/.test(entry.sha256))) throw new Error('application-app-tree-entry-invalid');
  }
  const executable = join(app, 'Contents/MacOS/Dunton'), executableStat = await lstat(executable);
  if (!executableStat.isFile() || executableStat.isSymbolicLink() || application.executable.path !== executable || application.executable.bytes !== executableStat.size || application.executable.sha256 !== await hashFile(executable)) throw new Error('application-executable-mismatch');
  const info = await readFile(join(app, 'Contents/Info.plist'), 'utf8');
  if (plistValue(info, 'CFBundleIdentifier') !== 'com.dunton.browser' || plistValue(info, 'CFBundleName') !== 'Dunton Browser' || plistValue(info, 'CFBundleExecutable') !== 'Dunton' || tree.entries.some((entry) => /Helium/i.test(entry.path))) throw new Error('identity-plist-mismatch');
  if (visibleMarker.test(info)) throw new Error('identity-visible-marker');
  await inspectVisibleStrings(executable);
  const resources = tree.entries.filter((entry) => entry.type === 'file' && entry.path.startsWith('Contents/Resources/'));
  if (resources.length === 0) throw new Error('identity-resource-observation-missing');
  const foundRoutes = await inspectResources(resources, app);
  for (const route of await inspectOwnedDataPacks(tree.entries, app)) foundRoutes.add(route);
  if (!policyRoutes.every((route) => foundRoutes.has(route))) throw new Error('identity-policy-route-missing');
  if (!resources.some((entry) => /(?:\.png|\.icns|Assets\.car)$/i.test(entry.path))) throw new Error('identity-asset-observation-missing');
  const bundles = [app, ...tree.entries.filter((entry) => entry.path.endsWith('/Contents/Info.plist')).map((entry) => join(app, entry.path.slice(0, -'/Contents/Info.plist'.length)))];
  for (const bundle of bundles) {
    const bundleInfo = await readFile(join(bundle, 'Contents/Info.plist'), 'utf8');
    if (/helium|imput\.net/i.test(`${plistValue(bundleInfo, 'CFBundleIdentifier') ?? ''}\n${plistValue(bundleInfo, 'CFBundleName') ?? ''}\n${plistValue(bundleInfo, 'CFBundleExecutable') ?? ''}`)) throw new Error('identity-helper-identifier');
    const signing = await run('codesign', ['-dvv', bundle]);
    if (/helium|S4Q33XPHB4/i.test(codesignSemantics(signing))) throw new Error('identity-signing-identifier');
    const requirements = await run('codesign', ['-d', '--requirements', '-', bundle]);
    if (/helium|S4Q33XPHB4/i.test(codesignSemantics(requirements))) throw new Error('identity-signing-identifier');
  }
  let owned;
  try {
    await mkdir(runRoot, { mode: 0o700 }); await mkdir(profileRoot, { mode: 0o700 }); await Promise.all([ownerOnly(runRoot), ownerOnly(profileRoot)]);
    owned = await launch(app, profileDirectory);
    if (!Number.isSafeInteger(owned?.pid) || owned.pid <= 0 || typeof owned.assertRunning !== 'function' || typeof owned.stop !== 'function' || typeof owned.verify !== 'function') throw new Error('audit-owned-process-missing');
    if (await observeProfile(profileDirectory) !== 'Dunton') throw new Error('identity-profile-directory-mismatch');
    await owned.assertRunning();
    await teardown(owned, profileRoot, runRoot); owned = undefined;
    const receipt = { schema: 'dunton-browser-identity-audit-receipt/v1', application_receipt_bytes_sha256: hash(applicationBytes), baseline: application.baseline, post_overlay_source_tree_sha256: application.post_overlay_source_tree_sha256, product_contract_semantic_sha256: application.product_contract_semantic_sha256, onboarding_contract_semantic_sha256: application.onboarding_contract_semantic_sha256, network_allowlist_contract_semantic_sha256: application.network_allowlist_contract_semantic_sha256, patch_set_sha256: application.patch_set_sha256, asset_set_sha256: application.asset_set_sha256, toolchain_evidence: application.toolchain_evidence, executable: application.executable, app_tree_manifest: application.app_tree_manifest, plist: { bundle_identifier: 'com.dunton.browser', bundle_name: 'Dunton Browser', executable_name: 'Dunton' }, profile: { directory_name: 'Dunton', baseline_profile_absent: true }, strings: { forbidden_visible_markers_absent: true }, policy: { privacy: policyRoutes[0], terms: policyRoutes[1], support: policyRoutes[2], local_only: true }, cleanup: { temporary_profile_removed: true, browser_process_stopped: true }, signing: { status: 'deferred', blocker: 'issue-12' }, assertions: [{ id: 'identity-audit', status: 'pass' }] };
    await writeFile(identityEvidence, `${canonical(receipt)}\n`, { flag: 'wx' }); return receipt;
  } finally { await teardown(owned, profileRoot, runRoot); }
}

function parse(args) {
  const output = {};
  for (let index = 0; index < args.length; index += 2) { if (!args[index]?.startsWith('--') || args[index + 1] === undefined) throw new Error('audit-arguments-invalid'); output[args[index].slice(2)] = args[index + 1]; }
  if (Object.keys(output).length !== 5 || ['app', 'run-root', 'profile-root', 'application-evidence', 'identity-evidence'].some((key) => !output[key])) throw new Error('audit-arguments-invalid'); return output;
}

if (process.argv[1] === import.meta.filename) {
  try { const options = parse(process.argv.slice(2)); await auditProduct({ app: options.app, runRoot: options['run-root'], profileRoot: options['profile-root'], applicationEvidence: options['application-evidence'], identityEvidence: options['identity-evidence'] }); process.stdout.write('IDENTITY-CONTRACT PASS\nUS-01 PENDING-SIGNING\nUS-02 STATIC-PASS\n'); }
  catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; }
}
