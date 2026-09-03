import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { constants, createReadStream } from 'node:fs';
import { lstat, mkdtemp, open, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assertClosed, canonicalJson, verifyArchive } from './lib.mjs';
import { validateBrowse, validateMachineVerdict } from './validate-browse.mjs';

const HASH=/^[0-9a-f]{64}$/;
const CONTROL=/[\u0000-\u001f\u007f]/;
const SECRET=/(?:secret|password|credential|api[-_ ]?key|private[-_ ]?key|bearer\s|token)/i;
const REASONS=['objective-allocation-passed','awaiting-native-review','native-review-passed','native-review-failed','allocation-regression','baseline-unavailable','operational-observations-passed','authority-observer-unavailable','account-gate-not-provable','browse-controls-passed','assist-workbench-deferred'];
const STORY_IDS=['US-03','US-04','US-05'];
const DEFAULT_SAMPLES=['fresh-launch','address-entry','back','forward','reload','tab-open','tab-switch','tab-close','download','downloads','extensions','settings'];
const fail=(message)=>{throw new Error(message);};
const exact=(left,right)=>canonicalJson(left)===canonicalJson(right);
const safePath=(value)=>typeof value==='string'&&value.length>0&&!value.startsWith('/')&&!value.split('/').includes('..');
const sha=(bytes)=>createHash('sha256').update(bytes).digest('hex');
const publisher=join(dirname(fileURLToPath(import.meta.url)),'native','.build','review-publish-helper');

function timestamp(value,label) {
  const match=typeof value==='string'&&/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-](\d{2}):(\d{2}))$/.exec(value);
  const year=Number(match?.[1]),month=Number(match?.[2]),day=Number(match?.[3]); const leap=year%4===0&&(year%100!==0||year%400===0); const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
  if(!match||month<1||month>12||day<1||day>days[month-1]||Number(match[4])>23||Number(match[5])>59||Number(match[6])>59||Number(match[7]??0)>23||Number(match[8]??0)>59||Number.isNaN(Date.parse(value))) fail(`${label}-invalid`);
}

function reference(value,label) {
  assertClosed(value,['path','bytes','sha256'],label);
  if(!safePath(value.path)||!Number.isSafeInteger(value.bytes)||value.bytes<=0||!HASH.test(value.sha256)) fail(`${label}-invalid`);
}

function reviewer(value) {
  assertClosed(value,['id','role'],'native reviewer');
  if(typeof value.id!=='string'||value.id.trim()!==value.id||!value.id||CONTROL.test(value.id)||SECRET.test(value.id)) fail('native-reviewer-id-invalid');
  if(value.role!=='native-reviewer') fail('native-reviewer-role-invalid');
}

export function validateNativeReviewInput(value,{captureSha256,machineSha256,machineGeneratedAt}={}) {
  assertClosed(value,['schema','capture_sha256','machine_verdict_sha256','reviewer','reviewed_at','us03_no_persistent_agent_chrome'],'native review input');
  if(value.schema!=='dunton-browser-browse-native-review-input/v1') fail('native-review-input-schema-invalid');
  if(!HASH.test(value.capture_sha256)||!HASH.test(value.machine_verdict_sha256)) fail('native-review-input-hash-invalid');
  if(captureSha256&&value.capture_sha256!==captureSha256) fail('native-review-input-capture-stale');
  if(machineSha256&&value.machine_verdict_sha256!==machineSha256) fail('native-review-input-machine-stale');
  reviewer(value.reviewer); timestamp(value.reviewed_at,'native-review-reviewed-at');
  if(machineGeneratedAt&&Date.parse(value.reviewed_at)<Date.parse(machineGeneratedAt)) fail('native-review-reviewed-at-stale');
  if(!['pass','fail'].includes(value.us03_no_persistent_agent_chrome)) fail('native-review-input-judgment-invalid');
  return value;
}

function validateStory(story,label,statuses) {
  assertClosed(story,['id','status','reasons','evidence','deferred_issues'],label);
  if(!statuses.includes(story.status)) fail(`${label}-status-invalid`);
  if(!Array.isArray(story.reasons)) fail(`${label}-reasons-invalid`); const indexes=story.reasons.map(reason=>REASONS.indexOf(reason));
  if(indexes.some(index=>index<0)||indexes.some((index,i)=>i&&index<=indexes[i-1])) fail(`${label}-reasons-invalid`);
  if(!Array.isArray(story.evidence)) fail(`${label}-evidence-invalid`); story.evidence.forEach((item,index)=>{reference(item,`${label} evidence`);if(index&&story.evidence[index-1].path>=item.path)fail(`${label}-evidence-invalid`);});
  if(!Array.isArray(story.deferred_issues)||story.deferred_issues.some((issue,index)=>!Number.isSafeInteger(issue)||issue<=0||(index&&story.deferred_issues[index-1]>=issue))) fail(`${label}-deferred-issues-invalid`);
}

export function validateNativeReview(value,bindings={}) {
  assertClosed(value,['schema','recorded_at','review_input','reviewer','reviewed_at','judgment','capture','machine_verdict','reviewed_samples'],'native review');
  if(value.schema!=='dunton-browser-browse-native-review/v1') fail('native-review-schema-invalid'); timestamp(value.recorded_at,'native-review-recorded-at'); timestamp(value.reviewed_at,'native-review-reviewed-at');
  if(Date.parse(value.recorded_at)<Date.parse(value.reviewed_at)) fail('native-review-recorded-at-stale'); reviewer(value.reviewer);
  if(!['pass','fail'].includes(value.judgment)) fail('native-review-judgment-invalid');
  for(const [key,label] of [['review_input','native review input'],['capture','native review capture'],['machine_verdict','native review machine verdict']]) reference(value[key],label);
  const samples=bindings.samples??DEFAULT_SAMPLES;
  if(!Array.isArray(value.reviewed_samples)||value.reviewed_samples.length!==samples.length) fail('native-review-sample-order-invalid');
  value.reviewed_samples.forEach((row,index)=>{assertClosed(row,['sequence','sample','geometry','screenshot','accessibility'],'native review sample');if(row.sequence!==index||row.sample!==samples[index])fail('native-review-sample-order-invalid');for(const key of ['geometry','screenshot','accessibility'])reference(row[key],`native review ${key}`);});
  for(const key of ['reviewInput','capture','machineVerdict','reviewedSamples']) if(bindings[key]&&!exact(value[key==='reviewInput'?'review_input':key==='machineVerdict'?'machine_verdict':key==='reviewedSamples'?'reviewed_samples':key],bindings[key])) fail(`native-review-${key}-mismatch`);
  return value;
}

export function validateCombinedVerdict(value,bindings={}) {
  assertClosed(value,['schema','generated_at','capture','machine_verdict','native_review','overall','stories','issue_closable'],'combined verdict');
  if(value.schema!=='dunton-browser-browse-verdict/v1'||value.overall!=='PARTIAL'||value.issue_closable!==false) fail('combined-verdict-invalid'); timestamp(value.generated_at,'combined-verdict-generated-at');
  for(const [key,label] of [['capture','combined capture'],['machine_verdict','combined machine verdict'],['native_review','combined native review']]) reference(value[key],label);
  if(!Array.isArray(value.stories)||value.stories.map(row=>row?.id).join(',')!==STORY_IDS.join(',')) fail('combined-story-order-invalid');
  value.stories.forEach(row=>validateStory(row,'combined story',['satisfied','partial','not-provable','failed']));
  const us03=value.stories[0]; const nativeReason=us03.status==='satisfied'?'native-review-passed':us03.status==='failed'?'native-review-failed':null;
  if(!nativeReason||!us03.reasons.includes(nativeReason)||us03.reasons.includes('awaiting-native-review')||value.stories.slice(1).some(row=>row.status==='satisfied'||row.reasons.some(reason=>reason.startsWith('native-review-'))))fail('combined-US-03-derivation-invalid');
  for(const [key,field] of [['capture','capture'],['machineVerdict','machine_verdict'],['nativeReview','native_review']]) if(bindings[key]&&!exact(value[field],bindings[key])) fail(`combined-${field}-mismatch`);
  if(bindings.machine&&bindings.nativeReviewReceipt) {
    const expected=deriveCombinedStories(bindings.machine,bindings.nativeReviewReceipt,value.native_review);
    if(!exact(value.stories,expected)) fail('combined-story-derivation-invalid');
  }
  return value;
}

function deriveCombinedStories(machine,nativeReviewReceipt,nativeReviewRef) {
  const replacementReason=nativeReviewReceipt.judgment==='pass'?'native-review-passed':'native-review-failed'; const machineUs03=machine.stories[0];
  return [{...machineUs03,status:nativeReviewReceipt.judgment==='pass'?'satisfied':'failed',reasons:[...machineUs03.reasons.filter(reason=>reason!=='awaiting-native-review'),replacementReason].sort((a,b)=>REASONS.indexOf(a)-REASONS.indexOf(b)),evidence:[...machineUs03.evidence,nativeReviewRef].sort((a,b)=>a.path.localeCompare(b.path))},...machine.stories.slice(1)];
}

async function regularFile(path,label) {
  let info;try{info=await lstat(path);}catch{fail(`${label}-missing`);} if(info.isSymbolicLink()||!info.isFile())fail(`${label}-not-regular`);
  const chunks=[];for await(const chunk of createReadStream(path,{highWaterMark:64*1024}))chunks.push(chunk);const raw=Buffer.concat(chunks);return{raw,bytes:raw.length,sha256:sha(raw)};
}
const json=(file,label)=>{try{return JSON.parse(file.raw);}catch{fail(`${label}-invalid-json`);}};
const relativeRef=(root,path,file)=>{const value=relative(root,path).split('\\').join('/');if(!safePath(value))fail('review-evidence-outside-repository');return{path:value,bytes:file.bytes,sha256:file.sha256};};

async function validateOutputPaths(repositoryRoot,paths) {
  const lexicalRoot=resolve(repositoryRoot),parentPath=dirname(paths[0]);let repository,parent;
  try{
    repository=await open(lexicalRoot,constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW);
    if(new Set(paths).size!==paths.length)fail('review-output-paths-equal');for(const path of paths){if(resolve(path)!==path)fail('review-output-not-absolute');const lexical=relative(lexicalRoot,dirname(path));if(lexical.startsWith('..')||resolve(lexicalRoot,lexical)!==dirname(path))fail('review-output-outside-repository');let current=lexicalRoot;for(const part of lexical.split(sep).filter(Boolean)){current=join(current,part);const info=await lstat(current);if(info.isSymbolicLink()||!info.isDirectory())fail('review-output-symlink-traversal');}}if(new Set(paths.map(dirname)).size!==1)fail('review-output-parents-differ');
    parent=await open(parentPath,constants.O_RDONLY|constants.O_DIRECTORY|constants.O_NOFOLLOW);
    const [repositoryStat,parentStat]=await Promise.all([repository.stat({bigint:true}),parent.stat({bigint:true})]);
    return{repositoryRoot:lexicalRoot,relativeParent:relative(lexicalRoot,parentPath)||'.',repository,parent,repositoryStat,parentStat};
  }catch(error){await parent?.close();await repository?.close();throw error;}
}

function helperArgs(binding,args){return[args[0],binding.relativeParent,String(binding.repositoryStat.dev),String(binding.repositoryStat.ino),String(binding.parentStat.dev),String(binding.parentStat.ino),...args.slice(1)];}
function executePublisher(binding,args,{env=process.env,maxBuffer=1024*1024}={}){return new Promise((resolvePromise,reject)=>{const child=spawn(publisher,helperArgs(binding,args),{env,stdio:['ignore','pipe','pipe',binding.repository.fd,binding.parent.fd]});const stdout=[],stderr=[];let bytes=0;const collect=(target,chunk)=>{bytes+=chunk.length;if(bytes>maxBuffer){child.kill();reject(new Error('native review publisher output too large'));return;}target.push(chunk);};child.stdout.on('data',chunk=>collect(stdout,chunk));child.stderr.on('data',chunk=>collect(stderr,chunk));child.once('error',reject);child.once('close',code=>{const result={stdout:Buffer.concat(stdout),stderr:Buffer.concat(stderr)};if(code===0)resolvePromise(result);else{const error=new Error(`native review publisher failed (${code})`);Object.assign(error,result);reject(error);}});});}
async function nativePublish(binding,reviewOutput,verdictOutput,reviewBytes,verdictBytes,dependencies={}){const staging=await mkdtemp(join(tmpdir(),'dunton-review-publish-'));try{const reviewSource=join(staging,'review'),verdictSource=join(staging,'verdict');await writeFile(reviewSource,reviewBytes,{mode:0o600,flag:'wx'});await writeFile(verdictSource,verdictBytes,{mode:0o600,flag:'wx'});const run=dependencies.publishPair??((args,options)=>executePublisher(binding,args,options));await run(['publish',basename(reviewOutput),basename(verdictOutput),await realpath(reviewSource),await realpath(verdictSource),randomUUID()],{env:dependencies.publishEnvironment??process.env});}finally{await rm(staging,{recursive:true,force:true});}}
async function recoverPublications(binding,reviewOutput,verdictOutput){await executePublisher(binding,['recover']);for(const path of [reviewOutput,verdictOutput])try{await lstat(path);fail('review-output-exists');}catch(error){if(error.message==='review-output-exists')throw error;if(error.code!=='ENOENT')throw error;}}

export async function readCommittedReviewPair({reviewOutput,verdictOutput,dependencies={}}){if(dirname(reviewOutput)!==dirname(verdictOutput))fail('review-output-parents-differ');const binding=await validateOutputPaths(dirname(reviewOutput),[reviewOutput,verdictOutput]);try{const run=dependencies.verifyPair??((args,options)=>executePublisher(binding,args,options));let output;try{output=await run(['verify',basename(reviewOutput),basename(verdictOutput)],{maxBuffer:16*1024*1024});}catch{fail('native-review-pair-not-committed');}const bytes=Buffer.from(output.stdout),newline=bytes.indexOf(10),sizes=newline>0?bytes.subarray(0,newline).toString().split(' ').map(Number):[];if(sizes.length!==2||!sizes.every(Number.isSafeInteger)||newline+1+sizes[0]+sizes[1]!==bytes.length)fail('native-review-pair-not-committed');return{nativeReview:JSON.parse(bytes.subarray(newline+1,newline+1+sizes[0])),verdict:JSON.parse(bytes.subarray(newline+1+sizes[0]))};}finally{await binding.parent.close();await binding.repository.close();}}

export async function archiveReviewedSamples(capture,samples) {
  const temporary=await mkdtemp(join(tmpdir(),'dunton-native-review-'));try{
    await verifyArchive(capture.archive.path,capture.archive.sha256,temporary); const manifest=JSON.parse(await readFile(join(temporary,'manifest.json'))); const run=manifest.runs?.find(row=>row.subject==='dunton');
    if(!run||run.samples?.length!==samples.length)fail('native-review-dunton-run-missing'); const members=new Map(manifest.members.map(row=>[row.path,row]));const journalPath='subjects/dunton/native-actions.ndjson',journalMember=members.get(journalPath),journalBytes=await readFile(join(temporary,journalPath));if(!journalMember||journalMember.bytes!==journalBytes.length||journalMember.sha256!==sha(journalBytes))fail('native-review-journal-member-mismatch');const journal=journalBytes.toString().trimEnd().split('\n').map(line=>JSON.parse(line));if(journal.length!==samples.length)fail('native-review-journal-member-mismatch');
    return run.samples.map((row,index)=>{if(row.sequence!==index||row.sample!==samples[index])fail('native-review-sample-order-invalid');if(canonicalJson(journal[index])!==journalBytes.toString().trimEnd().split('\n')[index]||sha(Buffer.from(canonicalJson(journal[index])))!==row.journal_record_sha256)fail('native-review-journal-member-mismatch');const result={sequence:index,sample:row.sample};for(const [key,folder,digestKey,extension] of [['geometry','geometry','geometry_member_sha256','json'],['screenshot','screens','screenshot_member_sha256','png'],['accessibility','accessibility','accessibility_member_sha256','json']]){const path=`subjects/dunton/${folder}/${index}.${extension}`;const member=members.get(path);if(!member||member.sha256!==row[digestKey])fail(`native-review-${key}-member-mismatch`);result[key]={path,bytes:member.bytes,sha256:member.sha256};}return result;});
  }finally{await rm(temporary,{recursive:true,force:true});}
}

const derivedMachine=(value)=>({schema:value.schema,capture:value.capture,archive:value.archive,overall:value.overall,stories:value.stories});

export async function recordNativeReview(options) {
  const dependencies=options.dependencies??{}; const replay=dependencies.validateBrowse??validateBrowse; const getSamples=dependencies.reviewedSamples??archiveReviewedSamples; const now=dependencies.now??(()=>new Date().toISOString());
  const binding=await validateOutputPaths(options.repositoryRoot,[options.reviewOutput,options.verdictOutput]);const repositoryRoot=binding.repositoryRoot;
  try{
  await dependencies.beforePublisherHandoff?.();
  await recoverPublications(binding,options.reviewOutput,options.verdictOutput);
  const [inputFile,captureFile,machineFile]=await Promise.all([regularFile(options.input,'native-review-input'),regularFile(options.captureEvidence,'capture-evidence'),regularFile(options.machineVerdict,'machine-verdict')]);
  const input=json(inputFile,'native-review-input'),capture=json(captureFile,'capture-evidence'),machine=json(machineFile,'machine-verdict');
  const captureRef=relativeRef(repositoryRoot,options.captureEvidence,captureFile); const archiveRef={path:relative(repositoryRoot,capture.archive?.path??'').split('\\').join('/'),bytes:capture.archive?.bytes,sha256:capture.archive?.sha256};
  validateMachineVerdict(machine,{capture:captureRef,archive:archiveRef}); validateNativeReviewInput(input,{captureSha256:captureFile.sha256,machineSha256:machineFile.sha256,machineGeneratedAt:machine.generated_at});
  if(machine.stories[0].status!=='pending-human')fail('native-review-US-03-not-pending-human');
  const temporaryRoot=await mkdtemp(join(tmpdir(),'dunton-machine-replay-'));try{
    const recomputed=await replay({captureEvidence:options.captureEvidence,contractPath:options.contractPath,repositoryRoot,verdictOutput:join(temporaryRoot,'machine-verdict.json')});
    validateMachineVerdict(recomputed,{capture:captureRef,archive:archiveRef}); if(!exact(derivedMachine(machine),derivedMachine(recomputed)))fail('native-review-machine-replay-mismatch');
  }finally{await rm(temporaryRoot,{recursive:true,force:true});}
  const samples=JSON.parse(await readFile(options.contractPath)).samples; const reviewedSamples=await getSamples(capture,samples); const recordedAt=now(); timestamp(recordedAt,'native-review-recorded-at');
  const inputRef=relativeRef(repositoryRoot,options.input,inputFile); const machineRef=relativeRef(repositoryRoot,options.machineVerdict,machineFile);
  const nativeReview={schema:'dunton-browser-browse-native-review/v1',recorded_at:recordedAt,review_input:inputRef,reviewer:input.reviewer,reviewed_at:input.reviewed_at,judgment:input.us03_no_persistent_agent_chrome,capture:captureRef,machine_verdict:machineRef,reviewed_samples:reviewedSamples};
  validateNativeReview(nativeReview,{samples,reviewInput:inputRef,capture:captureRef,machineVerdict:machineRef,reviewedSamples}); const nativeBytes=Buffer.from(`${canonicalJson(nativeReview)}\n`); const nativeRef={path:relative(repositoryRoot,options.reviewOutput).split('\\').join('/'),bytes:nativeBytes.length,sha256:sha(nativeBytes)}; reference(nativeRef,'native review output');
  const stories=deriveCombinedStories(machine,nativeReview,nativeRef); const verdict={schema:'dunton-browser-browse-verdict/v1',generated_at:recordedAt,capture:captureRef,machine_verdict:machineRef,native_review:nativeRef,overall:'PARTIAL',stories,issue_closable:false}; validateCombinedVerdict(verdict,{capture:captureRef,machineVerdict:machineRef,nativeReview:nativeRef,machine,nativeReviewReceipt:nativeReview});
  const verdictBytes=Buffer.from(`${canonicalJson(verdict)}\n`);await nativePublish(binding,options.reviewOutput,options.verdictOutput,nativeBytes,verdictBytes,dependencies);
  return{nativeReview,verdict};
  }finally{await binding.parent.close();await binding.repository.close();}
}

export function parseNativeReviewArgs(argv) {
  const names=new Map([['--input','input'],['--capture-evidence','captureEvidence'],['--machine-verdict','machineVerdict'],['--contract','contractPath'],['--repository-root','repositoryRoot'],['--review-output','reviewOutput'],['--verdict-output','verdictOutput']]);if(!Array.isArray(argv)||argv.length!==14)fail('native-review-arguments-invalid');const result={};for(let i=0;i<argv.length;i+=2){const key=names.get(argv[i]);if(!key||Object.hasOwn(result,key)||typeof argv[i+1]!=='string'||!argv[i+1])fail('native-review-arguments-invalid');result[key]=resolve(argv[i+1]);}return result;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)recordNativeReview(parseNativeReviewArgs(process.argv.slice(2))).then(result=>process.stdout.write(`${canonicalJson(result)}\n`)).catch(error=>{process.stderr.write(`record-native-review: ${error.message}\n`);process.exitCode=error.message==='native-review-arguments-invalid'?2:1;});
