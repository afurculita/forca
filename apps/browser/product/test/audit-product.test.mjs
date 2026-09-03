import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chmod, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { auditProduct } from '../audit-product.mjs';
import { appTreeEntries } from '../build-product.mjs';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const canonical = (value) => Array.isArray(value) ? `[${value.map(canonical).join(',')}]` : value && typeof value === 'object' ? `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}` : JSON.stringify(value);
const productDirectory = join(import.meta.dirname, '..');
const contracts = await Promise.all(['product.json', 'onboarding.json', 'network-allowlist.json'].map(async (name) => JSON.parse(await readFile(join(productDirectory, 'contract', name), 'utf8'))));
const localWebUiPayloads = await Promise.all([
  readFile(join(productDirectory, 'onboarding', 'dunton-webui.css')),
  readFile(join(productDirectory, 'onboarding', 'fonts', 'bricolage-grotesque-latin-wght-normal.woff2')),
  readFile(join(productDirectory, 'onboarding', 'fonts', 'ibm-plex-sans-latin-wght-normal.woff2')),
]);

function dataPack(resources, { encoding = 0, aliases = [], textEncoding = 'utf8', version = 5 } = {}) {
  const entries = [...resources.entries()].sort(([left], [right]) => left - right).map(([id, value]) => [id, gzipSync(Buffer.isBuffer(value) ? value : Buffer.from(value, textEncoding))]);
  if (![4, 5].includes(version) || (version === 4 && aliases.length > 0)) throw new Error('fixture-data-pack-invalid');
  const headerBytes = version === 4 ? 9 : 12;
  const index = Buffer.alloc(headerBytes + (entries.length + 1) * 6 + aliases.length * 4);
  index.writeUInt32LE(version, 0);
  if (version === 4) { index.writeUInt32LE(entries.length, 4); index.writeUInt8(encoding, 8); }
  else { index.writeUInt8(encoding, 4); index.writeUInt16LE(entries.length, 8); index.writeUInt16LE(aliases.length, 10); }
  let offset = index.length;
  for (let position = 0; position < entries.length; position += 1) { index.writeUInt16LE(entries[position][0], headerBytes + position * 6); index.writeUInt32LE(offset, headerBytes + position * 6 + 2); offset += entries[position][1].length; }
  index.writeUInt16LE(0, headerBytes + entries.length * 6); index.writeUInt32LE(offset, headerBytes + entries.length * 6 + 2);
  for (let position = 0; position < aliases.length; position += 1) { index.writeUInt16LE(aliases[position][0], headerBytes + (entries.length + 1) * 6 + position * 4); index.writeUInt16LE(entries.findIndex(([id]) => id === aliases[position][1]), headerBytes + (entries.length + 1) * 6 + position * 4 + 2); }
  return Buffer.concat([index, ...entries.map(([, value]) => value)]);
}

function ownedDataPack(withRoutes = true, { aliases = false, textEncoding = 'utf8', extra = '', stylesheet = localWebUiPayloads[0], fonts = localWebUiPayloads.slice(1), version = 5, ownedIds = [40390, 40391, 40392, 40393, 40394, 40395, 40396, 40397] } = {}) {
  const privacy = withRoutes ? 'dunton://policy/privacy' : 'privacy';
  const terms = withRoutes ? 'dunton://policy/terms' : 'terms';
  const support = withRoutes ? 'dunton://support' : 'support';
  const directIds = aliases ? [100, 101, 102, 103, 104, 105, 106, 107] : ownedIds;
  const values = [`Browse without an account ${privacy} ${extra}`, 'setDuntonOnboardingState', `Privacy ${terms} ${support}`, `Terms ${privacy} ${support}`, `Support ${privacy} ${terms}`, stylesheet, ...fonts];
  return dataPack(new Map(directIds.map((id, index) => [id, values[index]])), { encoding: textEncoding === 'utf16le' ? 2 : 0, aliases: aliases ? ownedIds.map((id, index) => [id, directIds[index]]) : [], textEncoding, version });
}

async function rebind(fixture) {
  const tree = { schema: 'dunton-browser-app-tree-manifest/v1', root: 'Dunton.app', entries: await appTreeEntries(fixture.app) };
  const treeBytes = Buffer.from(`${canonical(tree)}\n`);
  await writeFile(fixture.appTree, treeBytes);
  const application = JSON.parse(await readFile(fixture.applicationEvidence));
  application.app_tree_manifest = { path: fixture.appTree, bytes: treeBytes.length, sha256: sha256(treeBytes) };
  const executable = await readFile(fixture.executable);
  application.executable = { path: fixture.executable, bytes: executable.length, sha256: sha256(executable) };
  await writeFile(fixture.applicationEvidence, `${canonical(application)}\n`);
}

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'dunton-audit-'));
  const app = join(root, 'Dunton.app');
  const executable = join(app, 'Contents/MacOS/Dunton');
  const resources = join(app, 'Contents/Resources');
  await mkdir(join(app, 'Contents/MacOS'), { recursive: true });
  await mkdir(resources, { recursive: true });
  await writeFile(executable, 'dunton');
  await chmod(executable, 0o755);
  await writeFile(join(app, 'Contents/Info.plist'), '<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string></dict></plist>');
  await writeFile(join(resources, 'chrome_100_percent.pak'), 'Dunton\nBrowse starts without creating an account, model, or agent.\n');
  await writeFile(join(resources, 'legacy.png'), 'fixture-raster');
  const ownedPack = join(app, 'Contents/Frameworks/Dunton Framework.framework/Versions/151/Resources/resources.pak');
  await mkdir(dirname(ownedPack), { recursive: true });
  await writeFile(ownedPack, ownedDataPack());
  const appTree = join(root, 'output-tree.json');
  const applicationEvidence = join(root, 'application.json');
  const toolchainEvidence=join(root,'build-toolchain.json'),toolchainBytes=Buffer.from('{"actool_path":"/Applications/Xcode.app/Contents/Developer/usr/bin/actool","mac_deployment_target":"12.0","macos_sdk_version":"26.6","schema":"dunton-browser-toolchain-evidence/v1","xcodebuild_version":"Xcode 26.6\\nBuild version 17G86"}\n');await writeFile(toolchainEvidence,toolchainBytes,{mode:0o600});await chmod(toolchainEvidence,0o600);
  const f = { root, app, executable, ownedPack, appTree, toolchainEvidence, applicationEvidence, identityEvidence: join(root, 'identity.json'), runRoot: join(root, 'run'), profileRoot: join(root, 'profile') };
  const application = { schema: 'dunton-browser-application-receipt/v1', application_input_bytes: 1, application_input_bytes_sha256: '1'.repeat(64), baseline: contracts[0].baseline, post_overlay_source_tree_sha256: 'a'.repeat(64), product_contract_semantic_sha256: sha256(canonical(contracts[0])), onboarding_contract_semantic_sha256: sha256(canonical(contracts[1])), network_allowlist_contract_semantic_sha256: sha256(canonical(contracts[2])), patch_set_sha256: '5'.repeat(64), asset_set_sha256: '6'.repeat(64), toolchain_evidence:{path:toolchainEvidence,bytes:toolchainBytes.length,sha256:sha256(toolchainBytes)}, executable: {}, app_tree_manifest: {}, assertions: [{ id: 'application', status: 'pass' }] };
  await writeFile(applicationEvidence, `${canonical(application)}\n`);
  await rebind(f);
  return f;
}

function dependencies() {
  let stopped = false;
  return {
    run: async () => ({ stdout: '', stderr: '' }),
    launch: async (_app, profileDirectory) => {
      await mkdir(profileDirectory, { recursive: true, mode: 0o700 });
      return { pid: 41, assertRunning: async () => {}, stop: async () => { stopped = true; }, verify: async () => { if (!stopped) throw new Error('not-stopped'); } };
    },
    get stopped() { return stopped; },
  };
}

test('observes the owned profile with production-default observation, cleans up, then writes the closed unsigned receipt', async () => {
  const f = await fixture();
  const deps = dependencies();
  const receipt = await auditProduct(f, deps);
  assert.equal(receipt.signing.status, 'deferred');
  assert.equal(receipt.profile.directory_name, 'Dunton');
  assert.equal(receipt.application_receipt_bytes_sha256, sha256(await readFile(f.applicationEvidence)));
  assert.deepEqual(Object.keys(receipt).sort(), ['app_tree_manifest', 'application_receipt_bytes_sha256', 'assertions', 'asset_set_sha256', 'baseline', 'cleanup', 'executable', 'network_allowlist_contract_semantic_sha256', 'onboarding_contract_semantic_sha256', 'patch_set_sha256', 'plist', 'policy', 'post_overlay_source_tree_sha256', 'product_contract_semantic_sha256', 'profile', 'schema', 'signing', 'strings','toolchain_evidence'].sort());
  assert.deepEqual(receipt.toolchain_evidence,JSON.parse(await readFile(f.applicationEvidence)).toolchain_evidence);
  assert.equal(deps.stopped, true);
  await assert.rejects(readFile(f.runRoot));
  await assert.rejects(readFile(f.profileRoot));
  await rm(f.root, { recursive: true, force: true });
});

test('rejects missing, tampered, non-owner-only, or non-sibling toolchain evidence',async()=>{for(const [name,mutate] of [
  ['missing',async(f)=>rm(f.toolchainEvidence)],
  ['tampered',async(f)=>writeFile(f.toolchainEvidence,`${await readFile(f.toolchainEvidence,'utf8')} `)],
  ['mode',async(f)=>chmod(f.toolchainEvidence,0o644)],
  ['non-sibling',async(f)=>{const other=join(f.root,'other','build-toolchain.json');await mkdir(join(f.root,'other'));await cp(f.toolchainEvidence,other);const bytes=await readFile(other),application=JSON.parse(await readFile(f.applicationEvidence));application.toolchain_evidence={path:other,bytes:bytes.length,sha256:sha256(bytes)};await writeFile(f.applicationEvidence,`${canonical(application)}\n`);}],
]){const f=await fixture();await mutate(f);await assert.rejects(auditProduct(f,dependencies()),/application-toolchain-evidence|ENOENT/,name);await assert.rejects(readFile(f.identityEvidence));}});

test('rebinds valid fixture trees before each distinct semantic product audit mutation', async () => {
  const cases = [
    ['visible marker', join('Contents/Resources/chrome_100_percent.pak'), 'Helium', /identity-visible-marker/],
    ['remote subresource', join('Contents/Resources/chrome_100_percent.pak'), 'https://services.helium.imput.net', /identity-remote-subresource/],
    ['account gate', join('Contents/Resources/chrome_100_percent.pak'), 'Create account', /identity-account-gate/],
    ['agent permission', join('Contents/Resources/chrome_100_percent.pak'), 'Allow this agent', /identity-agent-permission/],
    ['policy route', null, null, /identity-policy-route-missing/],
  ];
  for (const [, relative, bytes, expected] of cases) {
    const f = await fixture();
    if (relative) await writeFile(join(f.app, relative), bytes);
    else await writeFile(f.ownedPack, ownedDataPack(false));
    await rebind(f);
    await assert.rejects(auditProduct(f, dependencies()), expected);
    await assert.rejects(readFile(f.identityEvidence));
    await rm(f.root, { recursive: true, force: true });
  }
});

test('rejects arbitrary remote URLs only in owned onboarding or policy resources', async () => {
  for (const url of ['https://example.invalid/remote', 'wss://example.invalid/socket', 'ftp://example.invalid/file']) {
    const f = await fixture();
    await writeFile(join(f.app, 'Contents/Resources/dunton_policy.html'), url);
    await rebind(f);
    await assert.rejects(auditProduct(f, dependencies()), /identity-remote-subresource/);
    await rm(f.root, { recursive: true, force: true });
  }
});

test('allows only the exact local Chromium routes used by the Dunton policy bridge', async () => {
  for (const [extra, expected] of [
    ['chrome://dunton-policy/privacy chrome://dunton-policy/terms chrome://support/', 'pass'],
    ['chrome://settings/', 'fail'],
  ]) {
    const f = await fixture();
    await writeFile(f.ownedPack, ownedDataPack(true, { extra }));
    await rebind(f);
    if (expected === 'pass') assert.equal((await auditProduct(f, dependencies())).schema, 'dunton-browser-identity-audit-receipt/v1');
    else await assert.rejects(auditProduct(f, dependencies()), /identity-remote-subresource/);
    await rm(f.root, { recursive: true, force: true });
  }
});

test('treats generated policy-manifest URLs as metadata but still rejects Helium services', async () => {
  for (const [url, expected] of [['http://www.apple.com/DTDs/PropertyList-1.0.dtd', 'pass'], ['https://example.invalid/policy-help', 'pass'], ['https://services.helium.imput.net', 'fail']]) {
    const f = await fixture();
    const manifest = join(f.app, 'Contents/Resources/com.dunton.browser.manifest/Contents/Resources/com.dunton.browser.manifest');
    await mkdir(join(manifest, '..'), { recursive: true });
    await writeFile(manifest, url);
    await rebind(f);
    if (expected === 'pass') assert.equal((await auditProduct(f, dependencies())).schema, 'dunton-browser-identity-audit-receipt/v1');
    else await assert.rejects(auditProduct(f, dependencies()), /identity-remote-subresource/);
    await rm(f.root, { recursive: true, force: true });
  }
});

test('fails closed when the owned Chromium resource pack is missing or malformed', async () => {
  for (const [mutation, expected] of [
    [async (f) => rm(f.ownedPack), /identity-owned-resource-pack-missing/],
    [async (f) => writeFile(f.ownedPack, Buffer.from([5, 0, 0, 0])), /identity-owned-resource-pack-invalid/],
    [async (f) => { const bytes = ownedDataPack(); bytes.writeUInt16LE(7, 12 + 8 * 6); await writeFile(f.ownedPack, bytes); }, /identity-owned-resource-pack-invalid/],
    [async (f) => { const bytes = ownedDataPack(true, { aliases: true }); bytes.writeUInt16LE(8, 12 + 9 * 6 + 2); await writeFile(f.ownedPack, bytes); }, /identity-owned-resource-pack-invalid/],
    [async (f) => { const bytes = ownedDataPack(true, { aliases: true }); bytes.writeUInt16LE(40390, 12 + 9 * 6 + 4); await writeFile(f.ownedPack, bytes); }, /identity-owned-resource-pack-invalid/],
  ]) {
    const f = await fixture();
    await mutation(f);
    await rebind(f);
    await assert.rejects(auditProduct(f, dependencies()), expected);
    await assert.rejects(readFile(f.identityEvidence));
    await rm(f.root, { recursive: true, force: true });
  }
});

test('accepts only the current 0.16.2 owned DataPack resource IDs', async () => {
  const stale = await fixture();
  await writeFile(stale.ownedPack, ownedDataPack(true, { ownedIds: [41250, 41251, 41252, 41253, 41254, 41255, 41256, 41257] }));
  await rebind(stale);
  await assert.rejects(auditProduct(stale, dependencies()), /identity-owned-resource-missing/);

  const current = await fixture();
  await writeFile(current.ownedPack, ownedDataPack(true, { ownedIds: [40390, 40391, 40392, 40393, 40394, 40395, 40396, 40397] }));
  await rebind(current);
  assert.deepEqual((await auditProduct(current, dependencies())).policy, {
    privacy: 'dunton://policy/privacy',
    terms: 'dunton://policy/terms',
    support: 'dunton://support',
    local_only: true,
  });
});

test('audits the packaged local stylesheet after preserving the original policy IDs', async () => {
  const f = await fixture();
  await writeFile(f.ownedPack, ownedDataPack(true, { stylesheet: Buffer.concat([localWebUiPayloads[0], Buffer.from('https://example.invalid/style')]) }));
  await rebind(f);
  await assert.rejects(auditProduct(f, dependencies()), /identity-remote-subresource/);
});

test('rejects a packaged WebUI font whose bytes differ from its pinned source hash', async () => {
  const f = await fixture();
  const modified = Buffer.from(localWebUiPayloads[1]);
  modified[12] ^= 1;
  await writeFile(f.ownedPack, ownedDataPack(true, { fonts: [modified, localWebUiPayloads[2]] }));
  await rebind(f);
  await assert.rejects(auditProduct(f, dependencies()), /identity-owned-font-hash-mismatch/);
});

test('resolves owned DataPack aliases and scans UTF-16 resources', async () => {
  for (const [bytes, expected] of [
    [ownedDataPack(true, { aliases: true }), 'pass'],
    [ownedDataPack(true, { version: 4 }), 'pass'],
    [ownedDataPack(true, { textEncoding: 'utf16le' }), 'pass'],
    [ownedDataPack(true, { textEncoding: 'utf16le', extra: 'wss://example.invalid/socket' }), 'fail'],
  ]) {
    const f = await fixture();
    await writeFile(f.ownedPack, bytes);
    await rebind(f);
    if (expected === 'pass') assert.equal((await auditProduct(f, dependencies())).assertions[0].status, 'pass');
    else await assert.rejects(auditProduct(f, dependencies()), /identity-remote-subresource/);
    await rm(f.root, { recursive: true, force: true });
  }
});

test('ignores the inspected bundle path while checking codesign identity', async () => {
  const f = await fixture();
  const deps = dependencies();
  deps.run = async (_file, args) => ({ stdout: '', stderr: args.includes('--requirements') ? 'Executable=/tmp/dunton-helium-foundation/Dunton.app\ndesignated => cdhash H"0123"' : 'Executable=/tmp/dunton-helium-foundation/Dunton.app\nIdentifier=com.dunton.browser\nTeamIdentifier=not set' });
  assert.equal((await auditProduct(f, deps)).assertions[0].status, 'pass');
  await rm(f.root, { recursive: true, force: true });
});

test('removes both temporary roots when owned-process teardown fails', async () => {
  const f = await fixture();
  const deps = dependencies();
  deps.launch = async (_app, profileDirectory) => {
    await mkdir(profileDirectory, { recursive: true, mode: 0o700 });
    return { pid: 41, assertRunning: async () => {}, stop: async () => { throw new Error('owned-stop-failed'); }, verify: async () => {} };
  };
  await assert.rejects(auditProduct(f, deps), /owned-stop-failed/);
  await assert.rejects(readFile(f.runRoot));
  await assert.rejects(readFile(f.profileRoot));
  await assert.rejects(readFile(f.identityEvidence));
  await rm(f.root, { recursive: true, force: true });
});

test('rejects a browser that exits after creating its profile', async () => {
  const f = await fixture();
  const deps = dependencies();
  deps.launch = async (_app, profileDirectory) => {
    await mkdir(profileDirectory, { recursive: true, mode: 0o700 });
    return { pid: 41, assertRunning: async () => { throw new Error('identity-browser-exited'); }, stop: async () => {}, verify: async () => {} };
  };
  await assert.rejects(auditProduct(f, deps), /identity-browser-exited/);
  await assert.rejects(readFile(f.identityEvidence));
  await rm(f.root, { recursive: true, force: true });
});

test('fails closed for plist, signing, byte receipt, app-tree tamper, roots, and exclusive evidence', async () => {
  const cases = [
    ['bundle', async (f) => { await writeFile(join(f.app, 'Contents/Info.plist'), '<plist><dict><key>CFBundleIdentifier</key><string>net.imput.helium</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string></dict></plist>'); await rebind(f); }, /identity-plist-mismatch/],
    ['visible display name', async (f) => { await writeFile(join(f.app, 'Contents/Info.plist'), '<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string><key>CFBundleDisplayName</key><string>Helium</string></dict></plist>'); await rebind(f); }, /identity-visible-marker/],
    ['visible executable string', async (f) => { await writeFile(f.executable, 'Dunton Helium'); await rebind(f); }, /identity-visible-marker/],
    ['signing', async (f) => { f.run = async () => ({ stdout: 'TeamIdentifier=S4Q33XPHB4', stderr: '' }); }, /identity-signing-identifier/],
    ['signing requirement', async (f) => { f.run = async (_file, args) => ({ stdout: args.includes('--requirements') ? 'designated => identifier "net.imput.helium"' : '', stderr: '' }); }, /identity-signing-identifier/],
    ['codesign inspection failure', async (f) => { f.run = async () => { throw new Error('codesign unavailable'); }; }, /codesign unavailable/],
    ['helper identity', async (f) => { const helper = join(f.app, 'Contents/Frameworks/Dunton Helper.app/Contents'); await mkdir(helper, { recursive: true }); await writeFile(join(helper, 'Info.plist'), '<plist><dict><key>CFBundleIdentifier</key><string>net.imput.helium.helper</string></dict></plist>'); await rebind(f); }, /identity-helper-identifier/],
    ['profile identity', async (f) => { f.observeProfile = async () => 'Helium'; }, /identity-profile-directory-mismatch/],
    ['asset receipt digest', async (f) => { const receipt = JSON.parse(await readFile(f.applicationEvidence)); receipt.asset_set_sha256 = 'not-a-digest'; await writeFile(f.applicationEvidence, `${canonical(receipt)}\n`); }, /application-asset_set_sha256-digest-invalid/],
    ['application receipt bytes', async (f) => writeFile(f.applicationEvidence, '{}\n'), /application-receipt-schema-invalid/],
    ['compiled asset is bound by the application asset set and complete app tree', async (f) => writeFile(join(f.app, 'Contents/Resources/legacy.png'), 'old-raster'), /application-app-tree-mismatch/],
    ['root', async (f) => mkdir(f.runRoot), /audit-run-root-exists/],
    ['exclusive', async (f) => writeFile(f.identityEvidence, 'prior'), /identity-evidence-exists/],
  ];
  for (const [, mutate, expected] of cases) {
    const f = await fixture();
    await mutate(f);
    const deps = dependencies();
    if (f.run) deps.run = f.run;
    if (f.observeProfile) deps.observeProfile = f.observeProfile;
    await assert.rejects(auditProduct(f, deps), expected);
    await rm(f.root, { recursive: true, force: true });
  }
});
