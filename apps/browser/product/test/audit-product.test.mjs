import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { auditProduct } from '../audit-product.mjs';
import { appTreeEntries } from '../build-product.mjs';

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const canonical = (value) => Array.isArray(value) ? `[${value.map(canonical).join(',')}]` : value && typeof value === 'object' ? `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}` : JSON.stringify(value);
const contracts = await Promise.all(['product.json', 'onboarding.json', 'network-allowlist.json'].map(async (name) => JSON.parse(await readFile(join(import.meta.dirname, '..', 'contract', name), 'utf8'))));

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
  await writeFile(join(resources, 'chrome_100_percent.pak'), 'Dunton\nBrowse starts without creating an account, model, or agent.\ndunton://policy/privacy\ndunton://policy/terms\ndunton://support\n');
  await writeFile(join(resources, 'legacy.png'), 'fixture-raster');
  const appTree = join(root, 'output-tree.json');
  const applicationEvidence = join(root, 'application.json');
  const f = { root, app, executable, appTree, applicationEvidence, identityEvidence: join(root, 'identity.json'), runRoot: join(root, 'run'), profileRoot: join(root, 'profile') };
  const application = { schema: 'dunton-browser-application-receipt/v1', application_input_bytes: 1, application_input_bytes_sha256: '1'.repeat(64), baseline: contracts[0].baseline, post_overlay_source_tree_sha256: 'a'.repeat(64), product_contract_semantic_sha256: sha256(canonical(contracts[0])), onboarding_contract_semantic_sha256: sha256(canonical(contracts[1])), network_allowlist_contract_semantic_sha256: sha256(canonical(contracts[2])), patch_set_sha256: '5'.repeat(64), asset_set_sha256: '6'.repeat(64), executable: {}, app_tree_manifest: {}, assertions: [{ id: 'application', status: 'pass' }] };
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
      return { pid: 41, stop: async () => { stopped = true; }, verify: async () => { if (!stopped) throw new Error('not-stopped'); } };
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
  assert.deepEqual(Object.keys(receipt).sort(), ['app_tree_manifest', 'application_receipt_bytes_sha256', 'assertions', 'asset_set_sha256', 'baseline', 'cleanup', 'executable', 'network_allowlist_contract_semantic_sha256', 'onboarding_contract_semantic_sha256', 'patch_set_sha256', 'plist', 'policy', 'post_overlay_source_tree_sha256', 'product_contract_semantic_sha256', 'profile', 'schema', 'signing', 'strings']);
  assert.equal(deps.stopped, true);
  await assert.rejects(readFile(f.runRoot));
  await assert.rejects(readFile(f.profileRoot));
  await rm(f.root, { recursive: true, force: true });
});

test('rebinds valid fixture trees before each distinct semantic product audit mutation', async () => {
  const cases = [
    ['visible marker', join('Contents/Resources/chrome_100_percent.pak'), 'Helium', /identity-visible-marker/],
    ['remote subresource', join('Contents/Resources/chrome_100_percent.pak'), 'https://services.helium.imput.net', /identity-remote-subresource/],
    ['account gate', join('Contents/Resources/chrome_100_percent.pak'), 'Create account', /identity-account-gate/],
    ['agent permission', join('Contents/Resources/chrome_100_percent.pak'), 'Allow this agent', /identity-agent-permission/],
    ['policy route', join('Contents/Resources/chrome_100_percent.pak'), 'Dunton', /identity-policy-route-missing/],
  ];
  for (const [, relative, bytes, expected] of cases) {
    const f = await fixture();
    await writeFile(join(f.app, relative), bytes);
    await rebind(f);
    await assert.rejects(auditProduct(f, dependencies()), expected);
    await assert.rejects(readFile(f.identityEvidence));
    await rm(f.root, { recursive: true, force: true });
  }
});

test('rejects arbitrary remote URLs only in owned onboarding or policy resources', async () => {
  const f = await fixture();
  await writeFile(join(f.app, 'Contents/Resources/dunton_policy.html'), 'https://example.invalid/remote');
  await rebind(f);
  await assert.rejects(auditProduct(f, dependencies()), /identity-remote-subresource/);
  await rm(f.root, { recursive: true, force: true });
});

test('removes both temporary roots when owned-process teardown fails', async () => {
  const f = await fixture();
  const deps = dependencies();
  deps.launch = async (_app, profileDirectory) => {
    await mkdir(profileDirectory, { recursive: true, mode: 0o700 });
    return { pid: 41, stop: async () => { throw new Error('owned-stop-failed'); }, verify: async () => {} };
  };
  await assert.rejects(auditProduct(f, deps), /owned-stop-failed/);
  await assert.rejects(readFile(f.runRoot));
  await assert.rejects(readFile(f.profileRoot));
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
