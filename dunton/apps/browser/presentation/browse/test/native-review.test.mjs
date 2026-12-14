import { describe, expect, test } from 'bun:test';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { access, mkdir, mkdtemp, open, readFile, readdir, realpath, rename, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { canonicalJson, createArchive, sha256File } from '../lib.mjs';
import { archiveReviewedSamples, readCommittedReviewPair, recordNativeReview, validateCombinedVerdict, validateNativeReview, validateNativeReviewInput } from '../record-native-review.mjs';
const nativePublisher=join(import.meta.dirname,'../native/.build/review-publish-helper');

async function spawnPublisher(args,options={}){const repository=await open(args[1],constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW),parent=await open(args[1],constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW);try{const [rs,ps]=await Promise.all([repository.stat({bigint:true}),parent.stat({bigint:true})]);return spawn(nativePublisher,[args[0],'.',String(rs.dev),String(rs.ino),String(ps.dev),String(ps.ino),...args.slice(2)],{...options,stdio:['ignore','pipe','pipe',repository.fd,parent.fd]});}finally{await parent.close();await repository.close();}}
async function executePublisher(args,options={}){const child=await spawnPublisher(args,options),stdout=[],stderr=[];child.stdout.on('data',chunk=>stdout.push(chunk));child.stderr.on('data',chunk=>stderr.push(chunk));return new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',code=>code===0?resolve({stdout:Buffer.concat(stdout),stderr:Buffer.concat(stderr)}):reject(new Error(`native publisher exit ${code}: ${Buffer.concat(stderr)}`)));});}
async function waitFor(path){for(let attempt=0;attempt<200;attempt++){try{await access(path);return;}catch{await new Promise(resolve=>setTimeout(resolve,10));}}throw new Error(`timed out waiting for ${path}`);}

const H = 'a'.repeat(64), M = 'b'.repeat(64), R = 'c'.repeat(64);
const ref = (path, sha256 = H) => ({ path, bytes: 10, sha256 });
const samples = ['fresh-launch','address-entry','back','forward','reload','tab-open','tab-switch','tab-close','download','downloads','extensions','settings'];
const reviewedSamples = () => samples.map((sample, sequence) => ({ sequence, sample, geometry: ref(`subjects/dunton/geometry/${sequence}.json`), screenshot: ref(`subjects/dunton/screens/${sequence}.png`), accessibility: ref(`subjects/dunton/accessibility/${sequence}.json`) }));
const machine = (capture) => ({ schema:'dunton-browser-browse-machine-verdict/v1',generated_at:'2026-09-02T14:00:00Z',capture,archive:ref(`evidence/raw/${H}.tar`),overall:'PARTIAL',stories:[
  {id:'US-03',status:'pending-human',reasons:['objective-allocation-passed','awaiting-native-review'],evidence:[capture],deferred_issues:[]},
  {id:'US-04',status:'partial',reasons:['operational-observations-passed','authority-observer-unavailable'],evidence:[capture],deferred_issues:[]},
  {id:'US-05',status:'partial',reasons:['browse-controls-passed','assist-workbench-deferred'],evidence:[capture],deferred_issues:[5]},
]});

test('accepts only the exact closed reviewer-authored input', () => {
  const value={schema:'dunton-browser-browse-native-review-input/v1',capture_sha256:H,machine_verdict_sha256:M,reviewer:{id:'reviewer-1',role:'native-reviewer'},reviewed_at:'2026-09-02T15:00:00Z',us03_no_persistent_agent_chrome:'pass'};
  expect(validateNativeReviewInput(value,{captureSha256:H,machineSha256:M,machineGeneratedAt:'2026-09-02T14:00:00Z'})).toBe(value);
  for (const [name,change] of [
    ['unknown',v=>{v.extra=true;}],['missing',v=>{delete v.reviewed_at;}],['nested unknown',v=>{v.reviewer.extra=true;}],['nested missing',v=>{delete v.reviewer.id;}],
    ['judgment',v=>{v.us03_no_persistent_agent_chrome='pending';}],['capture hash',v=>{v.capture_sha256=R;}],['machine hash',v=>{v.machine_verdict_sha256=R;}],
    ['time',v=>{v.reviewed_at='2026-02-30T15:00:00Z';}],['stale time',v=>{v.reviewed_at='2026-09-02T13:00:00Z';}],['role',v=>{v.reviewer.role='owner';}],
    ['control character',v=>{v.reviewer.id='reviewer\n1';}],['secret',v=>{v.reviewer.id='Bearer abc';}],
  ]) { const changed=structuredClone(value); change(changed); expect(()=>validateNativeReviewInput(changed,{captureSha256:H,machineSha256:M,machineGeneratedAt:'2026-09-02T14:00:00Z'}),name).toThrow(); }
  for(const key of Object.keys(value)){const changed=structuredClone(value);delete changed[key];expect(()=>validateNativeReviewInput(changed),`missing input ${key}`).toThrow();}
  for(const key of ['id','role']){const changed=structuredClone(value);delete changed.reviewer[key];expect(()=>validateNativeReviewInput(changed),`missing reviewer ${key}`).toThrow();}
});

async function fixture(judgment='pass') {
  const root=await mkdtemp(join(tmpdir(),'browse-native-review-'));
  const capturePath=join(root,'capture.json'), machinePath=join(root,'machine-verdict.json'), inputPath=join(root,'native-review-input.json'), contractPath=join(root,'contract.json');
  const reviewOutput=join(root,'native-review.json'), verdictOutput=join(root,'verdict.json');
  const capture={schema:'fixture',captured_at:'2026-09-02T13:00:00Z',archive:{path:join(root,'evidence/raw',`${H}.tar`),bytes:10,sha256:H}}; await writeFile(capturePath,`${canonicalJson(capture)}\n`);
  const captureBytes=await readFile(capturePath); const captureRef=ref('capture.json',createHash('sha256').update(captureBytes).digest('hex')); captureRef.bytes=captureBytes.length;
  const machineValue=machine(captureRef); machineValue.archive.path=`evidence/raw/${H}.tar`; await writeFile(machinePath,`${canonicalJson(machineValue)}\n`); const machineBytes=await readFile(machinePath);
  const input={schema:'dunton-browser-browse-native-review-input/v1',capture_sha256:captureRef.sha256,machine_verdict_sha256:createHash('sha256').update(machineBytes).digest('hex'),reviewer:{id:'reviewer-1',role:'native-reviewer'},reviewed_at:'2026-09-02T15:00:00Z',us03_no_persistent_agent_chrome:judgment};
  await writeFile(inputPath,`${canonicalJson(input)}\n`); await writeFile(contractPath,`${canonicalJson({samples})}\n`);
  const calls=[]; const dependencies={now:()=> '2026-09-02T15:01:00Z',validateBrowse:async options=>{calls.push(options);return structuredClone(machineValue);},reviewedSamples:async()=>reviewedSamples()};
  return {root,inputPath,capturePath,machinePath,contractPath,reviewOutput,verdictOutput,machineValue,input,calls,dependencies};
}

for (const judgment of ['pass','fail']) test(`records an exact ${judgment} review and derives US-03 without changing machine-owned stories`, async () => {
  const f=await fixture(judgment); try {
    const result=await recordNativeReview({input:f.inputPath,captureEvidence:f.capturePath,machineVerdict:f.machinePath,contractPath:f.contractPath,repositoryRoot:f.root,reviewOutput:f.reviewOutput,verdictOutput:f.verdictOutput,dependencies:f.dependencies});
    expect(f.calls).toHaveLength(1); expect(result.nativeReview.judgment).toBe(judgment); expect(result.nativeReview.reviewed_samples).toEqual(reviewedSamples());
    expect(result.verdict.stories[0].status).toBe(judgment==='pass'?'satisfied':'failed');
    expect(result.verdict.stories.slice(1)).toEqual(f.machineValue.stories.slice(1));
    expect(result.verdict).toMatchObject({overall:'PARTIAL',issue_closable:false});
    expect(await readCommittedReviewPair({reviewOutput:f.reviewOutput,verdictOutput:f.verdictOutput})).toEqual(result);
  } finally { await rm(f.root,{recursive:true,force:true}); }
});

test('rejects non-pending or changed recomputed machine evidence without publishing', async () => {
  for (const mutate of [v=>{v.stories[0].status='failed';v.stories[0].reasons=['allocation-regression'];},v=>{v.stories[1].status='failed';}]) {
    const f=await fixture(); try { f.dependencies.validateBrowse=async()=>{const v=structuredClone(f.machineValue);mutate(v);return v;}; await expect(recordNativeReview({input:f.inputPath,captureEvidence:f.capturePath,machineVerdict:f.machinePath,contractPath:f.contractPath,repositoryRoot:f.root,reviewOutput:f.reviewOutput,verdictOutput:f.verdictOutput,dependencies:f.dependencies})).rejects.toThrow(); await expect(access(f.reviewOutput)).rejects.toThrow(); } finally { await rm(f.root,{recursive:true,force:true}); }
  }
});

async function publisherFixture(){const root=await realpath(await mkdtemp(join(tmpdir(),'review-publisher-'))),review=join(root,'native-review.json'),verdict=join(root,'verdict.json'),rs=join(root,'rs'),vs=join(root,'vs');await writeFile(rs,'{}\n');await writeFile(vs,'{}\n');return{root,review,verdict,rs,vs,args:['publish',root,'native-review.json','verdict.json',rs,vs,crypto.randomUUID()]};}
for(const phase of ['after-review','after-verdict'])test(`SIGKILL ${phase} remains invisible and is recovered on the next run`,async()=>{const f=await publisherFixture();try{const child=await spawnPublisher(f.args,{env:{...process.env,DUNTON_REVIEW_HOLD:phase}}),exited=new Promise(resolve=>child.once('exit',(code,signal)=>resolve({code,signal})));const visible=phase==='after-review'?f.review:f.verdict;for(let attempt=0;attempt<100;attempt++){try{await access(visible);break;}catch{await new Promise(resolve=>setTimeout(resolve,10));}}child.kill('SIGKILL');expect(await exited).toEqual({code:null,signal:'SIGKILL'});await expect(readCommittedReviewPair({reviewOutput:f.review,verdictOutput:f.verdict})).rejects.toThrow('not-committed');const next=[...f.args];next[6]=crypto.randomUUID();await executePublisher(next);expect(await readCommittedReviewPair({reviewOutput:f.review,verdictOutput:f.verdict})).toEqual({nativeReview:{},verdict:{}});}finally{await rm(f.root,{recursive:true,force:true});}});

test('recorder recovers its incomplete transaction before publishing the next review',async()=>{const f=await fixture(),rs=join(f.root,'crashed-review'),vs=join(f.root,'crashed-verdict');try{await writeFile(rs,'{}\n');await writeFile(vs,'{}\n');await expect(executePublisher(['publish',f.root,'native-review.json','verdict.json',rs,vs,crypto.randomUUID()],{env:{...process.env,DUNTON_REVIEW_CRASH:'after-review'}})).rejects.toThrow();const result=await recordNativeReview({input:f.inputPath,captureEvidence:f.capturePath,machineVerdict:f.machinePath,contractPath:f.contractPath,repositoryRoot:f.root,reviewOutput:f.reviewOutput,verdictOutput:f.verdictOutput,dependencies:f.dependencies});expect(await readCommittedReviewPair({reviewOutput:f.reviewOutput,verdictOutput:f.verdictOutput})).toEqual(result);}finally{await rm(f.root,{recursive:true,force:true});}});

test('recovery never deletes a concurrent foreign replacement',async()=>{const f=await publisherFixture();try{await expect(executePublisher(f.args,{env:{...process.env,DUNTON_REVIEW_CRASH:'after-review'}})).rejects.toThrow();await rm(f.review);await writeFile(f.review,'foreign\n');await executePublisher(['recover',f.root]);expect(await readFile(f.review,'utf8')).toBe('foreign\n');await expect(access(f.verdict)).rejects.toThrow();}finally{await rm(f.root,{recursive:true,force:true});}});

test('cleanup unlinks the quarantined owned inode, never its concurrent replacement',async()=>{const f=await publisherFixture(),ready=join(f.root,'hook-ready'),resume=join(f.root,'hook-resume');try{await expect(executePublisher(f.args,{env:{...process.env,DUNTON_REVIEW_CRASH:'after-review'}})).rejects.toThrow();const recovery=executePublisher(['recover',f.root],{env:{...process.env,DUNTON_REVIEW_TEST_HOOK:'cleanup-after-inspect',DUNTON_REVIEW_TEST_READY:ready,DUNTON_REVIEW_TEST_RESUME:resume}});await waitFor(ready);await writeFile(f.review,'replacement\n',{flag:'wx'});await writeFile(resume,'go\n',{flag:'wx'});await recovery;expect(await readFile(f.review,'utf8')).toBe('replacement\n');}finally{await rm(f.root,{recursive:true,force:true});}});

test('cleanup retains a foreign quarantine and fails loud when no-clobber restore loses a race',async()=>{const f=await publisherFixture(),ready=join(f.root,'hook-ready'),resume=join(f.root,'hook-resume'),quarantine=join(f.root,`.dunton-native-review.quarantine.${f.args[6]}.review`);try{await expect(executePublisher(f.args,{env:{...process.env,DUNTON_REVIEW_CRASH:'after-review'}})).rejects.toThrow();await rm(f.review);await writeFile(f.review,'foreign-one\n');const recovery=executePublisher(['recover',f.root],{env:{...process.env,DUNTON_REVIEW_TEST_HOOK:'cleanup-after-inspect',DUNTON_REVIEW_TEST_READY:ready,DUNTON_REVIEW_TEST_RESUME:resume}});await waitFor(ready);await writeFile(f.review,'foreign-two\n',{flag:'wx'});await writeFile(resume,'go\n',{flag:'wx'});await expect(recovery).rejects.toThrow();expect(await readFile(f.review,'utf8')).toBe('foreign-two\n');expect(await readFile(quarantine,'utf8')).toBe('foreign-one\n');}finally{await rm(f.root,{recursive:true,force:true});}});

test('no-clobber publication preserves a concurrent foreign verdict',async()=>{const f=await publisherFixture();try{await writeFile(f.verdict,'foreign\n');await expect(executePublisher(f.args)).rejects.toThrow();expect(await readFile(f.verdict,'utf8')).toBe('foreign\n');await expect(access(f.review)).rejects.toThrow();await expect(readCommittedReviewPair({reviewOutput:f.review,verdictOutput:f.verdict})).rejects.toThrow('not-committed');await executePublisher(['recover',f.root]);expect(await readFile(f.verdict,'utf8')).toBe('foreign\n');}finally{await rm(f.root,{recursive:true,force:true});}});

test('descriptor-relative publication is pinned when the parent pathname is swapped',async()=>{const base=await realpath(await mkdtemp(join(tmpdir(),'review-parent-swap-'))),parent=join(base,'evidence'),moved=join(base,'moved'),outside=join(base,'outside'),rs=join(base,'rs'),vs=join(base,'vs');await mkdir(parent);await mkdir(outside);await writeFile(rs,'{}\n');await writeFile(vs,'{}\n');try{const child=await spawnPublisher(['publish',parent,'native-review.json','verdict.json',rs,vs,crypto.randomUUID()],{env:{...process.env,DUNTON_REVIEW_PAUSE:'1'}});const exited=new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',code=>code===0?resolve():reject(new Error(`exit ${code}`)));});await new Promise(resolve=>setTimeout(resolve,100));await rename(parent,moved);await symlink(outside,parent);await exited;expect(await readdir(outside)).toEqual([]);expect(await readCommittedReviewPair({reviewOutput:join(moved,'native-review.json'),verdictOutput:join(moved,'verdict.json')})).toEqual({nativeReview:{},verdict:{}});}finally{await rm(base,{recursive:true,force:true});}});

test('commit marker is the immutable visibility boundary and exact binding',async()=>{const f=await publisherFixture();try{await executePublisher(f.args);expect(await readCommittedReviewPair({reviewOutput:f.review,verdictOutput:f.verdict})).toEqual({nativeReview:{},verdict:{}});const marker=join(f.root,'.dunton-native-review.commit'),bytes=await readFile(marker);expect((await stat(marker)).mode&0o777).toBe(0o400);await writeFile(f.review,'changed\n');await expect(readCommittedReviewPair({reviewOutput:f.review,verdictOutput:f.verdict})).rejects.toThrow('not-committed');await rm(marker);await expect(readCommittedReviewPair({reviewOutput:f.review,verdictOutput:f.verdict})).rejects.toThrow('not-committed');await writeFile(marker,Buffer.concat([bytes,Buffer.from('x')]));await expect(readCommittedReviewPair({reviewOutput:f.review,verdictOutput:f.verdict})).rejects.toThrow('not-committed');}finally{await rm(f.root,{recursive:true,force:true});}});

test('rejects outside and symlink-traversing output parents before writing either receipt',async()=>{
  for(const kind of ['outside-review','outside-verdict','symlink-review','symlink-verdict']){const f=await fixture();const outside=await mkdtemp(join(tmpdir(),'browse-native-outside-'));try{let reviewOutput=f.reviewOutput,verdictOutput=f.verdictOutput;if(kind.startsWith('outside')){if(kind.endsWith('review'))reviewOutput=join(outside,'review.json');else verdictOutput=join(outside,'verdict.json');}else{const linkParent=join(f.root,'linked');await symlink(outside,linkParent);if(kind.endsWith('review'))reviewOutput=join(linkParent,'review.json');else verdictOutput=join(linkParent,'verdict.json');}await expect(recordNativeReview({input:f.inputPath,captureEvidence:f.capturePath,machineVerdict:f.machinePath,contractPath:f.contractPath,repositoryRoot:f.root,reviewOutput,verdictOutput,dependencies:f.dependencies})).rejects.toThrow(/output.*repository|symlink/);await expect(access(reviewOutput)).rejects.toThrow();await expect(access(verdictOutput)).rejects.toThrow();}finally{await rm(f.root,{recursive:true,force:true});await rm(outside,{recursive:true,force:true});}}
});

test('recorder cannot be redirected when its validated output parent is swapped before native handoff',async()=>{
  const f=await fixture(),parent=join(f.root,'receipts'),moved=join(f.root,'validated-receipts'),outside=join(f.root,'outside');
  await mkdir(parent);await mkdir(outside);f.reviewOutput=join(parent,'native-review.json');f.verdictOutput=join(parent,'verdict.json');
  f.dependencies.beforePublisherHandoff=async()=>{await rename(parent,moved);await symlink(outside,parent);};
  try{
    await expect(recordNativeReview({input:f.inputPath,captureEvidence:f.capturePath,machineVerdict:f.machinePath,contractPath:f.contractPath,repositoryRoot:f.root,reviewOutput:f.reviewOutput,verdictOutput:f.verdictOutput,dependencies:f.dependencies})).rejects.toThrow();
    expect(await readdir(outside)).toEqual([]);
  }finally{await rm(f.root,{recursive:true,force:true});}
});

test('recorder rejects a same-path replacement whose directory identity differs from the pinned parent',async()=>{
  const f=await fixture(),parent=join(f.root,'receipts'),moved=join(f.root,'validated-receipts');await mkdir(parent);f.reviewOutput=join(parent,'native-review.json');f.verdictOutput=join(parent,'verdict.json');
  f.dependencies.beforePublisherHandoff=async()=>{await rename(parent,moved);await mkdir(parent);};
  try{await expect(recordNativeReview({input:f.inputPath,captureEvidence:f.capturePath,machineVerdict:f.machinePath,contractPath:f.contractPath,repositoryRoot:f.root,reviewOutput:f.reviewOutput,verdictOutput:f.verdictOutput,dependencies:f.dependencies})).rejects.toThrow();expect(await readdir(parent)).toEqual([]);}finally{await rm(f.root,{recursive:true,force:true});}
});

async function archiveFixture(mutation){const root=await mkdtemp(join(tmpdir(),'native-review-archive-')),source=join(root,'source'),raw=join(root,'raw');await mkdir(join(source,'subjects/dunton/geometry'),{recursive:true});await mkdir(join(source,'subjects/dunton/screens'),{recursive:true});await mkdir(join(source,'subjects/dunton/accessibility'),{recursive:true});await mkdir(raw);const paths=['subjects/dunton/geometry/0.json','subjects/dunton/screens/0.png','subjects/dunton/accessibility/0.json','subjects/dunton/native-actions.ndjson'];for(const [index,path] of paths.entries())await writeFile(join(source,path),index===3?`${canonicalJson({schema:'journal'})}\n`:`member-${index}`);const member=async path=>({path,kind:path.endsWith('.png')?'png':path.endsWith('.ndjson')?'ndjson':'json',bytes:(await stat(join(source,path))).size,sha256:await sha256File(join(source,path))});const members=[];for(const path of paths)members.push(await member(path));const journal=members[3];const sample={sequence:0,sample:'fresh-launch',journal_record_sha256:createHash('sha256').update(canonicalJson({schema:'journal'})).digest('hex'),geometry_member_sha256:members[0].sha256,screenshot_member_sha256:members[1].sha256,accessibility_member_sha256:members[2].sha256};await mutation?.({source,members,sample});await writeFile(join(source,'manifest.json'),`${canonicalJson({members,runs:[{subject:'dunton',samples:[sample]}]})}\n`);const temporary=join(raw,'temp.tar'),created=await createArchive(source,temporary),archive=join(raw,`${created.sha256}.tar`);await rename(temporary,archive);return{root,capture:{archive:{path:archive,sha256:created.sha256}}};}

test('production archive binding rejects changed screenshot, Accessibility, journal, and archive references',async()=>{
  for(const [label,mutation,after] of [
    ['screenshot',({sample})=>{sample.screenshot_member_sha256=R;}],['Accessibility',({sample})=>{sample.accessibility_member_sha256=R;}],['journal',({sample})=>{sample.journal_record_sha256=R;}],['archive',null,capture=>{capture.archive.sha256=R;}],
  ]){const f=await archiveFixture(mutation);try{after?.(f.capture);await expect(archiveReviewedSamples(f.capture,['fresh-launch']),label).rejects.toThrow();await expect(access(join(f.root,'native-review.json'))).rejects.toThrow();await expect(access(join(f.root,'verdict.json'))).rejects.toThrow();}finally{await rm(f.root,{recursive:true,force:true});}}
});

describe('closed native-review and combined-verdict mutation contracts', () => {
  const native=()=>({schema:'dunton-browser-browse-native-review/v1',recorded_at:'2026-09-02T15:01:00Z',review_input:ref('native-review-input.json',R),reviewer:{id:'reviewer-1',role:'native-reviewer'},reviewed_at:'2026-09-02T15:00:00Z',judgment:'pass',capture:ref('capture.json'),machine_verdict:ref('machine-verdict.json',M),reviewed_samples:reviewedSamples()});
  const combined=()=>{const n=native();const m=machine(n.capture);return {schema:'dunton-browser-browse-verdict/v1',generated_at:'2026-09-02T15:01:00Z',capture:n.capture,machine_verdict:n.machine_verdict,native_review:ref('native-review.json',R),overall:'PARTIAL',stories:[{id:'US-03',status:'satisfied',reasons:['objective-allocation-passed','native-review-passed'],evidence:[n.capture,ref('native-review.json',R)].sort((a,b)=>a.path.localeCompare(b.path)),deferred_issues:[]},...m.stories.slice(1)],issue_closable:false};};
  test('accepts exact receipts',()=>{expect(validateNativeReview(native(),{samples})).toBeTruthy();expect(validateCombinedVerdict(combined())).toBeTruthy();});
  for (const [name,target,change] of [
    ['native unknown',native,v=>{v.extra=true;}],['native nested missing',native,v=>{delete v.reviewed_samples[0].geometry.sha256;}],['native enum',native,v=>{v.judgment='maybe';}],['native order',native,v=>{v.reviewed_samples.reverse();}],['native reviewed digest',native,v=>{v.reviewed_samples[0].screenshot.sha256=R;}],['native capture digest',native,v=>{v.capture.sha256=R;}],['native machine digest',native,v=>{v.machine_verdict.sha256=R;}],['native input digest',native,v=>{v.review_input.sha256=H;}],
    ['combined unknown',combined,v=>{v.extra=true;}],['combined nested missing',combined,v=>{delete v.stories[0].status;}],['combined enum',combined,v=>{v.overall='PASS';}],['combined story order',combined,v=>{v.stories.reverse();}],['combined reason order',combined,v=>{v.stories[0].reasons.reverse();}],['combined evidence order',combined,v=>{v.stories[0].evidence.reverse();}],['combined deferred order',combined,v=>{v.stories[2].deferred_issues=[5,3];}],['combined capture digest',combined,v=>{v.capture.sha256=R;}],['combined machine digest',combined,v=>{v.machine_verdict.sha256=R;}],['combined review digest',combined,v=>{v.native_review.sha256=M;}],['illegal US-03 derivation',combined,v=>{v.stories[0].status='partial';}],['illegal US-04 derivation',combined,v=>{v.stories[1].status='failed';}],['illegal US-05 derivation',combined,v=>{v.stories[2].status='failed';}],['closable',combined,v=>{v.issue_closable=true;}],
  ]) test(`rejects ${name}`,()=>{const expected=target();const v=structuredClone(expected);change(v);expect(()=>target===native?validateNativeReview(v,{samples,reviewInput:expected.review_input,capture:expected.capture,machineVerdict:expected.machine_verdict,reviewedSamples:expected.reviewed_samples}):validateCombinedVerdict(v,{capture:expected.capture,machineVerdict:expected.machine_verdict,nativeReview:expected.native_review,machine:machine(expected.capture),nativeReviewReceipt:{judgment:'pass'}})).toThrow();});
  test('rejects every missing or nested unknown native-review field',()=>{
    const valid=native();
    for(const key of Object.keys(valid)){const v=native();delete v[key];expect(()=>validateNativeReview(v,{samples}),`native ${key}`).toThrow();}
    for(const key of ['review_input','capture','machine_verdict'])for(const member of ['path','bytes','sha256']){const v=native();delete v[key][member];expect(()=>validateNativeReview(v,{samples}),`${key}.${member}`).toThrow();}
    for(const key of ['sequence','sample','geometry','screenshot','accessibility']){const v=native();delete v.reviewed_samples[0][key];expect(()=>validateNativeReview(v,{samples}),`sample.${key}`).toThrow();}
    for(const key of ['geometry','screenshot','accessibility'])for(const member of ['path','bytes','sha256']){const v=native();delete v.reviewed_samples[0][key][member];expect(()=>validateNativeReview(v,{samples}),`${key}.${member}`).toThrow();}
    for(const mutate of [v=>{v.review_input.extra=true;},v=>{v.reviewer.extra=true;},v=>{v.reviewed_samples[0].extra=true;},v=>{v.reviewed_samples[0].accessibility.extra=true;}]){const v=native();mutate(v);expect(()=>validateNativeReview(v,{samples})).toThrow();}
  });
  test('rejects every missing or nested unknown combined-verdict field',()=>{
    for(const key of Object.keys(combined())){const v=combined();delete v[key];expect(()=>validateCombinedVerdict(v),`combined ${key}`).toThrow();}
    for(const key of ['capture','machine_verdict','native_review'])for(const member of ['path','bytes','sha256']){const v=combined();delete v[key][member];expect(()=>validateCombinedVerdict(v),`${key}.${member}`).toThrow();}
    for(const key of ['id','status','reasons','evidence','deferred_issues']){const v=combined();delete v.stories[0][key];expect(()=>validateCombinedVerdict(v),`story.${key}`).toThrow();}
    for(const member of ['path','bytes','sha256']){const v=combined();delete v.stories[0].evidence[0][member];expect(()=>validateCombinedVerdict(v),`evidence.${member}`).toThrow();}
    for(const mutate of [v=>{v.capture.extra=true;},v=>{v.stories[0].extra=true;},v=>{v.stories[0].evidence[0].extra=true;}]){const v=combined();mutate(v);expect(()=>validateCombinedVerdict(v)).toThrow();}
  });
});
