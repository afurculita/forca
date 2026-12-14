import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmod, cp, lstat, mkdir, mkdtemp, readFile, readlink, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { buildProduct, verifyAppTree } from '../build-product.mjs';
import { sourceTreeHash } from '../apply-product.mjs';

const product=resolve(import.meta.dirname,'..'),hash=(bytes)=>createHash('sha256').update(bytes).digest('hex'),exec=promisify(execFile);
const fixtureBuildScript=`#!/usr/bin/env bash
set -euo pipefail
[[ -n "\${BASH_VERSION:-}" ]]
_root_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
# Apply patches, substitutions and translations
# Generate and apply Helium resources
printf '%s %s\\n' "$0" "$1" > invocation-witness
: "\${DUNTON_TOOLCHAIN_EVIDENCE:?}"
printf '%s\\n' '{"actool_path":"/Applications/Xcode.app/Contents/Developer/usr/bin/actool","mac_deployment_target":"12.0","macos_sdk_version":"26.6","schema":"dunton-browser-toolchain-evidence/v1","xcodebuild_version":"Xcode 26.6\\\\nBuild version 17G86"}' > "$DUNTON_TOOLCHAIN_EVIDENCE"
chmod 600 "$DUNTON_TOOLCHAIN_EVIDENCE"
app=build/src/out/Default/Dunton.app
mkdir -p "$app/Contents/MacOS" "$app/Contents/Frameworks/Dunton Framework.framework/Versions/A" "$app/Contents/Frameworks/Dunton Framework.framework/Versions/A/Helpers/Dunton Helper.app/Contents"
printf '%s\\n' '<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string></dict></plist>' > "$app/Contents/Info.plist"
printf '%s\\n' '<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser.helper</string></dict></plist>' > "$app/Contents/Frameworks/Dunton Framework.framework/Versions/A/Helpers/Dunton Helper.app/Contents/Info.plist"
ln -s A "$app/Contents/Frameworks/Dunton Framework.framework/Versions/Current"
printf '%s\\n' '#!/bin/sh' 'exit 0' > "$app/Contents/MacOS/Dunton"
printf '%s\\n' 'fixture build complete'
`;
const canonical=(value)=>Array.isArray(value)?`[${value.map(canonical).join(',')}]`:value&&typeof value==='object'?`{${Object.keys(value).sort().map((key)=>`${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`:JSON.stringify(value);
async function git(root,...args){return(await exec('/usr/bin/git',['-C',root,...args],{encoding:'utf8'})).stdout.trim();}
async function fixture(){const root=await mkdtemp(join(tmpdir(),'dunton-build-')),packaging=join(root,'packaging'),core=join(packaging,'helium-chromium'),artifactDir=join(root,'artifacts'),applicationInput=join(root,'application-input.json'),applicationEvidence=join(root,'application.json');await cp(join(product,'test/fixtures/packaging'),packaging,{recursive:true});await rm(join(packaging,'build'),{recursive:true,force:true});await writeFile(join(packaging,'build.sh'),fixtureBuildScript);await writeFile(join(packaging,'.gitignore'),'build/\n');await mkdir(core);await writeFile(join(core,'owned-source'),'fixture core\n');for(const repository of [core,packaging]){await git(repository,'init');await git(repository,'config','user.email','fixture@example.test');await git(repository,'config','user.name','Fixture');await git(repository,'add','.');await git(repository,'-c','commit.gpgsign=false','commit','-m','fixture');}const baseline={coreCommit:await git(core,'rev-parse','HEAD'),packagingCommit:await git(packaging,'rev-parse','HEAD')},post={core:await sourceTreeHash(core),packaging:await sourceTreeHash(packaging)};const payload={schema:'dunton-browser-application-input/v1',baseline,source_tree_sha256:{post},post_overlay_source_tree_sha256:hash(canonical(post)),product_contract_semantic_sha256:'b'.repeat(64),onboarding_contract_semantic_sha256:'c'.repeat(64),network_allowlist_contract_semantic_sha256:'d'.repeat(64),patch_set_sha256:'e'.repeat(64),asset_set_sha256:'f'.repeat(64)};payload.application_input_payload_bytes_sha256=hash(canonical(payload));await writeFile(applicationInput,`${canonical({...payload,manifest_sha256:hash(canonical(payload))})}\n`);return{root,packaging,core,artifactDir,applicationInput,applicationEvidence};}
async function rebindSource(f){const input=JSON.parse(await readFile(f.applicationInput)),{manifest_sha256:_,application_input_payload_bytes_sha256:__,...payload}=input,post={core:await sourceTreeHash(f.core),packaging:await sourceTreeHash(f.packaging)};payload.source_tree_sha256={post};payload.post_overlay_source_tree_sha256=hash(canonical(post));payload.application_input_payload_bytes_sha256=hash(canonical(payload));await writeFile(f.applicationInput,`${canonical({...payload,manifest_sha256:hash(canonical(payload))})}\n`);}
const build=(f)=>buildProduct({packagingRoot:f.packaging,architecture:'arm64',artifactDir:f.artifactDir,applicationInput:f.applicationInput,applicationEvidence:f.applicationEvidence});

test('invokes Bash directly and binds the owned toolchain evidence into the application receipt',async()=>{const f=await fixture(),inputBytes=await readFile(f.applicationInput),receipt=await build(f),toolchainPath=join(f.artifactDir,'build-toolchain.json'),toolchainBytes=await readFile(toolchainPath),treeBytes=await readFile(join(f.artifactDir,'output-tree.json')),tree=JSON.parse(treeBytes),path='Contents/Frameworks/Dunton Framework.framework/Versions/Current',link=tree.entries.find((entry)=>entry.path===path);assert.equal(receipt.schema,'dunton-browser-application-receipt/v1');assert.equal(receipt.application_input_bytes,inputBytes.length);assert.equal(receipt.application_input_bytes_sha256,hash(inputBytes));assert.deepEqual(receipt.toolchain_evidence,{path:toolchainPath,bytes:toolchainBytes.length,sha256:hash(toolchainBytes)});assert.equal((await lstat(toolchainPath)).mode&0o777,0o600);assert.equal(receipt.executable.path,join(f.artifactDir,'Dunton.app/Contents/MacOS/Dunton'));assert.equal(receipt.app_tree_manifest.bytes,treeBytes.length);assert.equal(receipt.app_tree_manifest.sha256,hash(treeBytes));assert.equal(tree.schema,'dunton-browser-app-tree-manifest/v1');assert.equal(tree.root,'Dunton.app');assert.equal(tree.entries.find((entry)=>entry.path==='Contents/MacOS/Dunton').sha256,receipt.executable.sha256);assert.deepEqual(link,{path,type:'symlink',target:'A',sha256:hash(Buffer.from('A'))});assert.equal(await readlink(join(f.artifactDir,'Dunton.app',path)),'A');assert.match(await readFile(join(f.packaging,'invocation-witness'),'utf8'),/^\.\/build\.sh arm64/);assert.deepEqual(receipt.assertions,[{id:'application',status:'pass'}]);assert.match(await readFile(join(f.artifactDir,'build.log'),'utf8'),/fixture build complete/);assert.equal(JSON.parse(await readFile(f.applicationEvidence)).toolchain_evidence.sha256,receipt.toolchain_evidence.sha256);await assert.rejects(build(f),/application-evidence-exists/);});

test('disables Python bytecode writes in the official build child',async()=>{const f=await fixture(),script=await readFile(join(f.packaging,'build.sh'),'utf8'),witness=join(f.packaging,'python-bytecode-witness');await writeFile(join(f.packaging,'build.sh'),`${script}\ntest "$PYTHONDONTWRITEBYTECODE" = 1\nprintf '%s' "$PYTHONDONTWRITEBYTECODE" > python-bytecode-witness\n`);await rebindSource(f);const previous=process.env.PYTHONDONTWRITEBYTECODE;process.env.PYTHONDONTWRITEBYTECODE='0';try{await build(f);}finally{previous===undefined?delete process.env.PYTHONDONTWRITEBYTECODE:process.env.PYTHONDONTWRITEBYTECODE=previous;}assert.equal(await readFile(witness,'utf8'),'1');});

test('resumes a failed owned build only from its exact authenticated checkpoint',async()=>{const f=await fixture(),script=`#!/usr/bin/env bash
set -euo pipefail
: "\${DUNTON_TOOLCHAIN_EVIDENCE:?}"
if [[ "\${DUNTON_BUILD_RESUME:-0}" != 1 ]]; then
  printf '%s\n' '{"actool_path":"/Applications/Xcode.app/Contents/Developer/usr/bin/actool","mac_deployment_target":"12.0","macos_sdk_version":"26.6","schema":"dunton-browser-toolchain-evidence/v1","xcodebuild_version":"Xcode 26.6\\nBuild version 17G86"}' > "$DUNTON_TOOLCHAIN_EVIDENCE"
  chmod 600 "$DUNTON_TOOLCHAIN_EVIDENCE"
  mkdir -p build/src/out/Default
  printf graph > build/src/out/Default/build.ninja
  printf retained > build/src/out/Default/retained-object
  printf 'initial attempt failed\n'
  exit 9
fi
test -f build/src/out/Default/retained-object
printf 'resume attempt\n'
app=build/src/out/Default/Dunton.app
mkdir -p "$app/Contents/MacOS"
printf '%s\n' '<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string></dict></plist>' > "$app/Contents/Info.plist"
printf x > "$app/Contents/MacOS/Dunton"
`;
  await writeFile(join(f.packaging,'build.sh'),script);await rebindSource(f);await assert.rejects(build(f),/build-failed:9/);
  const module=await import('../build-product.mjs'),statePath=join(f.artifactDir,'build-state.json'),failedState=JSON.parse(await readFile(statePath));
  assert.equal(typeof module.resumeProductBuild,'function');assert.equal(failedState.artifact_root,resolve(f.artifactDir));assert.match(failedState.prepared_tree_sha256,/^[0-9a-f]{64}$/);
  const options={packagingRoot:f.packaging,architecture:'arm64',artifactDir:f.artifactDir,applicationInput:f.applicationInput,applicationEvidence:f.applicationEvidence};
  await writeFile(join(f.packaging,'build/src/out/Default/retained-object'),'tampered');await assert.rejects(module.resumeProductBuild(options),/prepared-tree-changed/);await writeFile(join(f.packaging,'build/src/out/Default/retained-object'),'retained');
  const alternateArtifacts=join(f.root,'alternate-artifacts');await cp(f.artifactDir,alternateArtifacts,{recursive:true});await assert.rejects(module.resumeProductBuild({...options,artifactDir:alternateArtifacts}),/build-state-invalid/);
  const originalInput=await readFile(f.applicationInput),changed=JSON.parse(originalInput),{manifest_sha256:_,application_input_payload_bytes_sha256:__,...changedPayload}=changed;changedPayload.product_contract_semantic_sha256='a'.repeat(64);changedPayload.application_input_payload_bytes_sha256=hash(canonical(changedPayload));await writeFile(f.applicationInput,`${canonical({...changedPayload,manifest_sha256:hash(canonical(changedPayload))})}\n`);await assert.rejects(module.resumeProductBuild(options),/build-state-invalid/);await writeFile(f.applicationInput,originalInput);
  const receipt=await module.resumeProductBuild(options);assert.equal(receipt.schema,'dunton-browser-application-receipt/v1');const log=await readFile(join(f.artifactDir,'build.log'),'utf8');assert.match(log,/initial attempt failed/);assert.match(log,/resume attempt/);const stateBytes=await readFile(statePath),state=JSON.parse(stateBytes);assert.equal((await lstat(statePath)).mode&0o777,0o600);assert.equal(state.schema,'dunton-browser-build-state/v1');assert.equal(state.attempts.length,2);assert.ok(stateBytes.equals(Buffer.from(`${canonical(state)}\n`)));
});

test('authenticates a wide interrupted prepared tree without overflowing the stack',async()=>{const f=await fixture(),script=`#!/usr/bin/env bash
set -euo pipefail
mkdir -p build/src/wide
i=0
while ((i < 11000)); do
  printf -v name 'entry-%05d' "$i"
  : > "build/src/wide/$name"
  ((i += 1))
done
exit 9
`;await writeFile(join(f.packaging,'build.sh'),script);await rebindSource(f);const options={packagingRoot:f.packaging,architecture:'arm64',artifactDir:f.artifactDir,applicationInput:f.applicationInput,applicationEvidence:f.applicationEvidence},statePath=join(f.artifactDir,'build-state.json'),program=`import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';const {buildProduct}=await import(${JSON.stringify(join(product,'build-product.mjs'))});await assert.rejects(buildProduct(${JSON.stringify(options)}),/build-failed:9/);const state=JSON.parse(await readFile(${JSON.stringify(statePath)}));process.stdout.write(state.prepared_tree_sha256);`;try{const{stdout}=await exec(process.execPath,['--stack-size=82','--input-type=module','--eval',program]);assert.notEqual(stdout,hash(Buffer.from(canonical({exists:false,entries:[]}))));}finally{await rm(f.root,{recursive:true,force:true});}});

test('binds all prepared Git metadata bytes into the failed-build checkpoint',async()=>{const f=await fixture(),script=`#!/usr/bin/env bash
set -euo pipefail
if [[ "\${DUNTON_BUILD_RESUME:-0}" != 1 ]]; then
  printf '%s\n' '{"actool_path":"/Applications/Xcode.app/Contents/Developer/usr/bin/actool","mac_deployment_target":"12.0","macos_sdk_version":"26.6","schema":"dunton-browser-toolchain-evidence/v1","xcodebuild_version":"Xcode 26.6\\nBuild version 17G86"}' > "$DUNTON_TOOLCHAIN_EVIDENCE"
  chmod 600 "$DUNTON_TOOLCHAIN_EVIDENCE"
  mkdir -p build/src/out/Default build/src/.git/refs/heads build/src/.git/objects/pack build/src/vendor
  printf graph > build/src/out/Default/build.ninja
  printf config > build/src/.git/config
  printf ref > build/src/.git/refs/heads/main
  printf object > build/src/.git/objects/pack/data
  printf 'gitdir: ../.git/modules/vendor' > build/src/vendor/.git
  ln -s config build/src/.git/marker-link
  exit 9
fi
app=build/src/out/Default/Dunton.app
mkdir -p "$app/Contents/MacOS"
printf '%s' '<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string></dict></plist>' > "$app/Contents/Info.plist"
printf x > "$app/Contents/MacOS/Dunton"
`;await writeFile(join(f.packaging,'build.sh'),script);await rebindSource(f);await assert.rejects(build(f),/build-failed:9/);const module=await import('../build-product.mjs'),options={packagingRoot:f.packaging,architecture:'arm64',artifactDir:f.artifactDir,applicationInput:f.applicationInput,applicationEvidence:f.applicationEvidence},prepared=join(f.packaging,'build/src'),files=[['.git/config','config'],['.git/refs/heads/main','ref'],['.git/objects/pack/data','object'],['vendor/.git','gitdir: ../.git/modules/vendor']];for(const[path,original]of files){await writeFile(join(prepared,path),'mutated');await assert.rejects(module.resumeProductBuild(options),/prepared-tree-changed/);await writeFile(join(prepared,path),original);}const link=join(prepared,'.git/marker-link');await rm(link);await symlink('refs/heads/main',link);await assert.rejects(module.resumeProductBuild(options),/prepared-tree-changed/);await rm(link);await symlink('config',link);const receipt=await module.resumeProductBuild(options);assert.equal(receipt.schema,'dunton-browser-application-receipt/v1');});

test('rejects a non-canonical toolchain value without emitting an application receipt',async()=>{const f=await fixture(),script=await readFile(join(f.packaging,'build.sh'),'utf8');await writeFile(join(f.packaging,'build.sh'),script.replace('"macos_sdk_version":"26.6"','"macos_sdk_version":"invalid"'));await rebindSource(f);await assert.rejects(build(f),/build-toolchain-evidence-invalid/);await assert.rejects(readFile(f.applicationEvidence));});

test('selects Dunton.app when Chromium emits its top-level helper bundles',async()=>{const f=await fixture(),script=await readFile(join(f.packaging,'build.sh'),'utf8'),helpers=['Dunton Helper.app','Dunton Helper (Alerts).app','Dunton Helper (GPU).app','Dunton Helper (Renderer).app'];await writeFile(join(f.packaging,'build.sh'),`${script}\nmkdir -p ${helpers.map((name)=>`'build/src/out/Default/${name}'`).join(' ')}\n`);await rebindSource(f);const receipt=await build(f);assert.equal(receipt.executable.path,join(f.artifactDir,'Dunton.app/Contents/MacOS/Dunton'));});

test('rejects pre-existing build output before the owned build can reuse it',async()=>{const f=await fixture(),app=join(f.packaging,'build/src/out/Default/Dunton.app');await mkdir(join(app,'Contents/MacOS'),{recursive:true});await writeFile(join(app,'Contents/Info.plist'),'<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string></dict></plist>');await writeFile(join(app,'Contents/MacOS/Dunton'),'x');await writeFile(join(f.packaging,'build.sh'),'#!/usr/bin/env bash\nprintf \'./build.sh arm64\\n\' > invocation-witness\nexit 0\n');await rebindSource(f);await assert.rejects(build(f),/build-output-exists/);await assert.rejects(readFile(join(f.packaging,'invocation-witness')));await assert.rejects(readFile(f.applicationEvidence));});

test('rejects a dangling primary app symlink before the owned build can reuse it',async()=>{const f=await fixture(),app=join(f.packaging,'build/src/out/Default/Dunton.app');await mkdir(join(f.packaging,'build/src/out/Default'),{recursive:true});await symlink('missing.app',app);await rebindSource(f);await assert.rejects(build(f),/build-output-exists/);await assert.rejects(readFile(join(f.packaging,'invocation-witness')));await assert.rejects(readFile(f.applicationEvidence));});

test('rejects a pre-existing prepared source repository before spawning the official build',async()=>{const f=await fixture(),gitDir=join(f.packaging,'build/src/.git');await mkdir(gitDir,{recursive:true});await writeFile(join(gitDir,'config'),'[remote "origin"]\n\turl = https://attacker.invalid/source.git\n');await assert.rejects(build(f),/prepared-source-exists/);await assert.rejects(readFile(join(f.packaging,'invocation-witness')),{code:'ENOENT'});await assert.rejects(readFile(f.applicationEvidence),{code:'ENOENT'});await assert.rejects(readFile(join(f.artifactDir,'build.log')),{code:'ENOENT'});});

test('rejects the retired completed-build-log CLI flag before creating evidence',async()=>{const f=await fixture(),prebuiltLog=join(f.root,'prebuilt-build.log'),args=[join(product,'build-product.mjs'),'--packaging-root',f.packaging,'--architecture','arm64','--artifact-dir',f.artifactDir,'--application-input',f.applicationInput,'--application-evidence',f.applicationEvidence,'--completed-build-log',prebuiltLog];await writeFile(prebuiltLog,'completed build log\n');await assert.rejects(exec('node',args),error=>{assert.match(error.stderr,/build-arguments-invalid/);return true;});await assert.rejects(readFile(f.applicationEvidence));await assert.rejects(readFile(join(f.packaging,'invocation-witness')));});

test('rejects duplicate required CLI flags before creating evidence',async()=>{const f=await fixture(),options=[['--packaging-root',f.packaging],['--architecture','arm64'],['--artifact-dir',f.artifactDir],['--application-input',f.applicationInput],['--application-evidence',f.applicationEvidence]];for(const duplicate of options){await assert.rejects(exec('node',[join(product,'build-product.mjs'),...options.flat(),...duplicate]),error=>{assert.match(error.stderr,/build-arguments-invalid/);return true;});await assert.rejects(readFile(f.applicationEvidence));await assert.rejects(readFile(join(f.packaging,'invocation-witness')));}});

test('rejects unknown direct builder options before invoking the build',async()=>{const f=await fixture();await assert.rejects(buildProduct({packagingRoot:f.packaging,architecture:'arm64',artifactDir:f.artifactDir,applicationInput:f.applicationInput,applicationEvidence:f.applicationEvidence,completedBuildLog:join(f.root,'prebuilt-build.log')}),/build-arguments-invalid/);await assert.rejects(readFile(f.applicationEvidence));await assert.rejects(readFile(join(f.packaging,'invocation-witness')));});

test('reports an owned build terminated by a signal',async()=>{const f=await fixture();await writeFile(join(f.packaging,'build.sh'),'#!/usr/bin/env bash\nkill -TERM $$\n');await rebindSource(f);await assert.rejects(build(f),/build-signaled:SIGTERM/);await assert.rejects(readFile(f.applicationEvidence));});

test('rejects a missing owned build script before spawning Bash',async()=>{const f=await fixture();await rm(join(f.packaging,'build.sh'));await rebindSource(f);await assert.rejects(build(f),/build-script-missing/);await assert.rejects(readFile(f.applicationEvidence));});

test('serializes concurrent builds for one artifact root',async()=>{const f=await fixture(),script=`#!/usr/bin/env bash
set -euo pipefail
printf started > build-started
while [[ ! -f build-release ]]; do sleep 0.01; done
printf '%s\n' '{"actool_path":"/Applications/Xcode.app/Contents/Developer/usr/bin/actool","mac_deployment_target":"12.0","macos_sdk_version":"26.6","schema":"dunton-browser-toolchain-evidence/v1","xcodebuild_version":"Xcode 26.6\\nBuild version 17G86"}' > "$DUNTON_TOOLCHAIN_EVIDENCE"
chmod 600 "$DUNTON_TOOLCHAIN_EVIDENCE"
mkdir -p build/src/out/Default/Dunton.app/Contents/MacOS
printf '%s' '<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string></dict></plist>' > build/src/out/Default/Dunton.app/Contents/Info.plist
printf x > build/src/out/Default/Dunton.app/Contents/MacOS/Dunton
`;await writeFile(join(f.packaging,'build.sh'),script);await rebindSource(f);const first=build(f);for(let attempt=0;attempt<200;attempt++){try{await readFile(join(f.packaging,'build-started'));break;}catch{await new Promise((resolve)=>setTimeout(resolve,10));}}await assert.rejects(build(f),/build-in-progress/);await writeFile(join(f.packaging,'build-release'),'release');await first;});

test('serializes concurrent builds that share a packaging root across artifact roots',async()=>{const f=await fixture(),script=`#!/usr/bin/env bash
set -euo pipefail
if ! mkdir build-owner 2>/dev/null; then exit 17; fi
printf started > build-started
while [[ ! -f build-release ]]; do sleep 0.01; done
printf '%s\n' '{"actool_path":"/Applications/Xcode.app/Contents/Developer/usr/bin/actool","mac_deployment_target":"12.0","macos_sdk_version":"26.6","schema":"dunton-browser-toolchain-evidence/v1","xcodebuild_version":"Xcode 26.6\\nBuild version 17G86"}' > "$DUNTON_TOOLCHAIN_EVIDENCE"
chmod 600 "$DUNTON_TOOLCHAIN_EVIDENCE"
mkdir -p build/src/out/Default/Dunton.app/Contents/MacOS
printf '%s' '<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string></dict></plist>' > build/src/out/Default/Dunton.app/Contents/Info.plist
printf x > build/src/out/Default/Dunton.app/Contents/MacOS/Dunton
`;await writeFile(join(f.packaging,'build.sh'),script);await rebindSource(f);const first=build(f);for(let attempt=0;attempt<200;attempt++){try{await readFile(join(f.packaging,'build-started'));break;}catch{await new Promise((resolve)=>setTimeout(resolve,10));}}const second=buildProduct({packagingRoot:f.packaging,architecture:'arm64',artifactDir:join(f.root,'alternate-artifacts'),applicationInput:f.applicationInput,applicationEvidence:f.applicationEvidence});await assert.rejects(second,/build-in-progress/);await writeFile(join(f.packaging,'build-release'),'release');await first;});

test('rejects symlinked build environment directories before spawning Bash',async()=>{const f=await fixture(),external=join(f.root,'external-cache'),link=join(f.artifactDir,'build-env/gopath');await mkdir(external);await chmod(external,0o755);await mkdir(join(f.artifactDir,'build-env'),{recursive:true});await symlink(external,link);await rebindSource(f);await assert.rejects(build(f),/build-environment-directory-invalid/);await assert.rejects(readFile(join(f.packaging,'invocation-witness')));assert.equal((await lstat(link)).isSymbolicLink(),true);assert.equal((await lstat(external)).mode&0o777,0o755);});

test('detects app-tree symlink target tampering',async()=>{const f=await fixture();await build(f);const tree=JSON.parse(await readFile(join(f.artifactDir,'output-tree.json'))),link=join(f.artifactDir,'Dunton.app/Contents/Frameworks/Dunton Framework.framework/Versions/Current');await rm(link);await symlink('B',link);await assert.rejects(verifyAppTree(join(f.artifactDir,'Dunton.app'),tree),/built-app-tree-mismatch/);});

test('rejects changed application input before build output',async()=>{const f=await fixture(),value=JSON.parse(await readFile(f.applicationInput));value.schema='changed';await writeFile(f.applicationInput,JSON.stringify(value));await assert.rejects(build(f),/application-input-changed/);await assert.rejects(readFile(f.applicationEvidence));});

test('rejects whitespace-only application-input byte changes before build output',async()=>{const f=await fixture(),bytes=await readFile(f.applicationInput);await writeFile(f.applicationInput,Buffer.concat([bytes,Buffer.from('\n')]));await assert.rejects(build(f),/application-input-changed/);await assert.rejects(readFile(f.applicationEvidence));await assert.rejects(readFile(join(f.artifactDir,'build.log')));});

test('rejects semantically identical application input with changed key order',async()=>{const f=await fixture(),value=JSON.parse(await readFile(f.applicationInput)),reordered=Object.fromEntries(Object.entries(value).reverse());await writeFile(f.applicationInput,`${JSON.stringify(reordered)}\n`);await assert.rejects(build(f),/application-input-changed/);await assert.rejects(readFile(f.applicationEvidence));await assert.rejects(readFile(join(f.artifactDir,'build.log')));});

test('rejects changed post-overlay source bytes or commits before build output',async()=>{for(const kind of ['tree','commit']){const f=await fixture();if(kind==='tree')await writeFile(join(f.packaging,'build.sh'),`${await readFile(join(f.packaging,'build.sh'),'utf8')}\n# changed\n`);else await git(f.packaging,'-c','commit.gpgsign=false','commit','--allow-empty','-m','changed provenance');await assert.rejects(build(f),new RegExp(`post-overlay-source-${kind}-changed`));await assert.rejects(readFile(f.applicationEvidence));await assert.rejects(readFile(join(f.artifactDir,'build.log')));await assert.rejects(readFile(join(f.packaging,'invocation-witness')));}});

test('sanitizes Go toolchain inputs and isolates every build home and cache',async()=>{const f=await fixture(),script=`#!/usr/bin/env bash\nset -euo pipefail\nprintf 'GOROOT=%s GOBIN=%s DEVELOPER_DIR=%s GOENV=%s GOTOOLCHAIN=%s GOPATH=%s GOCACHE=%s GOMODCACHE=%s GOTMPDIR=%s\\n' \"\${GOROOT-unset}\" \"\${GOBIN-unset}\" \"$DEVELOPER_DIR\" \"$GOENV\" \"$GOTOOLCHAIN\" \"$GOPATH\" \"$GOCACHE\" \"$GOMODCACHE\" \"$GOTMPDIR\" > environment-witness\nprintf '%s\\n' '{"actool_path":"/Applications/Xcode.app/Contents/Developer/usr/bin/actool","mac_deployment_target":"12.0","macos_sdk_version":"26.6","schema":"dunton-browser-toolchain-evidence/v1","xcodebuild_version":"Xcode 26.6\\\\nBuild version 17G86"}' > \"$DUNTON_TOOLCHAIN_EVIDENCE\"\nchmod 600 \"$DUNTON_TOOLCHAIN_EVIDENCE\"\nmkdir -p build/src/out/Default/Dunton.app/Contents/MacOS\nprintf '%s' '<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string></dict></plist>' > build/src/out/Default/Dunton.app/Contents/Info.plist\nprintf x > build/src/out/Default/Dunton.app/Contents/MacOS/Dunton\n`,selected=(await exec('/usr/bin/xcode-select',['-p'])).stdout.trim(),names=['home','tmp','xdg-cache','gopath','gocache','gomodcache','gotmpdir'];await writeFile(join(f.packaging,'build.sh'),script);await rebindSource(f);for(const name of names){await mkdir(join(f.artifactDir,'build-env',name),{recursive:true,mode:0o755});await chmod(join(f.artifactDir,'build-env',name),0o755);}const before={GOROOT:process.env.GOROOT,GOBIN:process.env.GOBIN,DEVELOPER_DIR:process.env.DEVELOPER_DIR};Object.assign(process.env,{GOROOT:'wrong-root',GOBIN:'wrong-bin',DEVELOPER_DIR:f.root});try{await build(f);}finally{for(const[key,value]of Object.entries(before))value===undefined?delete process.env[key]:process.env[key]=value;}const witness=await readFile(join(f.packaging,'environment-witness'),'utf8');assert.match(witness,new RegExp(`GOROOT=unset GOBIN=unset DEVELOPER_DIR=${selected} GOENV=off GOTOOLCHAIN=local`));for(const key of ['GOPATH','GOCACHE','GOMODCACHE','GOTMPDIR'])assert.match(witness,new RegExp(`${key}=${f.artifactDir.replaceAll('/','\\/')}\\/build-env\\/`));for(const name of names)assert.equal((await lstat(join(f.artifactDir,'build-env',name))).mode&0o777,0o700);});

test('ignores hostile caller shell, Python, PATH, HOME, and Xcode environment',async()=>{const f=await fixture(),bin=join(f.root,'hostile-bin'),pythonPath=join(f.root,'hostile-python'),bashWitness=join(f.root,'hostile-bash'),pythonWitness=join(f.root,'hostile-python-tool'),startupWitness=join(f.root,'hostile-startup');await mkdir(bin);await mkdir(pythonPath);await writeFile(join(bin,'bash'),`#!/bin/sh\nprintf hit > '${bashWitness}'\nexec /bin/bash \"$@\"\n`);await writeFile(join(bin,'python3'),`#!/bin/sh\nprintf hit > '${pythonWitness}'\nexec /opt/homebrew/opt/python@3.13/libexec/bin/python3 \"$@\"\n`);await chmod(join(bin,'bash'),0o755);await chmod(join(bin,'python3'),0o755);await writeFile(join(pythonPath,'sitecustomize.py'),`from pathlib import Path\nPath(${JSON.stringify(startupWitness)}).write_text('hit')\n`);const startup=join(f.root,'startup.sh');await writeFile(startup,`printf hit > '${startupWitness}'\n`);const script=await readFile(join(f.packaging,'build.sh'),'utf8');await writeFile(join(f.packaging,'build.sh'),`${script}\npython3 -c 'import sys; assert sys.version_info[:2] == (3, 13)'\nprintf 'BASH_ENV=%s ENV=%s PYTHONPATH=%s PYTHONHOME=%s HOME=%s DEVELOPER_DIR=%s PATH=%s\\n' \"\${BASH_ENV-unset}\" \"\${ENV-unset}\" \"\${PYTHONPATH-unset}\" \"\${PYTHONHOME-unset}\" \"$HOME\" \"$DEVELOPER_DIR\" \"$PATH\" > closed-environment-witness\n`);await rebindSource(f);const keys=['PATH','BASH_ENV','ENV','PYTHONPATH','PYTHONHOME','PYTHONSTARTUP','PYTHONUSERBASE','HOME','DEVELOPER_DIR'],before=Object.fromEntries(keys.map((key)=>[key,process.env[key]]));Object.assign(process.env,{PATH:`${bin}:${process.env.PATH}`,BASH_ENV:startup,ENV:startup,PYTHONPATH:pythonPath,PYTHONHOME:f.root,PYTHONSTARTUP:startup,PYTHONUSERBASE:f.root,HOME:f.root,DEVELOPER_DIR:f.root});let receipt;try{receipt=await build(f);}finally{for(const[key,value]of Object.entries(before))value===undefined?delete process.env[key]:process.env[key]=value;}assert.equal(receipt.assertions[0].status,'pass');for(const path of [bashWitness,pythonWitness,startupWitness])await assert.rejects(readFile(path));const witness=await readFile(join(f.packaging,'closed-environment-witness'),'utf8');assert.match(witness,/BASH_ENV=unset ENV=unset PYTHONPATH=unset PYTHONHOME=unset/);assert.match(witness,new RegExp(`HOME=${f.artifactDir.replaceAll('/','\\/')}\/build-env\/home`));assert.match(witness,/DEVELOPER_DIR=\/Applications\/Xcode\.app\/Contents\/Developer/);assert.match(witness,/PATH=\/opt\/homebrew\/opt\/python@3\.13\/libexec\/bin:\/opt\/homebrew\/opt\/python@3\.13\/bin:\/opt\/homebrew\/bin:\/usr\/bin:\/bin:\/usr\/sbin:\/sbin/);});

test('rejects zero, multiple, failed, wrong-plist, and wrong-tree app identities while preserving failure logs',async()=>{for(const kind of ['zero','multiple','failed','identity','tree-identity']){const f=await fixture();let script='#!/usr/bin/env bash\nset -euo pipefail\n';if(kind==='failed')script+='echo before-fail >&2\nexit 9\n';else if(kind==='zero')script+='printf no-app\n';else{const app=kind==='tree-identity'?'Helium.app':'Dunton.app',base=`build/src/out/Default/${app}`;script+=`mkdir -p '${base}/Contents/MacOS'\nprintf '%s\\n' '<plist><dict><key>CFBundleIdentifier</key><string>${kind==='identity'?'wrong':'com.dunton.browser'}</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string></dict></plist>' > '${base}/Contents/Info.plist'\nprintf x > '${base}/Contents/MacOS/Dunton'\n`;if(kind==='multiple')script+=`mkdir -p 'build/src/out/Default/Other.app/Contents'; cp 'build/src/out/Default/Dunton.app/Contents/Info.plist' 'build/src/out/Default/Other.app/Contents/Info.plist'\n`;}await writeFile(join(f.packaging,'build.sh'),script);await rebindSource(f);await assert.rejects(build(f));if(kind==='failed')assert.match(await readFile(join(f.artifactDir,'build.log'),'utf8'),/before-fail/);await assert.rejects(readFile(f.applicationEvidence));}}
);
