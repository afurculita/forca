import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { assertClosed, canonicalJson, sha256File, verifyArchive } from './lib.mjs';
import { validateCumulativeEvidence, validateHostRecord, validateJournalRecord, validateRawManifest } from './capture-browse.mjs';

const HASH = /^[a-f0-9]{64}$/;
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const REASONS = ['objective-allocation-passed','awaiting-native-review','native-review-passed','native-review-failed','allocation-regression','baseline-unavailable','operational-observations-passed','authority-observer-unavailable','account-gate-not-provable','browse-controls-passed','assist-workbench-deferred'];
const closed = (value, keys, label) => assertClosed(value, keys, label);
const fail = (reason) => { throw new Error(reason); };
const safePath = (value) => typeof value === 'string' && value.length > 0 && !value.startsWith('/') && !value.split('/').includes('..');
const digest = (value) => createHash('sha256').update(canonicalJson(value)).digest('hex');
const exact = (a, b) => canonicalJson(a) === canonicalJson(b);
const finite = (value) => typeof value === 'number' && Number.isFinite(value);
const positive = (value) => finite(value) && value > 0;

function millionths(value, reason = 'browse-geometry:overprecision') {
  if (!finite(value)) fail(reason);
  const text = String(value);
  if (!/^-?(?:0|[1-9]\d*)(?:\.\d{1,6})?$/.test(text)) fail(reason);
  const negative = text.startsWith('-'); const [whole, fraction = ''] = text.replace('-', '').split('.');
  const result = BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, '0'));
  return negative ? -result : result;
}

const roundHalfAway = (numerator, denominator = 1_000_000_000_000n) => {
  const negative = numerator < 0n; const absolute = negative ? -numerator : numerator;
  const rounded = (absolute * 2n + denominator) / (denominator * 2n);
  return Number(negative ? -rounded : rounded);
};

const rectangle = (value, label, allowZero = false) => {
  closed(value, ['x','y','width','height'], label);
  for (const key of ['x','y','width','height']) millionths(value[key]);
  if ((allowZero ? value.width < 0 || value.height < 0 : value.width <= 0 || value.height <= 0)) fail(`browse-geometry:${label}-bounds`);
};

export function validateGeometryRecord(value, context) {
  closed(value, ['schema','run_id','transaction_id','subject','sequence','sample','observed_at','captured_at','display','window','renderer','viewport','screenshot'], 'geometry record');
  if (value.schema !== 'dunton-browser-geometry/v1' || !RFC3339.test(value.observed_at) || !RFC3339.test(value.captured_at)) fail('browse-geometry:record');
  for (const key of ['run_id','transaction_id','subject','sequence','sample']) if (value[key] !== context[key]) fail(`browse-geometry:${key.replaceAll('_','-')}-mismatch`);
  closed(value.display, ['id','backing_scale_factor','frame_points'], 'geometry display'); rectangle(value.display.frame_points, 'display');
  closed(value.window, ['id','owner_pid','display_id','bounds_points'], 'geometry window'); rectangle(value.window.bounds_points, 'window');
  closed(value.renderer, ['ax_node_key','role','identifier','bounds_points'], 'geometry renderer'); rectangle(value.renderer.bounds_points, 'renderer');
  closed(value.viewport, ['target_id','inner_width_css_px','inner_height_css_px','device_pixel_ratio','browser_zoom_factor'], 'geometry viewport');
  closed(value.screenshot, ['path','bytes','sha256'], 'geometry screenshot');
  if (typeof value.display.id !== 'string' || !positive(value.display.backing_scale_factor) || value.window.id !== context.binding.cg_window_id || value.window.owner_pid !== context.binding.root_pid || value.window.display_id !== value.display.id) fail('browse-geometry:display-window-mismatch');
  if (value.viewport.target_id !== context.active_target_id) fail('browse-geometry:target-mismatch');
  if (value.renderer.role !== 'AXWebArea' || !HASH.test(value.renderer.ax_node_key) || (value.renderer.identifier !== null && typeof value.renderer.identifier !== 'string')) fail('browse-geometry:renderer');
  for (const key of ['inner_width_css_px','inner_height_css_px','device_pixel_ratio','browser_zoom_factor']) if (!positive(value.viewport[key])) fail('browse-geometry:viewport');
  const dpr = millionths(value.viewport.device_pixel_ratio); const scale = millionths(value.display.backing_scale_factor); const zoom = millionths(value.viewport.browser_zoom_factor);
  if (dpr * 1_000_000n !== scale * zoom) fail('browse-geometry:scale-zoom-mismatch');
  const contains = (outer, inner) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
  if (!contains(value.display.frame_points, value.window.bounds_points)) fail('browse-geometry:cross-display-bounds');
  if (!contains(value.window.bounds_points, value.renderer.bounds_points)) fail('browse-geometry:renderer-window-mismatch');
  if (!safePath(value.screenshot.path) || value.screenshot.path !== context.screenshot.path || value.screenshot.bytes !== context.screenshot.bytes || value.screenshot.sha256 !== context.screenshot.sha256) fail('browse-geometry:screenshot-mismatch');
  const derived = deriveGeometry(value);
  if (derived.renderer_backing_px.width !== derived.viewport_backing_px.width || derived.renderer_backing_px.height !== derived.viewport_backing_px.height) fail('browse-geometry:renderer-viewport-mismatch');
  return value;
}

export function deriveGeometry(value) {
  const scale = millionths(value.display.backing_scale_factor); const dpr = millionths(value.viewport.device_pixel_ratio);
  const convert = (number, factor) => roundHalfAway(millionths(number) * factor);
  const rect = (row) => { const x=millionths(row.x); const y=millionths(row.y); const width=millionths(row.width); const height=millionths(row.height); const left=roundHalfAway(x*scale); const top=roundHalfAway(y*scale); const right=roundHalfAway((x+width)*scale); const bottom=roundHalfAway((y+height)*scale); return { left, top, right, bottom, width:right-left, height:bottom-top }; };
  const window = rect(value.window.bounds_points); const renderer = rect(value.renderer.bounds_points);
  const viewport = { width: convert(value.viewport.inner_width_css_px, dpr), height: convert(value.viewport.inner_height_css_px, dpr) };
  return { window_backing_px: window, renderer_backing_px: renderer, viewport_backing_px: viewport, edge_backing_px: { left: renderer.left-window.left, right: window.right-renderer.right, top: renderer.top-window.top, bottom: window.bottom-renderer.bottom }, edge_css_px: Object.fromEntries(Object.entries({ left: renderer.left-window.left, right: window.right-renderer.right, top: renderer.top-window.top, bottom: window.bottom-renderer.bottom }).map(([key, pixels]) => [key, pixels/value.viewport.device_pixel_ratio])) };
}

const targetIds = (state) => state.target_observations.map(({target_id})=>target_id);
const targetSessions = (state) => state.target_observations.map(({target_id,session_id})=>({target_id,session_id}));
export function validateControlEffect(row, previous, fixtureUrls) {
  const reason=(predicate)=>`browse-replay:${row.sample}:${predicate}`; const before=row.before; const after=row.after;
  if (row.sample==='fresh-launch') { if (before.status!=='not-launched') fail(reason('prelaunch')); if (after.url!==fixtureUrls.a || after.title!=='Browse A') fail(reason('fixture-a')); return row; }
  if (!exact(before,previous)) fail(reason('starting-state'));
  const sameTarget=()=>{ if (before.active_target_id!==after.active_target_id) fail(reason('active-target')); };
  const sameTargets=()=>{ if (!exact(targetIds(before),targetIds(after))) fail(reason('target-set')); };
  const sameSessions=()=>{ if (!exact(targetSessions(before),targetSessions(after))) fail(reason('target-session-set')); };
  const sameHistory=()=>{ if (!exact(before.history.entries,after.history.entries)) fail(reason('history-entries')); };
  if (row.sample==='address-entry') { sameTarget(); sameSessions(); if (after.url!==fixtureUrls.b) fail(reason('url')); if (after.title!=='Browse B') fail(reason('title')); if (after.history.current_index!==before.history.current_index+1) fail(reason('history-index')); }
  else if (row.sample==='back' || row.sample==='forward') { sameTarget(); sameTargets(); sameSessions(); sameHistory(); const backward=row.sample==='back'; if (after.url!==(backward?fixtureUrls.a:fixtureUrls.b)) fail(reason('url')); if (after.title!==(backward?'Browse A':'Browse B')) fail(reason('title')); if (after.history.current_index!==before.history.current_index+(backward?-1:1)) fail(reason('history-index')); }
  else if (row.sample==='reload') { sameTarget(); sameTargets(); sameSessions(); sameHistory(); if (after.url!==before.url || after.title!==before.title || after.history.current_index!==before.history.current_index) fail(reason('state')); }
  else if (row.sample==='tab-open') { if (after.target_observations.length!==before.target_observations.length+1 || after.active_target_id===before.active_target_id) fail(reason('target-created')); }
  else if (row.sample==='tab-switch') { sameTargets(); sameSessions(); if (after.active_target_id===before.active_target_id) fail(reason('active-target')); }
  else if (row.sample==='tab-close') { if (row.effect.intermediate_states.length!==1 || row.effect.intermediate_states[0].after_step!==0) fail(reason('intermediate-state')); if (after.target_observations.length!==before.target_observations.length-1) fail(reason('target-destroyed')); }
  else if (row.sample==='download') { if (!row.effect.download || row.effect.events.length!==1) fail(reason('download')); }
  else if (row.sample==='downloads') { if (after.url!=='chrome://downloads/' || after.title.length===0 || after.downloads?.items?.length!==1) fail(reason('downloads-webui')); }
  else if (row.sample==='extensions') { if (after.url!=='chrome://extensions/' || after.title.length===0) fail(reason('extensions-webui')); }
  else if (row.sample==='settings') { if (after.url!=='chrome://settings/' || after.title.length===0) fail(reason('settings-webui')); }
  else fail(reason('unknown-sample'));
  return row;
}

export function compareGeometry(helium, dunton) {
  for (const key of ['id','backing_scale_factor']) if (helium.display[key] !== dunton.display[key]) fail('browse-geometry:baseline-display-mismatch');
  if (!exact(helium.display.frame_points, dunton.display.frame_points) || helium.viewport.device_pixel_ratio !== dunton.viewport.device_pixel_ratio || helium.viewport.browser_zoom_factor !== dunton.viewport.browser_zoom_factor || !exact(helium.window.bounds_points, dunton.window.bounds_points)) fail('browse-geometry:baseline-window-mismatch');
  const left = deriveGeometry(helium); const right = deriveGeometry(dunton);
  for (const edge of ['left','right','top','bottom']) if (right.edge_backing_px[edge] - left.edge_backing_px[edge] > 0) fail(`browse-geometry:${edge}-increment`);
  for (const dimension of ['width','height']) if (left.viewport_backing_px[dimension] - right.viewport_backing_px[dimension] > 0) fail(`browse-geometry:viewport-${dimension}-increment`);
  return { edge_backing_px: right.edge_backing_px, edge_css_px: right.edge_css_px, viewport_reduction: { width: helium.viewport.inner_width_css_px-dunton.viewport.inner_width_css_px, height: helium.viewport.inner_height_css_px-dunton.viewport.inner_height_css_px } };
}

export function validateAccessibilityRecord(value, context, contract) {
  closed(value, ['schema','run_id','transaction_id','subject','sequence','sample','observed_at','binding','geometry','screenshot','nodes','forbidden_matches'], 'accessibility record');
  if (value.schema !== 'dunton-browser-accessibility/v1' || !RFC3339.test(value.observed_at)) fail('browse-accessibility:record');
  for (const key of ['run_id','transaction_id','subject','sequence','sample']) if (value[key] !== context[key]) fail(`browse-accessibility:${key.replaceAll('_','-')}`);
  closed(value.binding, ['root_pid','process_start','executable_path','executable_sha256','cg_window_id','cg_window_owner_pid'], 'accessibility binding');
  if (!exact(value.binding, context.binding)) fail('browse-accessibility:binding');
  for (const [key, expected] of [['geometry',context.geometry],['screenshot',context.screenshot]]) { closed(value[key], ['member_path','member_sha256'], `accessibility ${key}`); if (value[key].member_path !== expected.path || value[key].member_sha256 !== expected.sha256) fail(`browse-accessibility:${key}-binding`); }
  if (!Array.isArray(value.nodes) || !value.nodes.length) fail('browse-accessibility:nodes');
  const keys = new Set(); const nextSibling = new Map();
  value.nodes.forEach((node, index) => {
    closed(node, ['index','parent_index','sibling_index','role','identifier','name','bounds_points','visible','enabled','focused','value','node_key'], 'accessibility node');
    if (node.index !== index || (index === 0 ? node.parent_index !== null : !Number.isSafeInteger(node.parent_index) || node.parent_index >= index)) fail('browse-accessibility:preorder');
    if (index>0) { const allowed=new Set([index-1]); let ancestor=value.nodes[index-1].parent_index; while (ancestor!==null) { allowed.add(ancestor); ancestor=value.nodes[ancestor].parent_index; } if (!allowed.has(node.parent_index)) fail('browse-accessibility:preorder'); }
    const parent = node.parent_index === null ? null : value.nodes[node.parent_index]; const expectedSibling = nextSibling.get(node.parent_index) ?? 0;
    if (node.sibling_index !== expectedSibling) fail('browse-accessibility:sibling-order'); nextSibling.set(node.parent_index, expectedSibling + 1);
    if (typeof node.role !== 'string' || !node.role || (node.identifier !== null && typeof node.identifier !== 'string') || (node.name !== null && typeof node.name !== 'string') || typeof node.visible !== 'boolean' || (node.enabled !== null && typeof node.enabled !== 'boolean') || (node.focused !== null && typeof node.focused !== 'boolean') || !(node.value === null || ['string','number','boolean'].includes(typeof node.value)) || (typeof node.value === 'number' && !Number.isFinite(node.value))) fail('browse-accessibility:node-value');
    if (node.bounds_points !== null) rectangle(node.bounds_points, 'accessibility', true);
    const expectedKey = digest({ parent_key: parent?.node_key ?? null, parent_role: parent?.role ?? null, role: node.role, identifier: node.identifier, name: node.name, sibling_index: node.sibling_index });
    if (node.node_key !== expectedKey || keys.has(node.node_key)) fail('browse-accessibility:node-key'); keys.add(node.node_key);
  });
  const matches = [];
  for (const marker of contract.forbiddenSurfaceMarkers ?? []) for (const node of value.nodes) if ([node.name,node.value].some((item) => item !== null && String(item).toLowerCase().includes(marker.toLowerCase()))) matches.push({ marker, node_key: node.node_key });
  matches.sort((left, right) => left.marker.localeCompare(right.marker) || left.node_key.localeCompare(right.node_key));
  if (!exact(value.forbidden_matches, matches)) fail('browse-accessibility:forbidden-matches');
  return value;
}

const reference = (value, label) => { closed(value, ['path','bytes','sha256'], label); if (!safePath(value.path) || !Number.isSafeInteger(value.bytes) || value.bytes <= 0 || !HASH.test(value.sha256)) fail(`invalid ${label}`); };
const captureBinding = (value,label) => { closed(value,['path','bytes','sha256'],label); if (resolve(value.path)!==value.path||!Number.isSafeInteger(value.bytes)||value.bytes<=0||!HASH.test(value.sha256)) fail(`invalid ${label}`); };
export function validateMachineVerdict(value, bindings = {}) {
  closed(value, ['schema','generated_at','capture','archive','overall','stories'], 'machine verdict');
  if (value.schema !== 'dunton-browser-browse-machine-verdict/v1' || !RFC3339.test(value.generated_at) || value.overall !== 'PARTIAL') fail('invalid machine verdict');
  reference(value.capture, 'machine capture'); reference(value.archive, 'machine archive');
  if (bindings.capture && !exact(value.capture, bindings.capture)) fail('machine capture mismatch'); if (bindings.archive && !exact(value.archive, bindings.archive)) fail('machine archive mismatch');
  if (!Array.isArray(value.stories) || value.stories.map((story) => story?.id).join(',') !== 'US-03,US-04,US-05') fail('invalid machine story order');
  for (const story of value.stories) { closed(story, ['id','status','reasons','evidence','deferred_issues'], 'machine story'); if (!['pending-human','partial','not-provable','failed'].includes(story.status)) fail('invalid machine story status'); if (!Array.isArray(story.reasons)) fail('invalid machine story reasons'); const indexes = story.reasons.map((reason) => REASONS.indexOf(reason)); if (indexes.some((index) => index < 0) || indexes.some((index, i) => i && index <= indexes[i-1])) fail('invalid machine story reasons'); if (!Array.isArray(story.evidence) || story.evidence.some((item, index) => (reference(item, 'machine evidence'), index && story.evidence[index-1].path >= item.path))) fail('invalid machine story evidence'); if (!Array.isArray(story.deferred_issues) || story.deferred_issues.some((issue, index) => !Number.isSafeInteger(issue) || issue <= 0 || (index && story.deferred_issues[index-1] >= issue))) fail('invalid machine deferred issues'); }
  return value;
}

export function deriveStoryResults({ baselineAvailable=true, objectiveFailures=[], forbiddenProcesses=[], forbiddenIpc=[], forbiddenNetwork=[], accountGate, authorities=[], controlFailures=[] }) {
  const us03=baselineAvailable ? (objectiveFailures.length ? {status:'failed',reasons:['allocation-regression']} : {status:'pending-human',reasons:['objective-allocation-passed','awaiting-native-review']}) : {status:'not-provable',reasons:['baseline-unavailable']};
  const operationalFailure=forbiddenProcesses.length||forbiddenIpc.length||forbiddenNetwork.length||accountGate?.status==='observed-present'||authorities.some((row)=>row.status==='observed-present');
  const authorityUnavailable=authorities.some((row)=>row.status==='not-provable');
  const us04=operationalFailure ? {status:'failed',reasons:[]} : {status:'partial',reasons:['operational-observations-passed',...(authorityUnavailable?['authority-observer-unavailable']:[]),...(accountGate?.status==='not-provable'?['account-gate-not-provable']:[])]};
  const us05=controlFailures.length ? {status:'failed',reasons:[]} : {status:'partial',reasons:['browse-controls-passed','assist-workbench-deferred']};
  return {'US-03':us03,'US-04':us04,'US-05':us05};
}

export function parseValidateArgs(argv) {
  const names = new Map([['--capture-evidence','captureEvidence'],['--contract','contractPath'],['--repository-root','repositoryRoot'],['--verdict-output','verdictOutput']]);
  if (!Array.isArray(argv) || argv.length !== 8) fail('validate requires exactly four option/value pairs'); const result = {};
  for (let i=0;i<argv.length;i+=2) { const key=names.get(argv[i]); if (!key) fail(`unknown option: ${argv[i]}`); if (Object.hasOwn(result,key)) fail(`repeated option: ${argv[i]}`); if (typeof argv[i+1] !== 'string' || !argv[i+1]) fail(`invalid value: ${argv[i]}`); result[key]=resolve(argv[i+1]); }
  return result;
}

export async function validateBrowse({ captureEvidence, contractPath, repositoryRoot, verdictOutput, dependencies = {} }) {
  const read = dependencies.readFile ?? readFile; const verify = dependencies.verifyArchive ?? verifyArchive; const now = dependencies.now ?? (() => new Date().toISOString());
  const captureBytes = await read(captureEvidence); const capture = JSON.parse(captureBytes); const contractBytes = await read(contractPath); const contract = JSON.parse(contractBytes);
  const canonicalDocument=(bytes,label)=>{ const parsed=JSON.parse(bytes); const text=bytes.toString(); if (text!==canonicalJson(parsed) && text!==`${canonicalJson(parsed)}\n`) fail(`noncanonical ${label}`); return parsed; };
  canonicalDocument(captureBytes,'capture');
  closed(capture, ['schema','captured_at','contract','archive','host','subjects','assertions'], 'capture record'); if (capture.schema!=='dunton-browser-browse-capture/v1') fail('invalid capture record');
  closed(capture.archive,['path','bytes','sha256','manifest'],'capture archive'); captureBinding(capture.contract,'capture contract'); captureBinding(capture.archive.manifest,'capture manifest'); captureBinding(capture.host,'capture host'); captureBinding({path:capture.archive.path,bytes:capture.archive.bytes,sha256:capture.archive.sha256},'capture archive');
  if (capture.contract.path !== contractPath || capture.contract.sha256 !== createHash('sha256').update(contractBytes).digest('hex')) fail('capture contract mismatch');
  const archiveRelative = relative(dirname(captureEvidence), capture.archive.path).split('\\').join('/');
  if (archiveRelative !== `raw/${capture.archive.sha256}.tar`) fail('archive is not content-addressed');
  if (await sha256File(capture.archive.path) !== capture.archive.sha256 || (await stat(capture.archive.path)).size !== capture.archive.bytes) fail('capture archive mismatch');
  const temporaryRoot = await mkdtemp(join(tmpdir(), 'dunton-browse-replay-')); const extraction=join(temporaryRoot,'archive');
  try {
    await verify(capture.archive.path, capture.archive.sha256, extraction);
    const manifestBytes = await read(join(extraction,'manifest.json')); if (manifestBytes.toString() !== `${canonicalJson(JSON.parse(manifestBytes))}\n` && manifestBytes.toString() !== canonicalJson(JSON.parse(manifestBytes))) fail('noncanonical manifest');
    const manifestValue=JSON.parse(manifestBytes); const runSubjects=manifestValue.runs?.map(({subject})=>subject); const baselineAvailable=exact(runSubjects,contract.subjects); if(!baselineAvailable&&!exact(runSubjects,['dunton'])) fail('invalid completed runs'); const manifest = validateRawManifest(manifestValue,baselineAvailable?contract:{...contract,subjects:['dunton']}); if (capture.archive.manifest.sha256 !== createHash('sha256').update(manifestBytes).digest('hex') || capture.archive.manifest.bytes !== manifestBytes.length) fail('capture manifest mismatch');
    for (const member of manifest.members) { const path=join(extraction,member.path); if (relative(extraction,path).startsWith('..') || (await stat(path)).size !== member.bytes || await sha256File(path) !== member.sha256) fail(`archive member mismatch: ${member.path}`); }
    const hostBytes=await read(join(extraction,'host.json')); const host=validateHostRecord(canonicalDocument(hostBytes,'host')); const hostMember=manifest.members.find(({path})=>path==='host.json'); if (!hostMember || hostMember.bytes!==hostBytes.length || hostMember.sha256!==createHash('sha256').update(hostBytes).digest('hex') || capture.host.bytes!==hostMember.bytes || capture.host.sha256!==hostMember.sha256) fail('capture host mismatch');
    if (!exact(host.contract,capture.contract)) fail('host contract mismatch');
    if (capture.subjects?.length!==manifest.runs.length || capture.subjects.some((summary,index)=>{ closed(summary,['id','run_id','started_at','completed_at','evidence_prefix','bundle_before_sha256','bundle_after_sha256','sample_count'],'capture subject'); const run=manifest.runs[index]; return summary.id!==run.subject||summary.run_id!==run.run_id||summary.started_at!==run.started_at||summary.completed_at!==run.completed_at||summary.evidence_prefix!==`subjects/${run.subject}`||summary.sample_count!==contract.samples.length||!HASH.test(summary.bundle_before_sha256)||!HASH.test(summary.bundle_after_sha256); })) fail('capture/run relation mismatch');
    if (capture.assertions?.map(({id})=>id).join(',')!=='raw-archive-complete,bundle-stable,teardown-complete') fail('invalid capture assertions'); for (const assertion of capture.assertions) { closed(assertion,['id','status','evidence_sha256'],'capture assertion'); if (assertion.status!=='pass'||!HASH.test(assertion.evidence_sha256)) fail('capture assertion failed'); }
    const geometries = {}; const cumulativeBySubject={}; const objectiveFailures=[];
    for (const run of manifest.runs) {
      const journalText=(await read(join(extraction,`subjects/${run.subject}/native-actions.ndjson`))).toString(); const journal=journalText.trimEnd().split('\n').map((line) => { const parsed=JSON.parse(line); if (line!==canonicalJson(parsed)) fail('noncanonical journal'); return parsed; }); if (journal.length!==run.samples.length) fail('raw journal/run mismatch');
      const cumulative={ processes:(await read(join(extraction,`subjects/${run.subject}/processes.ndjson`))).toString().trimEnd().split('\n').map((line)=>{const parsed=JSON.parse(line);if(line!==canonicalJson(parsed))fail('noncanonical processes');return parsed;}), ipc:canonicalDocument(await read(join(extraction,`subjects/${run.subject}/ipc.json`)),'IPC'), network:canonicalDocument(await read(join(extraction,`subjects/${run.subject}/network.json`)),'network'), authority:canonicalDocument(await read(join(extraction,`subjects/${run.subject}/authority.json`)),'authority'), account_gate:canonicalDocument(await read(join(extraction,`subjects/${run.subject}/account-gate.json`)),'account gate') }; validateCumulativeEvidence(cumulative,contract,run.subject); cumulativeBySubject[run.subject]=cumulative;
      geometries[run.subject]=[];
      const fixtureUrls={a:journal[0]?.after.url,b:journal.find((row)=>row.sample==='address-entry')?.after.url,download:journal.find((row)=>row.sample==='download')?.effect.events[0]?.url}; fixtureUrls.address_entry=fixtureUrls.b;
      for (let i=0;i<journal.length;i++) { const row=journal[i]; try { validateJournalRecord(row,contract,fixtureUrls); } catch (error) { fail(`${row.sample}: ${error.message}`); } validateControlEffect(row,i?journal[i-1].after:null,fixtureUrls); const sample=run.samples[i]; for (const step of row.action?.steps??[]) { const expected={pid:row.binding.root_pid,start:row.binding.process_start,executable:row.binding.executable_path,executable_sha256:row.binding.executable_sha256,sid:row.binding.sid,frontmost_pid:row.binding.frontmost_pid,cg_window_id:row.binding.cg_window_id,cg_window_owner_pid:row.binding.cg_window_owner_pid}; if (!exact(step.binding,expected)) fail(`browse-replay:${row.sample}:step-${step.step_index}-binding`); } if (row.effect.download) { const copied=row.effect.download.copied_member; const archived=manifest.members.find(({path})=>path===copied.path); if (!archived||archived.bytes!==copied.bytes||archived.sha256!==copied.sha256||!copied.path.startsWith(`subjects/${run.subject}/downloads/`)) fail('download effect/manifest mismatch'); } if (row.sample==='downloads') { const prior=journal[i-1].effect.download; const item=row.after.downloads?.items?.[0]; if (row.after.downloads.items.length!==1||!prior||item.evidence.member_path!==prior.copied_member.path||item.evidence.bytes!==prior.bytes||item.evidence.sha256!==prior.sha256) fail('browse-replay:downloads:archived-evidence'); } if (digest(row)!==sample.journal_record_sha256) fail('raw journal/run digest mismatch'); const geometryPath=`subjects/${run.subject}/geometry/${i}.json`; const geometry=canonicalDocument(await read(join(extraction,geometryPath)),'geometry'); const context={ ...sample, run_id:run.run_id, subject:run.subject, binding:{ root_pid:row.binding.root_pid,process_start:row.binding.process_start,executable_path:row.binding.executable_path,executable_sha256:row.binding.executable_sha256,cg_window_id:row.binding.cg_window_id,cg_window_owner_pid:row.binding.cg_window_owner_pid }, active_target_id:row.after.active_target_id, geometry:{path:geometryPath,sha256:sample.geometry_member_sha256}, screenshot:{path:row.capture.screenshot_member.path,bytes:row.capture.screenshot_member.bytes,sha256:sample.screenshot_member_sha256} }; validateGeometryRecord(geometry,context); const accessibility=validateAccessibilityRecord(canonicalDocument(await read(join(extraction,`subjects/${run.subject}/accessibility/${i}.json`)),'accessibility'),context,contract); const web=accessibility.nodes.find(({node_key})=>node_key===geometry.renderer.ax_node_key); if(!web||web.role!==geometry.renderer.role||web.identifier!==geometry.renderer.identifier||!exact(web.bounds_points,geometry.renderer.bounds_points)||!web.visible) fail('browse-geometry:renderer-accessibility-mismatch'); if(run.subject==='dunton'&&accessibility.forbidden_matches.length) objectiveFailures.push(...accessibility.forbidden_matches.map(({marker})=>`forbidden-surface:${marker}`)); geometries[run.subject].push(geometry); }
    }
    if(baselineAvailable) geometries.dunton.forEach((row,i)=>{try{compareGeometry(geometries['helium-reference'][i],row);}catch(error){objectiveFailures.push(error.message);}});
    const archive={path:relative(repositoryRoot,capture.archive.path).split('\\').join('/'),bytes:capture.archive.bytes,sha256:capture.archive.sha256}; const captureRef={path:relative(repositoryRoot,captureEvidence).split('\\').join('/'),bytes:captureBytes.length,sha256:createHash('sha256').update(captureBytes).digest('hex')};
    const evidence=[archive,captureRef].sort((a,b)=>a.path.localeCompare(b.path)); const gate=JSON.parse(await read(join(extraction,'subjects/dunton/account-gate.json'))); const authority=JSON.parse(await read(join(extraction,'subjects/dunton/authority.json')));
    const current=cumulativeBySubject.dunton; const forbiddenProcesses=current.processes.flatMap(record=>record.rows.flatMap(row=>(contract.forbiddenProcessMarkers??[]).filter(marker=>`${row.executable} ${row.command}`.toLowerCase().includes(marker.toLowerCase())))); const results=deriveStoryResults({baselineAvailable,objectiveFailures,forbiddenProcesses,forbiddenIpc:current.ipc.forbidden_matches,forbiddenNetwork:current.network.forbidden_matches,accountGate:gate,authorities:authority.authorities,controlFailures:[]}); const verdict={schema:'dunton-browser-browse-machine-verdict/v1',generated_at:now(),capture:captureRef,archive,overall:'PARTIAL',stories:['US-03','US-04','US-05'].map((id)=>({id,...results[id],evidence,deferred_issues:id==='US-05'?[5]:[]}))}; validateMachineVerdict(verdict,{capture:captureRef,archive});
    const temporary=`${verdictOutput}.tmp-${process.pid}`; await writeFile(temporary,`${canonicalJson(verdict)}\n`,{flag:'wx'}); await rename(temporary,verdictOutput); return verdict;
  } finally { await rm(temporaryRoot,{recursive:true,force:true}); }
}

export async function runValidateCli(argv=process.argv.slice(2)) { return validateBrowse(parseValidateArgs(argv)); }
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) runValidateCli().catch((error)=>{ process.stderr.write(`validate-browse: ${error.message}\n`); process.exitCode=1; });
