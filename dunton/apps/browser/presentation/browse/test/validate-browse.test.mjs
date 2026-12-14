import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { canonicalJson, createArchive, sha256File, verifyArchive } from '../lib.mjs';
import { assertObjectiveAllocation, deriveGeometry, deriveStoryResults, validateAccessibilityRecord, validateBrowse, validateGeometryRecord, validateMachineVerdict } from '../validate-browse.mjs';

const hash = (value) => createHash('sha256').update(canonicalJson(value)).digest('hex');
const digest = 'a'.repeat(64);
const binding = { root_pid: 7, process_start: '2026-09-02T00:00:00Z', executable_path: '/Browser', executable_sha256: digest, cg_window_id: 9, cg_window_owner_pid: 7 };
const context = { run_id: digest, transaction_id: 'b'.repeat(64), subject: 'dunton', sequence: 0, sample: 'fresh-launch', binding, active_target_id: 'target', geometry: { path: 'subjects/dunton/geometry/0.json', sha256: digest }, screenshot: { path: 'subjects/dunton/screens/0.png', bytes: 1, sha256: digest } };

function geometry(scale = 2, dpr = 2, zoom = 1) {
  return { schema: 'dunton-browser-geometry/v1', run_id: context.run_id, transaction_id: context.transaction_id, subject: context.subject, sequence: 0, sample: context.sample, observed_at: '2026-09-02T00:00:01Z', captured_at: '2026-09-02T00:00:01Z', display: { id: '1', backing_scale_factor: scale, frame_points: { x: 0, y: 0, width: 1000, height: 800 } }, window: { id: 9, owner_pid: 7, display_id: '1', bounds_points: { x: 10, y: 10, width: 800, height: 600 } }, renderer: { ax_node_key: digest, role: 'AXWebArea', identifier: null, bounds_points: { x: 20, y: 30, width: 780, height: 560 } }, viewport: { target_id: 'target', inner_width_css_px: 780 / zoom, inner_height_css_px: 560 / zoom, device_pixel_ratio: dpr, browser_zoom_factor: zoom }, screenshot: context.screenshot };
}

const clone = (value) => structuredClone(value);
const rejects = (validator, fixture, cases) => {
  for (const [name, mutate, reason] of cases) test(name, () => {
    const value = clone(fixture); mutate(value);
    expect(() => validator(value)).toThrow(reason);
  });
};

function accessibility() {
  const root = { index: 0, parent_index: null, sibling_index: 0, role: 'AXWindow', identifier: null, name: 'Dunton', bounds_points: { x: 10, y: 10, width: 800, height: 600 }, visible: true, enabled: true, focused: true, value: null };
  root.node_key = hash({ parent_key: null, parent_role: null, role: root.role, identifier: root.identifier, name: root.name, sibling_index: 0 });
  const child = { index: 1, parent_index: 0, sibling_index: 0, role: 'AXWebArea', identifier: 'page', name: 'Browse', bounds_points: { x: 20, y: 30, width: 780, height: 560 }, visible: true, enabled: null, focused: null, value: 'text' };
  child.node_key = hash({ parent_key: root.node_key, parent_role: root.role, role: child.role, identifier: child.identifier, name: child.name, sibling_index: 0 });
  return { schema: 'dunton-browser-accessibility/v1', run_id: context.run_id, transaction_id: context.transaction_id, subject: context.subject, sequence: 0, sample: context.sample, observed_at: '2026-09-02T00:00:01Z', binding, geometry: { member_path: context.geometry.path, member_sha256: digest }, screenshot: { member_path: context.screenshot.path, member_sha256: digest }, nodes: [root, child], forbidden_matches: [] };
}

const ref = { path: 'evidence/capture.json', bytes: 1, sha256: digest };
const machineVerdict = () => ({ schema: 'dunton-browser-browse-machine-verdict/v1', generated_at: '2026-09-02T00:00:00Z', capture: {...ref}, archive: { ...ref, path: `evidence/raw/${digest}.tar` }, overall: 'PARTIAL', stories: [{ id: 'US-03', status: 'pending-human', reasons: ['objective-allocation-passed','awaiting-native-review'], evidence: [{ ...ref, path: 'a' }, { ...ref, path: 'b' }], deferred_issues: [] }, { id: 'US-04', status: 'partial', reasons: ['operational-observations-passed'], evidence: [{...ref}], deferred_issues: [] }, { id: 'US-05', status: 'partial', reasons: ['browse-controls-passed','assist-workbench-deferred'], evidence: [{...ref}], deferred_issues: [3, 5] }] });

const SAMPLES = ['fresh-launch','address-entry','back','forward','reload','tab-open','tab-switch','tab-close','download','downloads','extensions','settings'];
const ACTIONS = {
  'address-entry': [['key-chord',{modifiers:['command'],key:'l'}],['insert-text',{text:'https://fixture/b'}],['key-press',{key:'return'}]],
  back: [['key-chord',{modifiers:['command'],key:'['}]], forward: [['key-chord',{modifiers:['command'],key:']'}]], reload: [['key-chord',{modifiers:['command'],key:'r'}]],
  'tab-open': [['key-chord',{modifiers:['command'],key:'t'}]], 'tab-switch': [['key-chord',{modifiers:['control'],key:'tab'}]], 'tab-close': [['key-chord',{modifiers:['control'],key:'tab'}],['key-chord',{modifiers:['command'],key:'w'}]],
  download: [['key-chord',{modifiers:['command'],key:'l'}],['insert-text',{text:'https://fixture/download'}],['key-press',{key:'return'}]],
  downloads: [['key-chord',{modifiers:['command'],key:'l'}],['insert-text',{text:'chrome://downloads/'}],['key-press',{key:'return'}]],
  extensions: [['key-chord',{modifiers:['command'],key:'l'}],['insert-text',{text:'chrome://extensions/'}],['key-press',{key:'return'}]], settings: [['key-chord',{modifiers:['command'],key:','}]],
};

async function realArchiveFixture(mutate = null) {
  const root = await mkdtemp(join(tmpdir(), 'validate-browse-test-'));
  const source = join(root, 'source'); const evidence = join(root, 'evidence'); const raw = join(evidence, 'raw');
  await mkdir(source); await mkdir(raw, { recursive: true });
  const contract = { subjects: ['dunton'], samples: SAMPLES, forbiddenSurfaceMarkers: ['assist','workbench'], forbiddenProcessMarkers: ['agent'], forbiddenIpcMarkers: ['lease'], forbiddenNetworkHosts: ['model.test'], window: { maximumAllocationRegressionCssPixels: 0 } };
  const contractPath = join(root, 'contract.json'); await writeFile(contractPath, `${canonicalJson(contract)}\n`);
  const contractBytes = await readFile(contractPath); const contractRef = { path: contractPath, bytes: contractBytes.length, sha256: createHash('sha256').update(contractBytes).digest('hex') };
  const write = async (path, value, newline = true) => { const absolute = join(source, path); await mkdir(join(absolute, '..'), { recursive: true }); await writeFile(absolute, typeof value === 'string' ? value : `${canonicalJson(value)}${newline?'\n':''}`); };
  const member = async (path, kind) => ({ path, kind, bytes: (await stat(join(source,path))).size, sha256: await sha256File(join(source,path)) });
  const host = { schema:'dunton-browser-browse-host/v1',captured_at:'2026-09-02T00:00:00Z',invocation:{argv:['capture'],cwd:root,environment:['LANG','LC_ALL','PATH'].map(name=>({name,value:''}))},contract:contractRef,harness:[{path:join(root,'harness'),bytes:1,sha256:digest}],analyzer:{path:join(root,'analyzer'),bytes:1,sha256:digest},inputs:[{id:'dunton-application',path:join(root,'dunton'),bytes:1,sha256:digest}],tools:['bun','codesign','lsof','node','osascript','ps','screencapture','shasum','swVers','swift','tar','uname','xcodebuild'].sort().map(name=>({name,path:join('/usr/bin',name),bytes:1,sha256:digest,version:null})) };
  await write('host.json', host);
  const runs=[]; const records={}; const downloadBytes='download-body'; const downloadSha=createHash('sha256').update(downloadBytes).digest('hex');
  for (const [subject, offset] of contract.subjects.map((subject,index)=>[subject,index*10])) {
    const run_id = subject==='dunton'?'b'.repeat(64):'a'.repeat(64); const pid=offset+10; const timeBase=subject==='dunton'?1000:0;
    const binding={root_pid:pid,process_start:new Date(Date.UTC(2026,8,2,0,0,timeBase)).toISOString(),executable_path:`/${subject}`,executable_sha256:digest,ppid:1,pgid:pid,sid:pid,frontmost_pid:pid,cg_window_id:9,cg_window_owner_pid:pid};
    const point=n=>({wall:new Date(Date.UTC(2026,8,2,0,0,timeBase+n)).toISOString(),monotonic_ns:String(timeBase+n)});
    const target=(id,url,title,active)=>({target_id:`${subject}-${id}`,session_id:`${subject}-${id}-session`,type:'page',url,title,visibility:active?'visible':'hidden',active});
    const history=[{id:0,url:'https://fixture/a',title:'Browse A',transition_type:'typed'},{id:1,url:'https://fixture/b',title:'Browse B',transition_type:'typed'}];
    const state=(active,url,title,index,second=false,downloads=null)=>({active_target_id:`${subject}-${active}`,target_observations:[target('target',active==='target'?url:'https://fixture/b',active==='target'?title:'Browse B',active==='target'),...(second?[target('target-2',active==='target-2'?url:'chrome://newtab/',active==='target-2'?title:'New Tab',active==='target-2')]:[])].sort((a,b)=>a.target_id.localeCompare(b.target_id)),url,title,history:{current_index:index,entries:clone(history)},downloads});
    const states=[state('target','https://fixture/a','Browse A',0),state('target','https://fixture/b','Browse B',1),state('target','https://fixture/a','Browse A',0),state('target','https://fixture/b','Browse B',1)];
    history[1].transition_type='reload'; // Chromium re-records the reloaded entry's transition; every later state inherits it
    states.push(state('target','https://fixture/b','Browse B',1),state('target-2','chrome://newtab/','New Tab',0,true),state('target','https://fixture/b','Browse B',1,true),state('target','https://fixture/b','Browse B',1),state('target','https://fixture/b','Browse B',1),null,null,null);
    const archived={member_path:`subjects/${subject}/downloads/d.bin`,bytes:downloadBytes.length,sha256:downloadSha};
    states[9]=state('target','chrome://downloads/','Downloads',1,false,{items:[{guid:'download-guid',file_name:'fixture.bin',url:'https://fixture/download',state:'complete',received_bytes:downloadBytes.length,total_bytes:downloadBytes.length,evidence:archived}]});
    states[10]=state('target','chrome://extensions/','Extensions',1); states[11]=state('target','chrome://settings/','Settings',1);
    await write(archived.member_path,downloadBytes,false);
    const journals=[]; const samples=[];
    for (let sequence=0;sequence<SAMPLES.length;sequence++) {
      const sample=SAMPLES[sequence]; const transaction_id=hash({run_id,sequence,sample}); const start=point(sequence*20+1); const completed=point(sequence*20+10);
      const paths={geometry:`subjects/${subject}/geometry/${sequence}.json`,screen:`subjects/${subject}/screens/${sequence}.png`,accessibility:`subjects/${subject}/accessibility/${sequence}.json`};
      await write(paths.screen,`png-${sequence}`,false); const screen=await member(paths.screen,'png');
      const sampleBinding={root_pid:pid,process_start:binding.process_start,executable_path:binding.executable_path,executable_sha256:digest,cg_window_id:9,cg_window_owner_pid:pid};
      const geo=geometry(); geo.renderer.bounds_points={x:10,y:30,width:800,height:580}; geo.viewport.inner_width_css_px=800; geo.viewport.inner_height_css_px=580; Object.assign(geo,{run_id,transaction_id,subject,sequence,sample,observed_at:completed.wall,captured_at:completed.wall}); geo.window.owner_pid=pid; geo.viewport.target_id=states[sequence].active_target_id; geo.screenshot={path:paths.screen,bytes:screen.bytes,sha256:screen.sha256}; await write(paths.geometry,geo); let geoMember=await member(paths.geometry,'json');
      const rootNode={index:0,parent_index:null,sibling_index:0,role:'AXWindow',identifier:null,name:'Browse',bounds_points:{x:10,y:10,width:800,height:600},visible:true,enabled:true,focused:true,value:null}; rootNode.node_key=hash({parent_key:null,parent_role:null,role:rootNode.role,identifier:null,name:rootNode.name,sibling_index:0});
      const childNode={index:1,parent_index:0,sibling_index:0,role:'AXWebArea',identifier:'page',name:'Browse',bounds_points:{x:10,y:30,width:800,height:580},visible:true,enabled:null,focused:null,value:'content'}; childNode.node_key=hash({parent_key:rootNode.node_key,parent_role:rootNode.role,role:childNode.role,identifier:childNode.identifier,name:childNode.name,sibling_index:0});
      geo.renderer.ax_node_key=childNode.node_key; geo.renderer.identifier=childNode.identifier; await write(paths.geometry,geo); geoMember=await member(paths.geometry,'json');
      const ax={schema:'dunton-browser-accessibility/v1',run_id,transaction_id,subject,sequence,sample,observed_at:completed.wall,binding:sampleBinding,geometry:{member_path:paths.geometry,member_sha256:geoMember.sha256},screenshot:{member_path:paths.screen,member_sha256:screen.sha256},nodes:[rootNode,childNode],forbidden_matches:[]}; await write(paths.accessibility,ax); const axMember=await member(paths.accessibility,'json');
      const capture={geometry_member:{path:paths.geometry,bytes:geoMember.bytes,sha256:geoMember.sha256},screenshot_member:{path:paths.screen,bytes:screen.bytes,sha256:screen.sha256},accessibility_member:{path:paths.accessibility,bytes:axMember.bytes,sha256:axMember.sha256}};
      const stepBinding={pid,start:binding.process_start,executable:binding.executable_path,executable_sha256:digest,sid:pid,frontmost_pid:pid,cg_window_id:9,cg_window_owner_pid:pid};
      const action=sample==='fresh-launch'?null:{id:sample,steps:ACTIONS[sample].map(([kind,input],step_index)=>({step_index,kind,input,pre_step_at:point(sequence*20+1+step_index*2),binding:{...stepBinding},executed_at:point(sequence*20+2+step_index*2),result:'dispatched',action_id:sample,sample,transaction_id}))};
      const event=sample==='download'?[{guid:'download-guid',url:'https://fixture/download',suggested_filename:'fixture.bin',state:'completed',received_bytes:downloadBytes.length,total_bytes:downloadBytes.length}]:sample==='back'?['init','DOMContentLoaded','load'].map((name,ordinal)=>({ordinal,method:'Page.lifecycleEvent',target_id:states[sequence].active_target_id,session_id:states[sequence].target_observations[0].session_id,sample,observed_at:point(sequence*20+3+ordinal),params:{frame_id:'main',loader_id:'back-loader',name,timestamp:sequence*20+3+ordinal}})):[];
      const download=sample==='download'?{realpath:join(root,subject,'downloads','fixture.bin'),bytes:downloadBytes.length,sha256:downloadSha,copied_member:{path:archived.member_path,bytes:archived.bytes,sha256:archived.sha256}}:null;
      const intermediate=sample==='tab-close'?[{after_step:0,state:state('target-2','chrome://newtab/','New Tab',0,true)}]:[];
      const journal={schema:'dunton-browser-native-action/v1',run_id,transaction_id,sequence,sample,observed_at:completed.wall,action_started_at:sample==='fresh-launch'?null:start,observation_started_at:sample==='fresh-launch'?start:null,evidence_completed_at:completed,subject,binding:{...binding},action,cdp:{browser_websocket:'ws://fixture',domains:['Browser','Page','Runtime','Target'],target_observations:states[sequence].target_observations.map(row=>({...row,domains:['Page','Runtime']}))},before:sequence?states[sequence-1]:{status:'not-launched',root_pid:null,target_observations:[]},effect:{events:event,intermediate_states:intermediate,download},after:states[sequence],capture};
      journals.push(journal); samples.push({sequence,sample,transaction_id,action_started_at:journal.action_started_at,observation_started_at:journal.observation_started_at,evidence_completed_at:completed,journal_record_sha256:hash(journal),geometry_member_sha256:geoMember.sha256,screenshot_member_sha256:screen.sha256,accessibility_member_sha256:axMember.sha256});
    }
    records[subject]={journals};
    await write(`subjects/${subject}/native-actions.ndjson`,journals.map(canonicalJson).join('\n'));
    const rootProcess={pid,ppid:1,pgid:pid,sid:pid,start:binding.process_start,executable:binding.executable_path,executable_sha256:digest}; const helper={pid:pid+100,ppid:pid,pgid:pid,sid:pid,start:binding.process_start,executable:`/${subject}-helper`,executable_sha256:digest,command:`/${subject}-helper`,first_seen_sequence:0,last_seen_sequence:0}; const process={schema:'dunton-browser-process-sample/v1',run_id,subject,sequence:0,observed_at:point(1).wall,root:rootProcess,rows:[{...rootProcess,command:binding.executable_path,first_seen_sequence:0,last_seen_sequence:0},helper]}; await write(`subjects/${subject}/processes.ndjson`,canonicalJson(process));
    await write(`subjects/${subject}/ipc.json`,{schema:'dunton-browser-ipc-observation/v1',subject,endpoints:[],forbidden_matches:[]}); await write(`subjects/${subject}/network.json`,{schema:'dunton-browser-network-observation/v1',subject,destinations:[],forbidden_matches:[]});
    await write(`subjects/${subject}/authority.json`,{schema:'dunton-browser-authority-observation/v1',subject,authorities:['runtime','agent-gateway','browser-lease-store'].map(name=>({name,observer:'none',status:'not-provable',observations:[]}))}); await write(`subjects/${subject}/account-gate.json`,{schema:'dunton-browser-account-gate-observation/v1',subject,observer:'none',status:'not-provable',observations:[]});
    runs.push({run_id,subject,started_at:samples[0].observation_started_at.wall,completed_at:samples.at(-1).evidence_completed_at.wall,samples});
  }
  const afterWrite=await mutate?.({source,records,runs,contract,write,downloadSha,downloadBytes});
  for (const subject of contract.subjects) await write(`subjects/${subject}/native-actions.ndjson`,records[subject].journals.map(canonicalJson).join('\n'));
  await afterWrite?.({source,records,runs,contract,write,downloadSha,downloadBytes});
  const paths=[['host.json','json']]; for(const subject of contract.subjects) { for(const name of ['account-gate.json','authority.json','ipc.json','network.json']) paths.push([`subjects/${subject}/${name}`,'json']); paths.push([`subjects/${subject}/native-actions.ndjson`,'ndjson'],[`subjects/${subject}/processes.ndjson`,'ndjson'],[`subjects/${subject}/downloads/d.bin`,'binary']); for(let i=0;i<SAMPLES.length;i++) paths.push([`subjects/${subject}/accessibility/${i}.json`,'json'],[`subjects/${subject}/geometry/${i}.json`,'json'],[`subjects/${subject}/screens/${i}.png`,'png']); }
  const members=[]; for(const [path,kind] of paths.sort()) members.push(await member(path,kind)); const manifest={schema:'dunton-browser-browse-raw-manifest/v1',members,runs,canonical_payload_sha256:hash({members,runs})}; await write('manifest.json',manifest); const manifestBytes=await readFile(join(source,'manifest.json'));
  const tempArchive=join(raw,'temporary.tar'); const created=await createArchive(source,tempArchive); const archivePath=join(raw,`${created.sha256}.tar`); await rename(tempArchive,archivePath); const extraction=join(root,'verified'); await verifyArchive(archivePath,created.sha256,extraction); await rm(extraction,{recursive:true});
  const hostMember=members.find(x=>x.path==='host.json'); const captureEvidence=join(evidence,'capture.json'); const captureRecord={schema:'dunton-browser-browse-capture/v1',captured_at:'2026-09-02T00:20:30Z',contract:contractRef,archive:{path:archivePath,bytes:(await stat(archivePath)).size,sha256:created.sha256,manifest:{path:join(source,'manifest.json'),bytes:manifestBytes.length,sha256:createHash('sha256').update(manifestBytes).digest('hex')}},host:{path:join(source,'host.json'),bytes:hostMember.bytes,sha256:hostMember.sha256},subjects:runs.map(run=>({id:run.subject,run_id:run.run_id,started_at:run.started_at,completed_at:run.completed_at,evidence_prefix:`subjects/${run.subject}`,bundle_before_sha256:digest,bundle_after_sha256:digest,sample_count:SAMPLES.length})),assertions:['raw-archive-complete','bundle-stable','teardown-complete'].map(id=>({id,status:'pass',evidence_sha256:digest}))}; await writeFile(captureEvidence,`${canonicalJson(captureRecord)}\n`);
  return {root,contractPath,captureEvidence,verdictOutput:join(evidence,'machine-verdict.json')};
}

describe('Browse replay', () => {
  test('replays the complete baseline/candidate lifecycle including BFCache no-load and safe helper evidence', async () => {
    const fixture = await realArchiveFixture();
    try {
      await writeFile(fixture.verdictOutput, 'old');
      const verdict = await validateBrowse({ captureEvidence: fixture.captureEvidence, contractPath: fixture.contractPath, repositoryRoot: fixture.root, verdictOutput: fixture.verdictOutput, dependencies: { now: () => '2026-09-02T00:01:00Z' } });
      expect(JSON.parse(await readFile(fixture.verdictOutput, 'utf8'))).toEqual(verdict);
      expect(verdict.stories.map(({status})=>status)).toEqual(['pending-human','partial','partial']);
    } finally { await rm(fixture.root,{recursive:true,force:true}); }
  });

  test('derives integer backing-pixel reservations at default and zoomed scales', () => {
    for (const row of [geometry(1, 1, 1), geometry(2, 2, 1), geometry(2, 2.5, 1.25)]) expect(deriveGeometry(validateGeometryRecord(row, context)).edge_backing_px.left).toBeGreaterThanOrEqual(0);
    expect(() => validateGeometryRecord(geometry(2, 2.5, 1), context)).toThrow('browse-geometry:scale-zoom-mismatch');
  });

  test('rejects reserved left/right/bottom allocation and never promotes missing authority', () => {
    const candidate = geometry(); candidate.renderer.bounds_points.x += 1; candidate.renderer.bounds_points.width -= 1;
    expect(() => assertObjectiveAllocation(candidate, { window: { maximumAllocationRegressionCssPixels: 0 } })).toThrow('browse-geometry:left-reserved');
    expect(deriveStoryResults({ accountGate: { status: 'not-provable' }, authorities: [{ status: 'not-provable' }] })['US-04']).toEqual({ status: 'partial', reasons: ['operational-observations-passed','authority-observer-unavailable','account-gate-not-provable'] });
    expect(deriveStoryResults({})['US-03']).toEqual({ status: 'pending-human', reasons: ['objective-allocation-passed','awaiting-native-review'] });
  });

  test('validates deterministic Accessibility preorder and recomputed node keys', () => {
    const rootKey = hash({ parent_key: null, parent_role: null, role: 'AXWindow', identifier: null, name: 'Dunton', sibling_index: 0 });
    const record = { schema: 'dunton-browser-accessibility/v1', run_id: context.run_id, transaction_id: context.transaction_id, subject: context.subject, sequence: 0, sample: context.sample, observed_at: '2026-09-02T00:00:01Z', binding, geometry: { member_path: context.geometry.path, member_sha256: digest }, screenshot: { member_path: context.screenshot.path, member_sha256: digest }, nodes: [{ index: 0, parent_index: null, sibling_index: 0, role: 'AXWindow', identifier: null, name: 'Dunton', bounds_points: { x: 10, y: 10, width: 800, height: 600 }, visible: true, enabled: true, focused: true, value: null, node_key: rootKey }], forbidden_matches: [] };
    expect(validateAccessibilityRecord(record, context, { forbiddenSurfaceMarkers: [] })).toBe(record);
    expect(() => validateAccessibilityRecord({ ...record, nodes: [{ ...record.nodes[0], node_key: digest }] }, context, { forbiddenSurfaceMarkers: [] })).toThrow('browse-accessibility:node-key');
  });

  test('closes and orders machine verdicts', () => {
    const verdict = machineVerdict();
    expect(validateMachineVerdict(verdict)).toBe(verdict);
    expect(() => validateMachineVerdict({ ...verdict, extra: true })).toThrow('machine verdict');
  });

  test('rejects a replay with no completed run for the required subject',async()=>{const fixture=await realArchiveFixture(({runs})=>{runs.shift();});try{await expect(validateBrowse({...fixture,repositoryRoot:fixture.root})).rejects.toThrow('invalid completed runs');}finally{await rm(fixture.root,{recursive:true,force:true});}});

  test('derives US-04 failure from valid forbidden process evidence instead of aborting replay',async()=>{const fixture=await realArchiveFixture(async({source,write})=>{const path='subjects/dunton/processes.ndjson';const value=JSON.parse(await readFile(join(source,path),'utf8'));value.rows[1].command='agent worker';await write(path,canonicalJson(value));});try{const verdict=await validateBrowse({...fixture,repositoryRoot:fixture.root});expect(verdict.stories[1].status).toBe('failed');}finally{await rm(fixture.root,{recursive:true,force:true});}});

  const forbiddenRecords=[
    ['IPC',{schema:'dunton-browser-ipc-observation/v1',subject:'dunton',endpoints:[{transport:'unix',owner_pid:20,local_address:'',local_port:null,path:'/tmp/lease.sock',state:'listen',first_seen_sequence:0}],forbidden_matches:['lease']}],
    ['network',{schema:'dunton-browser-network-observation/v1',subject:'dunton',destinations:[{event_index:0,phase:'fresh-launch',scheme:'https',host:'model.test',port:443,classification:'other',raw_event_sha256:digest}],forbidden_matches:['model.test']}],
  ];
  for(const [kind,record] of forbiddenRecords) test(`derives US-04 failure from valid forbidden ${kind} evidence`,async()=>{const fixture=await realArchiveFixture(({write})=>write(`subjects/dunton/${kind==='IPC'?'ipc':'network'}.json`,record));try{const verdict=await validateBrowse({...fixture,repositoryRoot:fixture.root});expect(verdict.stories[1].status).toBe('failed');}finally{await rm(fixture.root,{recursive:true,force:true});}});

  test('derives US-03 failure from a valid reserved right-edge allocation',async()=>{const fixture=await realArchiveFixture(async fixture=>{const gp='subjects/dunton/geometry/0.json',ap='subjects/dunton/accessibility/0.json';const geo=JSON.parse(await readFile(join(fixture.source,gp),'utf8'));geo.renderer.bounds_points.width-=2;geo.viewport.inner_width_css_px=geo.renderer.bounds_points.width;await fixture.write(gp,geo);fixture.runs[0].samples[0].geometry_member_sha256=await sha256File(join(fixture.source,gp));const ax=JSON.parse(await readFile(join(fixture.source,ap),'utf8'));ax.geometry.member_sha256=fixture.runs[0].samples[0].geometry_member_sha256;ax.nodes[1].bounds_points=geo.renderer.bounds_points;await fixture.write(ap,ax);fixture.runs[0].samples[0].accessibility_member_sha256=await sha256File(join(fixture.source,ap));});try{const verdict=await validateBrowse({...fixture,repositoryRoot:fixture.root});expect(verdict.stories[0].status).toBe('failed');}finally{await rm(fixture.root,{recursive:true,force:true});}});

  test('derives US-03 failure from valid accumulated AX forbidden surfaces without failing US-05 controls',async()=>{const fixture=await realArchiveFixture(async fixture=>{const path='subjects/dunton/accessibility/0.json';const value=JSON.parse(await readFile(join(fixture.source,path),'utf8'));value.nodes[1].value='assist';value.forbidden_matches=[{marker:'assist',node_key:value.nodes[1].node_key}];await fixture.write(path,value);fixture.runs[0].samples[0].accessibility_member_sha256=await sha256File(join(fixture.source,path));});try{const verdict=await validateBrowse({...fixture,repositoryRoot:fixture.root});expect(verdict.stories[0].status).toBe('failed');expect(verdict.stories[2].status).toBe('partial');}finally{await rm(fixture.root,{recursive:true,force:true});}});
});

const replayRejects = (cases) => { for (const [name,mutate,reason] of cases) test(name, async () => { const fixture=await realArchiveFixture(mutate); try { await expect(validateBrowse({...fixture,repositoryRoot:fixture.root})).rejects.toThrow(reason); } finally { await rm(fixture.root,{recursive:true,force:true}); } }); };

describe('validateBrowse lifecycle replay-boundary mutations', () => {
  const row=(records,sample)=>records['dunton'].journals[SAMPLES.indexOf(sample)];
  replayRejects([
    ['rejects a changed back target ID set at replay', ({records})=>{ const value=row(records,'back'); const extra={...value.after.target_observations[0],target_id:'z-target',session_id:'z-session',visibility:'hidden',active:false}; value.after.target_observations.push(extra); value.cdp.target_observations.push({...extra,domains:['Page','Runtime']}); }, 'browse-replay:back:target-set'],
    ['rejects a changed forward target/session binding at replay', ({records})=>{ const value=row(records,'forward'); value.after.target_observations[0].session_id='changed-session'; value.cdp.target_observations[0].session_id='changed-session'; }, 'browse-replay:forward:target-session-set'],
    ['rejects a changed back active target at replay', ({records})=>{ const value=row(records,'back'); value.after.active_target_id='other'; }, 'invalid browser state active target'],
    ['rejects a wrong back URL at replay', ({records})=>{ const value=row(records,'back'); value.after.url='https://wrong'; value.after.target_observations[0].url='https://wrong'; value.cdp.target_observations[0].url='https://wrong'; }, 'browse-replay:back:url'],
    ['rejects a wrong forward title at replay', ({records})=>{ const value=row(records,'forward'); value.after.title='Wrong'; value.after.target_observations[0].title='Wrong'; value.cdp.target_observations[0].title='Wrong'; }, 'browse-replay:forward:title'],
    ['rejects a wrong back history delta at replay', ({records})=>{ row(records,'back').after.history.current_index=1; }, 'browse-replay:back:history-index'],
    ['rejects changed forward history entries at replay', ({records})=>{ row(records,'forward').after.history.entries[0].title='Changed'; }, 'browse-replay:forward:history-entries'],
    ['rejects reload that does not re-record the current entry transition as reload', ({records})=>{ row(records,'reload').after.history.entries[1].transition_type='typed'; }, 'browse-replay:reload:history-reload-transition'],
    ['rejects reload that changes another history entry', ({records})=>{ row(records,'reload').after.history.entries[0].transition_type='reload'; }, 'browse-replay:reload:history-entries'],
    ['rejects reload that changes the current entry beyond its transition', ({records})=>{ row(records,'reload').after.history.entries[1].title='Changed'; }, 'browse-replay:reload:history-entries'],
    ['rejects unknown lifecycle-event fields at replay', ({records})=>{ row(records,'back').effect.events[0].extra=true; }, 'lifecycle event'],
    ['rejects lifecycle event bound to the wrong target session at replay', ({records})=>{ row(records,'back').effect.events[0].session_id='wrong'; }, 'invalid lifecycle event'],
    ['rejects nonmonotonic lifecycle event time at replay', ({records})=>{ row(records,'back').effect.events[1].observed_at=row(records,'back').effect.events[0].observed_at; }, 'invalid lifecycle event'],
    ['rejects tab-close without its exact midpoint at replay', ({records})=>{ row(records,'tab-close').effect.intermediate_states[0].after_step=1; }, 'invalid intermediate state'],
    ['rejects wrong non-launch start nullability at replay', ({records})=>{ row(records,'address-entry').observation_started_at={wall:'2026-09-02T00:00:00Z',monotonic_ns:'0'}; }, 'invalid journal start/action nullability'],
    ['rejects transaction completion before action start at replay', ({records})=>{ const value=row(records,'reload'); value.evidence_completed_at={...value.action_started_at,monotonic_ns:'0'}; }, 'invalid journal timing'],
    ['rejects per-sample transaction mutation at replay', ({runs})=>{ runs[0].samples[1].transaction_id='c'.repeat(64); }, 'invalid completed sample start'],
    ['rejects per-sample journal digest mutation at replay', ({runs})=>{ runs[0].samples[1].journal_record_sha256='c'.repeat(64); }, 'raw journal/run digest mismatch'],
    ['rejects TERM-time root SID mismatch evidence independently', async ({source,write})=>{ const path='subjects/dunton/processes.ndjson'; const value=JSON.parse(await readFile(join(source,path),'utf8')); value.root.sid++; await write(path,canonicalJson(value)); }, 'invalid process root'],
    ['rejects KILL-time helper SID mismatch evidence independently', async ({source,write})=>{ const path='subjects/dunton/processes.ndjson'; const value=JSON.parse(await readFile(join(source,path),'utf8')); value.rows[1].sid++; await write(path,canonicalJson(value)); }, 'invalid process row'],
    ['rejects an account absence without authoritative evidence at replay', ({write})=>write('subjects/dunton/account-gate.json',{schema:'dunton-browser-account-gate-observation/v1',subject:'dunton',observer:'visible-ui',status:'observed-absent',observations:[]}), 'invalid account-gate record'],
    ['rejects a download copied outside its subject archive root', ({records})=>{ row(records,'download').effect.download.copied_member.path='subjects/other-subject/downloads/d.bin'; }, 'download effect/manifest mismatch'],
    ['rejects downloads WebUI archived digest mismatch', ({records})=>{ row(records,'downloads').after.downloads.items[0].evidence.sha256='c'.repeat(64); const value=row(records,'downloads'); value.cdp.target_observations=value.after.target_observations.map(target=>({...target,domains:['Page','Runtime']})); }, 'browse-replay:downloads:archived-evidence'],
    ['rejects geometry renderer not bound to its visible AXWebArea',async fixture=>{const gp='subjects/dunton/geometry/0.json',ap='subjects/dunton/accessibility/0.json';const geo=JSON.parse(await readFile(join(fixture.source,gp),'utf8'));geo.renderer.ax_node_key='c'.repeat(64);await fixture.write(gp,geo);fixture.runs[0].samples[0].geometry_member_sha256=await sha256File(join(fixture.source,gp));const ax=JSON.parse(await readFile(join(fixture.source,ap),'utf8'));ax.geometry.member_sha256=fixture.runs[0].samples[0].geometry_member_sha256;await fixture.write(ap,ax);fixture.runs[0].samples[0].accessibility_member_sha256=await sha256File(join(fixture.source,ap));},'browse-geometry:renderer-accessibility-mismatch'],
    ['rejects noncanonical journal JSON at replay', ({records})=>({source})=>writeFile(join(source,'subjects/dunton/native-actions.ndjson'),records['dunton'].journals.map(value=>JSON.stringify(value)).join('\n')), 'noncanonical journal'],
  ]);
  for (const step of [0,1,2]) replayRejects([[`rejects address-entry step ${step} immediate SID binding independently`,({records})=>{ row(records,'address-entry').action.steps[step].binding.sid++; },`browse-replay:address-entry:step-${step}-binding`]]);
  replayRejects([['rejects exact native action step order mutation',({records})=>{ row(records,'address-entry').action.steps.reverse(); },'invalid step receipt']]);
});

const axMutation = (change) => async (fixture) => { const path='subjects/dunton/accessibility/0.json'; const value=JSON.parse(await readFile(join(fixture.source,path),'utf8')); change(value); await fixture.write(path,value); fixture.runs[0].samples[0].accessibility_member_sha256=await sha256File(join(fixture.source,path)); };

describe('validateBrowse Accessibility replay-boundary mutations', () => {
  replayRejects([
    ['rejects AX unknown record field through replay',axMutation(v=>{v.extra=true;}),'accessibility record'],
    ['rejects AX missing record field through replay',axMutation(v=>{delete v.observed_at;}),'accessibility record'],
    ['rejects AX unknown binding field through replay',axMutation(v=>{v.binding.extra=true;}),'accessibility binding'],
    ['rejects AX missing binding field through replay',axMutation(v=>{delete v.binding.process_start;}),'accessibility binding'],
    ['rejects AX unknown geometry reference field through replay',axMutation(v=>{v.geometry.extra=true;}),'accessibility geometry'],
    ['rejects AX missing screenshot reference field through replay',axMutation(v=>{delete v.screenshot.member_sha256;}),'accessibility screenshot'],
    ['rejects AX unknown node field through replay',axMutation(v=>{v.nodes[1].extra=true;}),'accessibility node'],
    ['rejects AX missing node field through replay',axMutation(v=>{delete v.nodes[1].enabled;}),'accessibility node'],
    ['rejects AX unknown bounds field through replay',axMutation(v=>{v.nodes[1].bounds_points.extra=1;}),'accessibility'],
    ['rejects AX missing bounds field through replay',axMutation(v=>{delete v.nodes[1].bounds_points.height;}),'accessibility'],
    ['rejects AX wrong subject through replay',axMutation(v=>{v.subject='other-subject';}),'browse-accessibility:subject'],
    ['rejects AX wrong sample through replay',axMutation(v=>{v.sample='back';}),'browse-accessibility:sample'],
    ['rejects AX wrong sequence through replay',axMutation(v=>{v.sequence=1;}),'browse-accessibility:sequence'],
    ['rejects AX wrong transaction through replay',axMutation(v=>{v.transaction_id='c'.repeat(64);}),'browse-accessibility:transaction-id'],
    ['rejects AX changed PID binding through replay',axMutation(v=>{v.binding.root_pid++;}),'browse-accessibility:binding'],
    ['rejects AX changed process start binding through replay',axMutation(v=>{v.binding.process_start='2026-09-01T00:00:00Z';}),'browse-accessibility:binding'],
    ['rejects AX changed executable binding through replay',axMutation(v=>{v.binding.executable_path='/changed';}),'browse-accessibility:binding'],
    ['rejects AX changed window binding through replay',axMutation(v=>{v.binding.cg_window_id++;}),'browse-accessibility:binding'],
    ['rejects AX wrong geometry path through replay',axMutation(v=>{v.geometry.member_path='wrong';}),'browse-accessibility:geometry-binding'],
    ['rejects AX wrong geometry digest through replay',axMutation(v=>{v.geometry.member_sha256='c'.repeat(64);}),'browse-accessibility:geometry-binding'],
    ['rejects AX wrong screenshot path through replay',axMutation(v=>{v.screenshot.member_path='wrong';}),'browse-accessibility:screenshot-binding'],
    ['rejects AX wrong screenshot digest through replay',axMutation(v=>{v.screenshot.member_sha256='c'.repeat(64);}),'browse-accessibility:screenshot-binding'],
    ['rejects AX noncontiguous index through replay',axMutation(v=>{v.nodes[1].index=2;}),'browse-accessibility:preorder'],
    ['rejects AX reordered indexes through replay',axMutation(v=>{v.nodes.reverse();}),'browse-accessibility:preorder'],
    ['rejects AX noncontiguous sibling through replay',axMutation(v=>{v.nodes[1].sibling_index=1;}),'browse-accessibility:sibling-order'],
    ['rejects AX child before parent through replay',axMutation(v=>{v.nodes[1].parent_index=1;}),'browse-accessibility:preorder'],
    ['rejects AX duplicate node key through replay',axMutation(v=>{v.nodes[1].node_key=v.nodes[0].node_key;}),'browse-accessibility:node-key'],
    ['rejects AX recomputed-wrong node key through replay',axMutation(v=>{v.nodes[1].name='Changed';}),'browse-accessibility:node-key'],
    ['rejects AX null role through replay',axMutation(v=>{v.nodes[1].role=null;}),'browse-accessibility:node-value'],
    ['rejects AX invalid name nullability through replay',axMutation(v=>{v.nodes[1].name=3;}),'browse-accessibility:node-value'],
    ['rejects AX invalid identifier nullability through replay',axMutation(v=>{v.nodes[1].identifier=3;}),'browse-accessibility:node-value'],
    ['rejects AX invalid bounds nullability through replay',axMutation(v=>{v.nodes[1].bounds_points=false;}),'accessibility'],
    ['rejects AX null visibility through replay',axMutation(v=>{v.nodes[1].visible=null;}),'browse-accessibility:node-value'],
    ['rejects AX invalid enabled nullability through replay',axMutation(v=>{v.nodes[1].enabled='yes';}),'browse-accessibility:node-value'],
    ['rejects AX invalid focused nullability through replay',axMutation(v=>{v.nodes[1].focused=0;}),'browse-accessibility:node-value'],
    ['rejects AX object value through replay',axMutation(v=>{v.nodes[1].value={};}),'browse-accessibility:node-value'],
    ['rejects AX array value through replay',axMutation(v=>{v.nodes[1].value=[];}),'browse-accessibility:node-value'],
    ['rejects AX stale forbidden matches through replay',axMutation(v=>{v.forbidden_matches=[{marker:'assist',node_key:v.nodes[1].node_key}];}),'browse-accessibility:forbidden-matches'],
    ['rejects AX unsorted forbidden matches through replay',axMutation(v=>{v.nodes[1].name='assist workbench';v.nodes[1].node_key=hash({parent_key:v.nodes[0].node_key,parent_role:v.nodes[0].role,role:v.nodes[1].role,identifier:v.nodes[1].identifier,name:v.nodes[1].name,sibling_index:0});v.forbidden_matches=['workbench','assist'].map(marker=>({marker,node_key:v.nodes[1].node_key}));}),'browse-accessibility:forbidden-matches'],
    ['rejects AX record digest mismatch through replay',({runs})=>{runs[0].samples[0].accessibility_member_sha256='c'.repeat(64);},'manifest/run digest mismatch'],
    ['rejects noncanonical AX JSON through replay',()=>async ({source,runs})=>{const path=join(source,'subjects/dunton/accessibility/0.json');const value=JSON.parse(await readFile(path,'utf8'));await writeFile(path,`${JSON.stringify(value)} `);runs[0].samples[0].accessibility_member_sha256=await sha256File(path);},'noncanonical accessibility'],
  ]);
  test('accepts every nullable AX field and each scalar AX value through the deterministic validator',()=>{ for(const value of [null,'text',1,true]) { const record=accessibility(); Object.assign(record.nodes[1],{identifier:null,name:null,bounds_points:null,enabled:null,focused:null,value}); record.nodes[1].node_key=hash({parent_key:record.nodes[0].node_key,parent_role:record.nodes[0].role,role:record.nodes[1].role,identifier:null,name:null,sibling_index:0}); expect(validateAccessibilityRecord(record,context,{forbiddenSurfaceMarkers:[]})).toBe(record); } });
});

describe('geometry independent mutation matrix', () => {
  const valid = geometry();
  rejects((row) => validateGeometryRecord(row, context), valid, [
    ['rejects geometry unknown key', v => { v.extra = 1; }, 'geometry record'],
    ['rejects geometry missing key', v => { delete v.captured_at; }, 'geometry record'],
    ['rejects geometry subject binding', v => { v.subject = 'other-subject'; }, 'browse-geometry:subject-mismatch'],
    ['rejects geometry display/window binding', v => { v.window.display_id = '2'; }, 'browse-geometry:display-window-mismatch'],
    ['rejects geometry owner binding', v => { v.window.owner_pid = 8; }, 'browse-geometry:display-window-mismatch'],
    ['rejects geometry cross-display bounds', v => { v.window.bounds_points.x = 999; }, 'browse-geometry:cross-display-bounds'],
    ['rejects geometry target binding', v => { v.viewport.target_id = 'other'; }, 'browse-geometry:target-mismatch'],
    ['rejects geometry renderer/window binding', v => { v.renderer.bounds_points.x = 0; }, 'browse-geometry:renderer-window-mismatch'],
    ['rejects geometry renderer/viewport width', v => { v.viewport.inner_width_css_px--; }, 'browse-geometry:renderer-viewport-mismatch'],
    ['rejects geometry overprecision', v => { v.window.bounds_points.x = 10.0000001; }, 'browse-geometry:overprecision'],
  ]);
  const zeroReservedGeometry = () => { const value = geometry(); value.renderer.bounds_points = { x: 10, y: 30, width: 800, height: 580 }; return value; };
  for (const edge of ['left','right','bottom']) test(`rejects reserved ${edge} allocation`, () => {
    const candidate = zeroReservedGeometry();
    if (edge === 'left') { candidate.renderer.bounds_points.x += 1; candidate.renderer.bounds_points.width -= 1; }
    if (edge === 'right') candidate.renderer.bounds_points.width -= 1;
    if (edge === 'bottom') candidate.renderer.bounds_points.height -= 1;
    expect(() => assertObjectiveAllocation(candidate, { window: { maximumAllocationRegressionCssPixels: 0 } })).toThrow(`browse-geometry:${edge}-reserved`);
  });
  test('records the top chrome edge as evidence with no threshold', () => {
    const result = assertObjectiveAllocation(zeroReservedGeometry(), { window: { maximumAllocationRegressionCssPixels: 0 } });
    expect(result.edge_css_px.top).toBeGreaterThan(0);
    expect(result.edge_css_px.left).toBe(0); expect(result.edge_css_px.right).toBe(0); expect(result.edge_css_px.bottom).toBe(0);
  });
});

describe('Accessibility independent mutation matrix', () => {
  const valid = accessibility(); const check = row => validateAccessibilityRecord(row, context, { forbiddenSurfaceMarkers: ['assist','workbench'] });
  rejects(check, valid, [
    ['rejects AX unknown record key', v => { v.extra = true; }, 'accessibility record'],
    ['rejects AX missing record key', v => { delete v.sample; }, 'accessibility record'],
    ['rejects AX subject', v => { v.subject = 'other-subject'; }, 'browse-accessibility:subject'],
    ['rejects AX sequence', v => { v.sequence = 1; }, 'browse-accessibility:sequence'],
    ['rejects AX PID binding', v => { v.binding.root_pid++; }, 'browse-accessibility:binding'],
    ['rejects AX geometry binding', v => { v.geometry.member_sha256 = 'b'.repeat(64); }, 'browse-accessibility:geometry-binding'],
    ['rejects AX screenshot binding', v => { v.screenshot.member_path = 'wrong'; }, 'browse-accessibility:screenshot-binding'],
    ['rejects AX noncontiguous index', v => { v.nodes[1].index = 2; }, 'browse-accessibility:preorder'],
    ['rejects AX child before parent', v => { v.nodes.reverse(); }, 'browse-accessibility:preorder'],
    ['rejects AX sibling index', v => { v.nodes[1].sibling_index = 1; }, 'browse-accessibility:sibling-order'],
    ['rejects AX duplicate node key', v => { v.nodes[1].node_key = v.nodes[0].node_key; }, 'browse-accessibility:node-key'],
    ['rejects AX recomputed-wrong node key', v => { v.nodes[1].name = 'Changed'; }, 'browse-accessibility:node-key'],
    ['rejects AX empty role', v => { v.nodes[1].role = ''; }, 'browse-accessibility:node-value'],
    ['rejects AX invalid name', v => { v.nodes[1].name = 3; }, 'browse-accessibility:node-value'],
    ['rejects AX invalid bounds', v => { v.nodes[1].bounds_points.width = -1; }, 'browse-geometry:accessibility-bounds'],
    ['rejects AX invalid visibility', v => { v.nodes[1].visible = null; }, 'browse-accessibility:node-value'],
    ['rejects AX object value', v => { v.nodes[1].value = {}; }, 'browse-accessibility:node-value'],
    ['rejects AX array value', v => { v.nodes[1].value = []; }, 'browse-accessibility:node-value'],
    ['rejects AX stale forbidden matches', v => { v.nodes[1].name = 'Assist'; v.nodes[1].node_key = hash({ parent_key:v.nodes[0].node_key,parent_role:v.nodes[0].role,role:v.nodes[1].role,identifier:v.nodes[1].identifier,name:'Assist',sibling_index:0 }); }, 'browse-accessibility:forbidden-matches'],
  ]);
  test('accepts only sorted freshly recomputed forbidden matches', () => {
    const record=accessibility(); record.nodes[1].name='Assist workbench'; record.nodes[1].node_key=hash({parent_key:record.nodes[0].node_key,parent_role:record.nodes[0].role,role:record.nodes[1].role,identifier:record.nodes[1].identifier,name:record.nodes[1].name,sibling_index:0});
    record.forbidden_matches=['assist','workbench'].map(marker=>({marker,node_key:record.nodes[1].node_key}));
    expect(validateAccessibilityRecord(record,context,{forbiddenSurfaceMarkers:['workbench','assist']})).toBe(record);
    record.forbidden_matches.reverse(); expect(()=>validateAccessibilityRecord(record,context,{forbiddenSurfaceMarkers:['workbench','assist']})).toThrow('browse-accessibility:forbidden-matches');
  });
});

describe('machine-verdict independent mutation matrix', () => {
  const valid = machineVerdict();
  rejects(v => validateMachineVerdict(v, { capture: ref, archive: valid.archive }), valid, [
    ['rejects verdict unknown top-level key', v => { v.extra = 1; }, 'machine verdict'],
    ['rejects verdict missing top-level key', v => { delete v.overall; }, 'machine verdict'],
    ['rejects verdict unknown nested key', v => { v.stories[0].extra = 1; }, 'machine story'],
    ['rejects verdict missing nested key', v => { delete v.stories[0].status; }, 'machine story'],
    ['rejects verdict story order', v => { v.stories.reverse(); }, 'invalid machine story order'],
    ['rejects verdict status enum', v => { v.stories[0].status = 'satisfied'; }, 'invalid machine story status'],
    ['rejects verdict reason enum', v => { v.stories[0].reasons = ['bogus']; }, 'invalid machine story reasons'],
    ['rejects verdict reason order', v => { v.stories[0].reasons.reverse(); }, 'invalid machine story reasons'],
    ['rejects verdict evidence order', v => { v.stories[0].evidence.reverse(); }, 'invalid machine story evidence'],
    ['rejects verdict deferred issue order', v => { v.stories[2].deferred_issues.reverse(); }, 'invalid machine deferred issues'],
    ['rejects verdict capture digest mismatch', v => { v.capture.sha256 = 'b'.repeat(64); }, 'machine capture mismatch'],
    ['rejects verdict archive digest mismatch', v => { v.archive.sha256 = 'b'.repeat(64); }, 'machine archive mismatch'],
    ['rejects verdict non-array stories stably', v => { v.stories = {}; }, 'invalid machine story order'],
    ['rejects verdict non-array reasons stably', v => { v.stories[0].reasons = {}; }, 'invalid machine story reasons'],
  ]);
  test('rejects every missing key in each closed machine-verdict record', () => {
    for (const key of ['schema','generated_at','capture','archive','overall','stories']) { const value=machineVerdict(); delete value[key]; expect(()=>validateMachineVerdict(value)).toThrow('machine verdict'); }
    for (const key of ['path','bytes','sha256']) { const value=machineVerdict(); delete value.capture[key]; expect(()=>validateMachineVerdict(value)).toThrow('machine capture'); }
    { const value=machineVerdict(); delete value.stories[0].id; expect(()=>validateMachineVerdict(value)).toThrow('invalid machine story order'); }
    for (const key of ['status','reasons','evidence','deferred_issues']) { const value=machineVerdict(); delete value.stories[0][key]; expect(()=>validateMachineVerdict(value)).toThrow('machine story'); }
    for (const key of ['path','bytes','sha256']) { const value=machineVerdict(); delete value.stories[0].evidence[0][key]; expect(()=>validateMachineVerdict(value)).toThrow('machine evidence'); }
  });
});
