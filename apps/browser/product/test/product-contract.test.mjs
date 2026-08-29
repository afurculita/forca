import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmod, mkdtemp, mkdir, readFile, rm, rmdir, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';

import { validateEvidence, validateProductContracts } from '../validate-evidence.mjs';
import { analyzeNetLog } from '../netlog-analyzer.mjs';

const productDirectory = resolve(import.meta.dirname, '..');
const hash = (value) => createHash('sha256').update(value).digest('hex');
const execFileAsync = promisify(execFile);
const assertNoRemoteUrl = (source, name) => assert.doesNotMatch(source, /(?<!:)(?:https?:)?\/\/[^\s"'<>]+/i, name);
const canonicalJson = (value) => {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
};

const reviewAssertions = {
  'first-paint': 'pass',
  'local-policy-pages': 'pass',
  'dismissal-relaunch': 'pass',
  'keyboard-focus': 'pass',
  'browse-without-account': 'pass',
};
const witnessNames = Object.keys(reviewAssertions);
const networkAllowlist = {
  schema: 'dunton-browser-network-allowlist/v1',
  serviceAllowlist: [],
  allowedCleanInstallClasses: ['loopback-test-fixture', 'user-navigation', 'certificate-or-revocation'],
  observedDestinations: { unique: true },
  rules: {
    loopbackTestFixture: { classification: 'loopback-test-fixture', hosts: ['127.0.0.1', '::1', 'localhost'], mechanical: true },
    userNavigation: { classification: 'user-navigation', exactIanaTarget: 'https://example.com/' },
    certificateOrRevocation: { classification: 'certificate-or-revocation', requireObservedHostnameOrIp: true, purposes: ['certificate', 'revocation'], requireRawEventReference: true, requireRawEventSha256: true, wildcardAllowed: false },
  },
};

const product = {
  schema: 'dunton-browser-product/v1',
  baseline: {
    coreCommit: '971d367d47ef82b3b6e3a4454aaf67e82c3e5f03',
    packagingCommit: '88cfff0878eaf8891dd1c64f3c0db48778f7a25e',
  },
  identity: {
    productName: 'Dunton',
    bundleName: 'Dunton Browser',
    executableName: 'Dunton',
    bundleIdentifier: 'com.dunton.browser',
    profileDirectoryName: 'Dunton',
    internalScheme: 'dunton',
  },
  policy: {
    privacy: 'dunton://policy/privacy',
    terms: 'dunton://policy/terms',
    support: 'dunton://support',
  },
  services: {
    heliumServicesEnabled: false,
    heliumServiceOrigin: null,
    automaticUpdatesEnabled: false,
    remoteOnboardingEnabled: false,
    remoteNonFreeAssetsEnabled: false,
  },
  forbiddenVisibleMarkers: ['Helium', 'helium.computer', 'services.helium.imput.net', 'imput.net'],
  allowedCleanInstallClasses: ['loopback-test-fixture', 'user-navigation', 'certificate-or-revocation'],
};

test('ships the exact Dunton product, onboarding, and network contracts', async () => {
  const actualProduct = JSON.parse(await readFile(join(productDirectory, 'contract/product.json'), 'utf8'));
  assert.deepEqual(actualProduct, product);
  assert.deepEqual(JSON.parse(await readFile(join(productDirectory, 'contract/onboarding.json'), 'utf8')), {
    schema: 'dunton-browser-onboarding/v1',
    firstPaint: { surface: 'Browse', space: 'General · Default' },
    copy: { heading: 'Welcome to Dunton', body: 'Browse starts without creating a Project, account, model, or agent.', startBrowsing: 'Start browsing', dismiss: 'Not now' },
    states: {
      offered: { actions: ['start-browsing', 'dismiss'], focusOrder: ['start-browsing', 'dismiss'] },
      dismissed: { actions: ['start-browsing'], focusOrder: ['start-browsing'], durable: true },
      complete: { actions: ['start-browsing'], focusOrder: ['start-browsing'] },
    },
    prohibited: ['project', 'account', 'model', 'agent', 'import', 'telemetry', 'network-consent'],
    policyPages: {
      privacy: { uri: 'dunton://policy/privacy', localOnly: true, links: ['dunton://policy/terms', 'dunton://support'] },
      terms: { uri: 'dunton://policy/terms', localOnly: true, links: ['dunton://policy/privacy', 'dunton://support'] },
      support: { uri: 'dunton://support', localOnly: true, links: ['dunton://policy/privacy', 'dunton://policy/terms'] },
    },
  });
  assert.deepEqual(JSON.parse(await readFile(join(productDirectory, 'contract/network-allowlist.json'), 'utf8')), networkAllowlist);
  assert.deepEqual(await validateProductContracts(productDirectory), []);
});

test('rejects remote and protocol-relative surface subresources', () => {
  for (const [name, source] of [
    ['remote script', '<script src="https://example.test/onboarding.js"></script>'],
    ['protocol-relative image', '<img src="//example.test/mark.svg">'],
    ['remote frame', '<iframe src="https://example.test/help"></iframe>'],
    ['protocol-relative stylesheet', '<link href="//example.test/policy.css">'],
    ['remote media source', '<source src="https://example.test/media">'],
  ]) {
    assert.throws(() => assertNoRemoteUrl(source, name), assert.AssertionError);
  }
  assert.doesNotThrow(() => assertNoRemoteUrl('<a href="dunton://policy/privacy">Privacy</a>', 'local policy URL'));
});

test('ships a local, behavior-only onboarding surface and local policy pages', async () => {
  const onboardingPath = join(productDirectory, 'onboarding', 'index.html');
  const onboarding = await readFile(onboardingPath, 'utf8');
  const controller = await readFile(join(productDirectory, 'onboarding', 'onboarding.js'), 'utf8');
  const resources = await readFile(join(productDirectory, 'onboarding', 'resources.grd'), 'utf8');
  const overlay = await readFile(join(productDirectory, 'patches', 'dunton', 'onboarding.patch'), 'utf8');
  const policies = {
    privacy: await readFile(join(productDirectory, 'policy', 'privacy.html'), 'utf8'),
    terms: await readFile(join(productDirectory, 'policy', 'terms.html'), 'utf8'),
    support: await readFile(join(productDirectory, 'policy', 'support.html'), 'utf8'),
  };

  assert.equal((onboarding.match(/<main\b/gi) ?? []).length, 1);
  assert.equal((onboarding.match(/<h1\b/gi) ?? []).length, 1);
  assert.match(onboarding, /aria-label="General · Default"/);
  const controls = [...onboarding.matchAll(/<(?:button|a)\b[^>]*>([\s\S]*?)<\/(?:button|a)>/gi)].map((match) => match[1].replace(/<[^>]+>/g, '').trim());
  assert.equal(controls[0], 'Start browsing');
  assert.ok(controls.includes('Not now'));
  assert.ok(!controls.includes('Done'));
  assert.ok(controls.includes('Learn how privacy works'));
  assert.match(onboarding, /Browse starts without creating a Project, account, model, or agent\./);
  assert.doesNotMatch(onboarding, /<dialog\b|role="dialog"|<form\b|<(?:input|textarea|select)\b|type="(?:password|email)"/i);
  assert.doesNotMatch(controls.join(' '), /\b(?:account|model|agent|import|telemetry|permission)\b/i);
  assert.match(resources, /^<grit latest_public_release="0" current_release="1">$/m);
  assert.doesNotMatch(resources, /output_all_resource_defines/);
  assert.doesNotMatch(controller, /policyTargets|dunton:\/\/policy|dunton:\/\/support|preventDefault|location\.assign/);
  assert.doesNotMatch(overlay, /\+.*AddResourcePath\("onboarding\.js"/);
  assert.match(overlay, /^\+inline constexpr char kDuntonPolicyHost\[\] = "dunton-policy";$/m);
  assert.doesNotMatch(overlay, /^\+inline constexpr char kDuntonPolicyHost\[\] = "policy";$/m);
  assert.match(resources, /<output filename="grit\/helium_onboarding_generated\.h" type="rc_header">\s*<emit emit_type="prepend"><\/emit>\s*<\/output>/);
  assert.deepEqual([...resources.matchAll(/<output filename="([^"]+)" type="([^"]+)"(?: \/>|>)/g)].map((match) => match.slice(1)), [
    ['grit/helium_onboarding_generated.h', 'rc_header'],
    ['grit/helium_onboarding_generated_map.cc', 'resource_file_map_source'],
    ['grit/helium_onboarding_generated_map.h', 'resource_map_header'],
    ['resources/helium_onboarding_generated.pak', 'data_package'],
  ]);

  assert.deepEqual(controller.match(/(?:localStorage|sessionStorage)\.(?:setItem|removeItem|clear|getItem)\(/g) ?? [], ['localStorage.setItem(', 'localStorage.setItem(']);
  assert.deepEqual([...controller.matchAll(/localStorage\.setItem\('([^']+)', '([^']+)'\)/g)].map((match) => match.slice(1)), [
    ['dunton.onboarding.state', 'complete'],
    ['dunton.onboarding.state', 'dismissed'],
  ]);
  assert.equal((controller.match(/new CustomEvent\('dunton-onboarding-close'/g) ?? []).length, 1);
  assert.match(controller, /setItem\('dunton\.onboarding\.state', 'dismissed'\);\s+closeOnboarding\(\)/);
  assert.match(controller, /setItem\('dunton\.onboarding\.state', 'complete'\);\s+closeOnboarding\(\)/);
  assert.match(controller, /detail: \{ focus: 'browser-host' \}/);

  const expectedLinks = {
    privacy: ['dunton://policy/terms', 'dunton://support'],
    terms: ['dunton://policy/privacy', 'dunton://support'],
    support: ['dunton://policy/privacy', 'dunton://policy/terms'],
  };
  for (const [name, page] of Object.entries(policies)) {
    assert.equal((page.match(/<script\b/gi) ?? []).length, 0, name);
    assert.match(page, /Browse does not start an account, model, or agent, and does not send telemetry or request network consent\./, name);
    const links = [...page.matchAll(/\bhref="([^"]+)"/gi)].map((match) => match[1]);
    assert.deepEqual(links, expectedLinks[name], name);
    assert.ok(links.every((href) => ['dunton://policy/privacy', 'dunton://policy/terms', 'dunton://support'].includes(href)), name);
  }
  for (const [name, source] of Object.entries({ onboarding, controller, ...policies })) {
    assertNoRemoteUrl(source, name);
  }
});

test('routes only canonical renderer main-frame policy navigations through native Chromium ownership', async () => {
  const source = await readFile(join(productDirectory, 'onboarding', 'native', 'dunton_policy_navigation.cc'), 'utf8');
  const header = await readFile(join(productDirectory, 'onboarding', 'native', 'dunton_policy_navigation.h'), 'utf8');
  const unitTest = await readFile(join(productDirectory, 'onboarding', 'native', 'dunton_policy_navigation_unittest.cc'), 'utf8');
  const captureSource = await readFile(join(productDirectory, 'capture-clean-install.mjs'), 'utf8');
  const build = await readFile(join(productDirectory, 'onboarding', 'BUILD.gn'), 'utf8');
  const overlay = await readFile(join(productDirectory, 'patches', 'dunton', 'onboarding.patch'), 'utf8');
  const navigatorPatchStart = overlay.indexOf('--- a/chrome/browser/ui/navigator/browser_navigator.cc');
  const navigatorPatchEnd = overlay.indexOf('\n--- a/', navigatorPatchStart + 1);
  assert.notEqual(navigatorPatchStart, -1);
  const navigatorPatch = overlay.slice(navigatorPatchStart, navigatorPatchEnd);
  const routeTableStart = source.indexOf('kPolicyRoutes = {{');
  const routeTableEnd = source.indexOf('}};', routeTableStart);
  assert.notEqual(routeTableStart, -1);
  assert.notEqual(routeTableEnd, -1);
  const routeTable = source.slice(routeTableStart, routeTableEnd);
  const routes = [...routeTable.matchAll(/\{"([^"]+)", "([^"]+)"\}/g)].map((match) => match.slice(1));
  assert.equal(routes.length, 3);
  assert.deepEqual(routes.map(([publicUrl]) => publicUrl), Object.values(product.policy));
  assert.equal(new Set(routes.map(([publicUrl]) => publicUrl)).size, 3);
  assert.equal(new Set(routes.map(([, internalUrl]) => internalUrl)).size, 3);
  const policyHost = /^\+inline constexpr char kDuntonPolicyHost\[\] = "([^"]+)";$/m.exec(overlay)?.[1];
  const supportHost = /^\+inline constexpr char kDuntonSupportHost\[\] = "([^"]+)";$/m.exec(overlay)?.[1];
  for (const [publicUrl, internalUrl] of routes) {
    const publicRoute = new URL(publicUrl);
    const internalRoute = new URL(internalUrl);
    assert.equal(internalRoute.protocol, 'chrome:');
    assert.equal(internalRoute.hostname, publicRoute.hostname === 'support' ? supportHost : policyHost);
    assert.equal(internalRoute.pathname, publicRoute.pathname || '/');
    assert.equal(routes.filter(([candidate]) => candidate === publicUrl).length, 1);
    assert.equal(routes.filter(([, candidate]) => candidate === internalUrl).length, 1);
  }
  const invalidRoute = (rawUrl, kind) => {
    const url = new URL(rawUrl);
    if (kind === 'unknown-path') url.pathname = `${url.pathname.replace(/\/$/, '')}/unknown`;
    if (kind === 'query') url.search = '?unexpected=1';
    if (kind === 'fragment') url.hash = '#unexpected';
    return url.href;
  };
  const invalidInputs = routes.flatMap(([publicUrl, internalUrl]) =>
    ['unknown-path', 'query', 'fragment'].flatMap((kind) => [
      ['forward', kind, invalidRoute(publicUrl, kind)],
      ['reverse', kind, invalidRoute(internalUrl, kind)],
    ]),
  );
  assert.equal(invalidInputs.length, routes.length * 6);
  for (const [direction, kind, candidate] of invalidInputs) {
    const routeIndex = direction === 'forward' ? 0 : 1;
    assert.equal(routes.some((route) => route[routeIndex] === candidate), false, `${direction} ${kind}: ${candidate}`);
  }
  assert.notEqual(new URL(product.policy.privacy).hostname, policyHost);
  assert.notEqual(new URL(product.policy.terms).hostname, policyHost);
  const functionBlock = (start, end) => {
    const startIndex = source.indexOf(start);
    const endIndex = source.indexOf(end, startIndex);
    assert.notEqual(startIndex, -1);
    assert.notEqual(endIndex, -1);
    return source.slice(startIndex, endIndex);
  };
  const rewriteBlock = functionBlock('bool RewriteDuntonPolicyURL', 'bool ReverseDuntonPolicyURL');
  const reverseBlock = functionBlock('bool ReverseDuntonPolicyURL', 'void AddDuntonPolicyNavigationThrottle');
  const throttleBlock = functionBlock('void AddDuntonPolicyNavigationThrottle', '}  // namespace dunton');
  const willStartBlock = functionBlock('ThrottleCheckResult WillStartRequest', 'const char* GetNameForLogging');
  const reissueGateBlock = functionBlock('bool ShouldReissueDuntonPolicyNavigation', 'bool RewriteDuntonPolicyURL');
  assert.deepEqual(
    {
      forward: /if \(\*url == GURL\(route\.public_url\)\) \{\s*\*url = GURL\(route\.internal_url\);\s*return true;/.test(rewriteBlock),
      reverse: /if \(\*url == GURL\(route\.internal_url\)\) \{\s*\*url = GURL\(route\.public_url\);\s*return true;/.test(reverseBlock),
    },
    { forward: true, reverse: true },
  );
  assert.match(rewriteBlock, /}\s*return false;\s*}$/m);
  assert.match(reverseBlock, /}\s*return false;\s*}$/m);
  assert.match(header, /bool IsDuntonReservedHostURL\(const GURL& url\);/);
  const reservedHostBlock = functionBlock('bool IsDuntonReservedHostURL', 'bool IsDuntonPublicPolicyURL');
  assert.match(reservedHostBlock, /url\.SchemeIs\("dunton"\)/);
  assert.match(reservedHostBlock, /url\.host\(\) == "policy"/);
  assert.match(reservedHostBlock, /url\.host\(\) == "support"/);
  assert.match(throttleBlock, /!IsDuntonReservedHostURL\(handle\.GetURL\(\)\)/);
  assert.doesNotMatch(throttleBlock, /IsRendererInitiated|IsInPrimaryMainFrame|IsDuntonPublicPolicyURL/);
  const edgeTableStart = source.indexOf('kPolicyNavigationEdges = {{');
  const edgeTableEnd = source.indexOf('}};', edgeTableStart);
  assert.notEqual(edgeTableStart, -1);
  assert.notEqual(edgeTableEnd, -1);
  const browserEdges = [...source.slice(edgeTableStart, edgeTableEnd).matchAll(/\{"([^"]+)", "([^"]+)"\}/g)].map((match) => match.slice(1));
  assert.deepEqual(browserEdges, [
    ['chrome://setup', 'policy'],
    ['chrome://dunton-policy', 'policy'],
    ['chrome://dunton-policy', 'support'],
    ['chrome://support', 'policy'],
  ]);
  assert.match(reissueGateBlock, /is_renderer_initiated &&\s*is_in_primary_main_frame &&\s*has_user_gesture &&\s*initiator_origin &&\s*!initiator_origin->opaque\(\)/);
  assert.match(reissueGateBlock, /\*initiator_origin == url::Origin::Create\(GURL\(edge\.source_origin\)\)/);
  assert.match(reissueGateBlock, /url\.host\(\) == edge\.destination_host/);
  assert.match(willStartBlock, /ShouldReissueDuntonPolicyNavigation\(\s*handle\.GetURL\(\), handle\.IsRendererInitiated\(\),\s*handle\.IsInPrimaryMainFrame\(\), handle\.HasUserGesture\(\),/);
  assert.match(willStartBlock, /handle\.GetInitiatorOrigin\(\)/);
  assert.match(willStartBlock, /if \(ShouldReissueDuntonPolicyNavigation\([\s\S]*web_contents->OpenURL\([\s\S]*}\s*return content::NavigationThrottle::CANCEL_AND_IGNORE;/);
  assert.match(unitTest, /UnownedOriginAndGestureRejected/);
  assert.match(unitTest, /OwnedOriginsRequireGesture/);
  assert.match(unitTest, /MissingAndOpaqueInitiatorsRejected/);
  assert.match(unitTest, /AllowedNavigationEdgesAccepted/);
  assert.match(unitTest, /ForbiddenNavigationEdgesRejected/);
  assert.match(unitTest, /ReservedHostsIncludeEveryMalformedRemainder/);
  assert.match(build, /source_set\("unit_tests"\)[\s\S]*dunton_policy_navigation_unittest\.cc[\s\S]*:policy_navigation[\s\S]*\/\/testing\/gtest/);
  assert.match(overlay, /\/\/components\/helium_onboarding:unit_tests/);
  const policyCaptureBlock = captureSource.slice(captureSource.indexOf('export async function capturePolicyPages'), captureSource.indexOf('function waitExit'));
  assert.match(policyCaptureBlock, /Input\.dispatchMouseEvent/);
  assert.doesNotMatch(policyCaptureBlock, /\.click\(\)/);
  assert.match(captureSource, /blocked_policy_navigation/);
  assert.match(captureSource, /https:\/\/example\.com\/[\s\S]*dunton:\/\/policy\/privacy/);
  assert.match(captureSource, /export async function captureSetupRequestIsolation/);
  assert.match(captureSource, /Runtime\.evaluate[\s\S]*awaitPromise: true/);
  assert.match(captureSource, /fetch\(target,/);
  assert.match(captureSource, /new XMLHttpRequest\(\)/);
  assert.match(captureSource, /new Audio\(\)/);
  assert.match(captureSource, /media\.load\(\)/);
  assert.match(captureSource, /securitypolicyviolation/);
  assert.match(captureSource, /blockedURI/);
  assert.match(captureSource, /effectiveDirective/);
  assert.match(captureSource, /violatedDirective/);
  assert.match(captureSource, /setTimeout/);
  assert.match(captureSource, /capture-setup-request-isolation-failed/);
  assert.match(captureSource, /local-policy-pages\.json[\s\S]*setup_request_isolation/);
  assert.match(willStartBlock, /OpenURLParams::FromNavigationHandle\(&handle\)/);
  assert.match(source, /params\.is_renderer_initiated = false/);
  assert.match(source, /SequencedTaskRunner::GetCurrentDefault\(\)->PostTask/);
  assert.match(source, /web_contents->OpenURL\(\s*params, \/\*navigation_handle_callback=\*\/\{\}\)/);
  assert.match(source, /return content::NavigationThrottle::CANCEL_AND_IGNORE/);
  assert.match(header, /RewriteDuntonPolicyURL/);
  assert.match(header, /ReverseDuntonPolicyURL/);
  assert.match(overlay, /DuntonPolicyPage::DuntonPolicyPage\(content::WebUI\* web_ui,[\s+]*const GURL& url\)/);
  assert.match(overlay, /CSPDirectiveName::ConnectSrc,\s*"connect-src 'none';"/);
  assert.match(overlay, /CSPDirectiveName::DefaultSrc,\s*"default-src 'none';"/);
  assert.doesNotMatch(overlay, /CSPDirectiveName::MediaSrc/);
  assert.match(overlay, /SetupWebUIDataSource\([\s\S]*ApplyDuntonStaticContentSecurityPolicy\(source\)/);
  assert.match(overlay, /CSPDirectiveName::FrameSrc,\s*"frame-src 'none';"/);
  assert.match(overlay, /CSPDirectiveName::ObjectSrc,\s*"object-src 'none';"/);
  assert.equal((overlay.match(/ApplyDuntonStaticContentSecurityPolicy\(source\);/g) ?? []).length, 2);
  assert.match(overlay, /const std::string host\(url\.host\(\)\)/);
  assert.doesNotMatch(overlay, /GetVisibleURL\(\)\.host\(\)/);
  assert.match(build, /source_set\("policy_navigation"\)/);
  assert.match(build, /"native\/dunton_policy_navigation\.cc"/);
  assert.match(overlay, /AddHandlerPair\(&dunton::RewriteDuntonPolicyURL,[\s+]*&dunton::ReverseDuntonPolicyURL\)/);
  assert.match(overlay, /dunton::AddDuntonPolicyNavigationThrottle\(registry\)/);
  assert.doesNotMatch(overlay, /params->url\.host\(\) == "policy"/);
  assert.match(navigatorPatch, /IsDuntonReservedHostURL\(params->url\)/);
  assert.match(navigatorPatch, /!dunton::IsDuntonPublicPolicyURL\(params->url\)[\s\S]*return nullptr;/);
  assert.match(navigatorPatch, /else if \(params->url\.scheme\(\) == content::kHeliumUIScheme\)[\s\S]*ReplaceComponents/);
  const rendererPatchStart = overlay.indexOf('--- a/content/renderer/render_thread_impl.cc');
  const rendererPatchEnd = overlay.indexOf('\n--- a/', rendererPatchStart + 1);
  assert.notEqual(rendererPatchStart, -1);
  const rendererPatch = overlay.slice(rendererPatchStart, rendererPatchEnd === -1 ? undefined : rendererPatchEnd);
  const originAccessEdges = [...rendererPatch.matchAll(/^\+  add_dunton_policy_origin_access\("([^"]+)", "([^"]+)"\);$/gm)].map((match) => match.slice(1));
  assert.deepEqual(originAccessEdges, [
    ['chrome://setup', 'policy'],
    ['chrome://dunton-policy', 'policy'],
    ['chrome://dunton-policy', 'support'],
    ['chrome://support', 'policy'],
  ]);
  assert.equal((rendererPatch.match(/AddOriginAccessAllowListEntry\(/g) ?? []).length, 1);
  assert.match(rendererPatch, /^   WebSecurityPolicy::RegisterURLSchemeAsDisplayIsolated\(helium_scheme\);$/m);
  assert.doesNotMatch(rendererPatch, /^-.*RegisterURLSchemeAsDisplayIsolated\(helium_scheme\)/m);
  assert.match(rendererPatch, /WebString::FromAscii\(content::kHeliumUIScheme\)/);
  assert.match(rendererPatch, /WebString::FromAscii\(destination_host\), 0,/);
  assert.match(rendererPatch, /CorsDomainMatchMode::kDisallowSubdomains/);
  assert.match(rendererPatch, /CorsPortMatchMode::kAllowOnlySpecifiedPort/);
  assert.match(rendererPatch, /CorsOriginAccessMatchPriority::kDefaultPriority/);
  assert.doesNotMatch(rendererPatch, /kAllowSubdomains|kAllowAnyPort|destination_host\), [1-9]|"\*"/);
});

test('fails closed for an incomplete evidence packet with sorted blockers', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dunton-evidence-'));
  const result = await validateEvidence({ schema: 'dunton-browser-evidence/v1', runRoot: root });
  assert.equal(result.verdict, 'BLOCKED');
  assert.equal(result.us01, 'pending-signing');
  assert.equal(result.us02, 'blocked');
  assert.equal(result.us28, 'blocked');
  assert.equal(result.downstream_status, 'BLOCKED');
  assert.deepEqual(result.blockers, [...result.blockers].sort());
  assert.ok(result.blockers.includes('application-receipt-missing'));
  assert.ok(result.blockers.includes('identity-audit-receipt-missing'));
});

test('validates product contracts from the selected product directory', async () => {
  const fixture = await createEvidenceFixture({ installContracts: false });
  const result = await validateFixture(fixture);
  assert.ok(result.blockers.includes('contract-product.json-missing-or-invalid'));
  assert.equal(result.verdict, 'BLOCKED');
});

test('preflights the canonical mark before accepting product contracts', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dunton-mark-'));
  const candidate = join(root, 'apps', 'browser', 'product');
  const contract = join(candidate, 'contract');
  await mkdir(contract, { recursive: true });
  for (const name of ['product.json', 'onboarding.json', 'network-allowlist.json']) {
    await writeFile(join(contract, name), await readFile(join(productDirectory, 'contract', name)));
  }
  assert.deepEqual(await validateProductContracts(candidate), ['canonical-mark-source-missing']);
  const mark = join(root, 'docs', 'design-system', 'assets', 'brand', 'mark-dunton.svg');
  await mkdir(mark, { recursive: true });
  assert.deepEqual(await validateProductContracts(candidate), ['canonical-mark-source-not-regular']);
  await rmdir(mark);
  await writeFile(mark, 'wrong mark');
  assert.deepEqual(await validateProductContracts(candidate), ['canonical-mark-source-hash-mismatch']);
});

test('fails each product identity/service and onboarding graph/copy/policy predicate independently', async () => {
  const cases = [
    ['product.json', (value) => { value.identity.bundleIdentifier = 'com.example.browser'; }, 'contract-product.json-invalid'],
    ['product.json', (value) => { value.services.heliumServicesEnabled = true; }, 'contract-product.json-invalid'],
    ['onboarding.json', (value) => { value.states.complete.actions = []; }, 'contract-onboarding.json-invalid'],
    ['onboarding.json', (value) => { value.copy.startBrowsing = 'Continue'; }, 'contract-onboarding.json-invalid'],
    ['onboarding.json', (value) => { value.policyPages.privacy.localOnly = false; }, 'contract-onboarding.json-invalid'],
    ['network-allowlist.json', (value) => { value.rules.certificateOrRevocation.wildcardAllowed = true; }, 'contract-network-allowlist.json-invalid'],
    ['network-allowlist.json', (value) => { value.rules.userNavigation.unexpected = true; }, 'contract-network-allowlist.json-invalid'],
  ];
  for (const [file, mutate, blocker] of cases) {
    const candidate = await createContractCandidate();
    const path = join(candidate, 'contract', file);
    const value = JSON.parse(await readFile(path, 'utf8'));
    mutate(value);
    await writeFile(path, `${JSON.stringify(value)}\n`);
    assert.ok((await validateProductContracts(candidate)).includes(blocker), `${file} mutation`);
  }
});

test('records only exact facts from a closed human onboarding review input', async () => {
  const fixture = await createEvidenceFixture({ recordReview: false });
  const result = await runRecorder(fixture);
  const output = JSON.parse(result.stdout);
  assert.deepEqual(output, {
    schema: 'dunton-onboarding-review-receipt/v1',
    input_receipt_bytes_sha256: (await receiptReference(fixture.inputPath)).sha256,
    application_receipt_bytes_sha256: fixture.reviewInput.application_receipt_bytes_sha256,
    identity_audit_bytes_sha256: fixture.reviewInput.identity_audit_bytes_sha256,
    capture_receipt_bytes_sha256: fixture.reviewInput.capture_receipt_bytes_sha256,
    witness_bytes_sha256: fixture.reviewInput.witness_bytes_sha256,
    assertions: fixture.reviewInput.assertions,
    reviewed_at: fixture.reviewInput.reviewed_at,
    reviewer: fixture.reviewInput.reviewer,
    'US-02': 'satisfied',
  });
  assert.deepEqual(JSON.parse(await readFile(fixture.outputPath, 'utf8')), output);
});

test('accepts a complete production-shaped bundle/toolchain packet and preserves the signing block', async () => {
  const fixture = await createEvidenceFixture();
  const pass = await validateFixture(fixture);
  assert.deepEqual(pass, {
    verdict: 'BOUNDED-PASS',
    us01: 'pending-signing',
    us02: 'satisfied',
    us28: 'satisfied',
    downstream_status: 'BLOCKED',
    blockers: ['US-01-signing-identity-pending-issue-12'],
  });
  assert.notEqual(pass.verdict, 'GO');
  assert.notEqual(pass.us01, 'satisfied');
  await writeFile(fixture.packetPath, `${JSON.stringify(fixture.packet)}\n`);
  const cli = await execFileAsync(process.execPath, [
    join(productDirectory, 'validate-evidence.mjs'),
    '--product-directory', fixture.fixtureProductDirectory,
    '--repository-root', fixture.repositoryRoot,
    fixture.packetPath,
  ]);
  assert.deepEqual(JSON.parse(cli.stdout), pass);
});

test('rejects missing, tampered, non-owner-only, and cross-unbound toolchain evidence',async()=>{for(const [name,mutate] of [
  ['missing',async(f)=>rm(join(f.external,'build-toolchain.json'))],
  ['tampered',async(f)=>writeFile(join(f.external,'build-toolchain.json'),`${await readFile(join(f.external,'build-toolchain.json'),'utf8')} `)],
  ['mode',async(f)=>chmod(join(f.external,'build-toolchain.json'),0o644)],
  ['cross-binding',async(f)=>{const identity=JSON.parse(await readFile(f.paths.identity));identity.toolchain_evidence.sha256='0'.repeat(64);await writeFile(f.paths.identity,`${JSON.stringify(identity)}\n`);f.packet.identityAuditReceipt=await receiptReference(f.paths.identity);}],
]){const f=await createEvidenceFixture();await mutate(f);const result=await validateFixture(f);assert.ok(result.blockers.some((blocker)=>blocker.includes('toolchain')||blocker==='identity-audit-receipt-tampered'),name);}});

test('CLI rejects a tampered canonical mark under the selected product directory', async () => {
  const fixture = await createEvidenceFixture();
  const mark = resolve(fixture.fixtureProductDirectory, '../../../docs/design-system/assets/brand/mark-dunton.svg');
  await writeFile(mark, 'tampered mark\n');
  await writeFile(fixture.packetPath, `${JSON.stringify(fixture.packet)}\n`);
  await assert.rejects(
    execFileAsync(process.execPath, [
      join(productDirectory, 'validate-evidence.mjs'),
      '--product-directory', fixture.fixtureProductDirectory,
      '--repository-root', fixture.repositoryRoot,
      fixture.packetPath,
    ]),
    (error) => error.code === 1 && JSON.parse(error.stdout).blockers.includes('canonical-mark-source-hash-mismatch'),
  );
});

test('validator exclusively writes the canonical verdict only for a bounded pass', async () => {
  const fixture = await createEvidenceFixture();
  const verdict = join(fixture.receiptsDirectory, 'verdict.json');
  await writeFile(fixture.packetPath, `${JSON.stringify(fixture.packet)}\n`);
  const args = [join(productDirectory, 'validate-evidence.mjs'), '--product-directory', fixture.fixtureProductDirectory, '--repository-root', fixture.repositoryRoot, fixture.packetPath, '--output', verdict];
  const passed = await execFileAsync(process.execPath, args);
  const result = JSON.parse(passed.stdout);
  assert.equal(result.verdict, 'BOUNDED-PASS');
  assert.equal(await readFile(verdict, 'utf8'), `${canonicalJson(result)}\n`);
  await assert.rejects(execFileAsync(process.execPath, args), (error) => error.code === 1 && /verdict-output-exists/.test(error.stderr));
  assert.equal(await readFile(verdict, 'utf8'), `${canonicalJson(result)}\n`);
  const blocked = await createEvidenceFixture();
  const blockedVerdict = join(blocked.receiptsDirectory, 'verdict.json');
  await writeFile(blocked.packetPath, '{}\n');
  await assert.rejects(execFileAsync(process.execPath, [join(productDirectory, 'validate-evidence.mjs'), '--product-directory', blocked.fixtureProductDirectory, '--repository-root', blocked.repositoryRoot, blocked.packetPath, '--output', blockedVerdict]), (error) => error.code === 1);
  await assert.rejects(readFile(blockedVerdict));
  await assert.rejects(execFileAsync(process.execPath, [join(productDirectory, 'validate-evidence.mjs'), fixture.packetPath, '--output', join(fixture.root, 'wrong.json')]), (error) => error.code === 2);
});

test('detects whitespace-only application and identity receipt tampering from stale packet references', async () => {
  const applicationFixture = await createEvidenceFixture();
  await writeFile(applicationFixture.paths.application, `${await readFile(applicationFixture.paths.application, 'utf8')} `);
  assert.ok((await validateFixture(applicationFixture)).blockers.includes('application-receipt-tampered'));
  const identityFixture = await createEvidenceFixture();
  await writeFile(identityFixture.paths.identity, `${await readFile(identityFixture.paths.identity, 'utf8')} `);
  assert.ok((await validateFixture(identityFixture)).blockers.includes('identity-audit-receipt-tampered'));
});

test('never accepts a semantic application hash as the raw identity cross-binding', async () => {
  const fixture = await createEvidenceFixture();
  const application = JSON.parse(await readFile(fixture.paths.application, 'utf8'));
  const semanticHash = hash(canonicalJson(application));
  assert.notEqual(semanticHash, fixture.packet.applicationReceipt.sha256);
  assert.equal(application.product_contract_semantic_sha256, hash(canonicalJson(product)));
  assert.ok(Object.keys(application).filter((key) => key.includes('semantic')).every((key) => key.endsWith('_semantic_sha256')));
  const identity = JSON.parse(await readFile(fixture.paths.identity, 'utf8'));
  identity.application_receipt_bytes_sha256 = semanticHash;
  await writeFile(fixture.paths.identity, `${JSON.stringify(identity)}\n`);
  fixture.packet.identityAuditReceipt = await receiptReference(fixture.paths.identity);
  assert.ok((await validateFixture(fixture)).blockers.includes('identity-audit-receipt-tampered'));
});

test('requires baseline, post-overlay source, executable, and app-tree bindings in both identity receipts', async () => {
  for (const [receiptName, field, blocker] of [
    ['application', 'baseline', 'application-receipt-tampered'],
    ['identity', 'baseline', 'identity-audit-receipt-tampered'],
    ['application', 'post_overlay_source_tree_sha256', 'application-receipt-tampered'],
    ['identity', 'post_overlay_source_tree_sha256', 'identity-audit-receipt-tampered'],
    ['application', 'executable', 'application-receipt-tampered'],
    ['identity', 'app_tree_manifest', 'identity-audit-receipt-tampered'],
  ]) {
    const fixture = await createEvidenceFixture();
    const path = fixture.paths[receiptName];
    const value = JSON.parse(await readFile(path, 'utf8'));
    delete value[field];
    await writeFile(path, `${JSON.stringify(value)}\n`);
    fixture.packet[receiptName === 'application' ? 'applicationReceipt' : 'identityAuditReceipt'] = await receiptReference(path);
    assert.ok((await validateFixture(fixture)).blockers.includes(blocker), `${receiptName}.${field}`);
  }
});

test('a capture without an onboarding review keeps US-02 blocked', async () => {
  const fixture = await createEvidenceFixture();
  fixture.packet.onboardingReviewReceipt = undefined;
  const result = await validateFixture(fixture);
  assert.equal(result.us02, 'blocked');
  assert.ok(result.blockers.includes('onboarding-review-receipt-missing'));
});

test('binds onboarding review output to the exact stored review input bytes', async () => {
  const fixture = await createEvidenceFixture();
  await writeFile(fixture.inputPath, `${await readFile(fixture.inputPath, 'utf8')} `);
  const result = await validateFixture(fixture);
  assert.ok(result.blockers.includes('onboarding-review-input-receipt-bytes-mismatch'));
  assert.equal(result.us02, 'blocked');
});

test('rejects fabricated or stale application, identity, capture, and witness review hashes', async () => {
  for (const mutation of ['application', 'identity', 'capture', 'witness']) {
    const fixture = await createEvidenceFixture({ recordReview: false });
    const input = structuredClone(fixture.reviewInput);
    if (mutation === 'witness') input.witness_bytes_sha256['first-paint'] = '0'.repeat(64);
    else input[mutation === 'identity' ? 'identity_audit_bytes_sha256' : `${mutation}_receipt_bytes_sha256`] = '0'.repeat(64);
    await writeFile(fixture.inputPath, `${JSON.stringify(input)}\n`);
    await assert.rejects(
      runRecorder(fixture),
      (error) => error.code === 1 && new RegExp(`review-input-${mutation}-hash-mismatch`).test(error.stderr),
      mutation,
    );
  }
});

test('rejects unknown keys, bad review facts, and an existing review output', async () => {
  const mutations = [
    ['unknown key', (input) => { input.unexpected = true; }, /review-input-unknown-key:unexpected/],
    ['missing assertion', (input) => { delete input.assertions['local-policy-pages']; }, /review-input-assertions-missing-key:local-policy-pages/],
    ['failed assertion', (input) => { input.assertions['local-policy-pages'] = 'fail'; }, /review-input-assertions-not-pass/],
    ['invalid assertion', (input) => { input.assertions['local-policy-pages'] = 'yes'; }, /review-input-assertion-invalid:local-policy-pages/],
    ['invalid timestamp', (input) => { input.reviewed_at = 'today'; }, /reviewed-at-invalid/],
    ['impossible RFC3339 date', (input) => { input.reviewed_at = '2026-02-30T10:15:30Z'; }, /reviewed-at-invalid/],
    ['empty reviewer', (input) => { input.reviewer.id = ''; }, /reviewer-id-invalid/],
    ['secret reviewer', (input) => { input.reviewer.role = 'token=abc'; }, /reviewer-role-secret/],
  ];
  for (const [label, mutate, expected] of mutations) {
    const fixture = await createEvidenceFixture({ recordReview: false });
    const input = structuredClone(fixture.reviewInput);
    mutate(input);
    await writeFile(fixture.inputPath, `${JSON.stringify(input)}\n`);
    await assert.rejects(runRecorder(fixture), (error) => error.code === 1 && expected.test(error.stderr), label);
  }
  const fixture = await createEvidenceFixture();
  await writeFile(fixture.outputPath, 'existing\n');
  await assert.rejects(runRecorder(fixture), (error) => error.code === 1 && /review-output-exists/.test(error.stderr));
  assert.equal(await readFile(fixture.outputPath, 'utf8'), 'existing\n');
});

test('rejects raw references outside the run root, inside the repository, or through symlinks', async () => {
  const fixture = await createEvidenceFixture();
  const outside = join(fixture.root, 'outside.bin');
  await writeFile(outside, 'outside raw bytes\n');
  const escape = join(fixture.external, 'escape.bin');
  await symlink(outside, escape);
  const application = JSON.parse(await readFile(fixture.paths.application, 'utf8'));
  application.executable = await receiptReference(escape);
  await writeFile(fixture.paths.application, `${JSON.stringify(application)}\n`);
  fixture.packet.applicationReceipt = await receiptReference(fixture.paths.application);
  assert.ok((await validateFixture(fixture)).blockers.some((blocker) => blocker === 'application-executable-not-regular' || blocker === 'application-executable-path-escape'));
  const workspacePacket = { ...fixture.packet, runRoot: fixture.repositoryRoot, externalRepoRoot: fixture.repositoryRoot };
  assert.ok((await validateFixture(fixture, workspacePacket)).blockers.includes('external-repo-root-inside-workspace'));
});

test('fails closed on independent receipt predicates with sorted exhaustive blockers', async () => {
  const cases = [
    ['application assertion', 'application', (value) => { value.assertions[0].status = 'fail'; }, 'application-assertion-not-pass'],
    ['application source tree', 'application', (value) => { value.post_overlay_source_tree_sha256 = 'invalid'; }, 'application-receipt-post_overlay_source_tree_sha256-invalid'],
    ['product contract hash', 'application', (value) => { value.product_contract_semantic_sha256 = '0'.repeat(64); }, 'application-receipt-product_contract_semantic_sha256-mismatch'],
    ['onboarding contract hash', 'application', (value) => { value.onboarding_contract_semantic_sha256 = '0'.repeat(64); }, 'application-receipt-onboarding_contract_semantic_sha256-mismatch'],
    ['network contract hash', 'application', (value) => { value.network_allowlist_contract_semantic_sha256 = '0'.repeat(64); }, 'application-receipt-network_allowlist_contract_semantic_sha256-mismatch'],
    ['identity application binding', 'identity', (value) => { value.application_receipt_bytes_sha256 = '0'.repeat(64); }, 'identity-audit-receipt-tampered'],
    ['identity plist', 'identity', (value) => { value.plist.bundle_identifier = 'com.example.browser'; }, 'identity-plist-invalid'],
    ['identity profile', 'identity', (value) => { value.profile.baseline_profile_absent = false; }, 'identity-profile-invalid'],
    ['identity strings', 'identity', (value) => { value.strings.forbidden_visible_markers_absent = false; }, 'identity-strings-invalid'],
    ['identity policy', 'identity', (value) => { value.policy.local_only = false; }, 'identity-policy-invalid'],
    ['identity cleanup', 'identity', (value) => { value.cleanup.temporary_profile_removed = false; }, 'identity-cleanup-invalid'],
    ['capture identity binding', 'capture', (value) => { value.identity_audit_receipt_bytes_sha256 = '0'.repeat(64); }, 'capture-receipt-tampered'],
    ['capture executable', 'capture', (value) => { value.executable.sha256 = '0'.repeat(64); }, 'capture-executable-tampered'],
    ['capture NetLog', 'capture', (value) => { value.phases.initial.sha256 = '0'.repeat(64); }, 'capture-netlog:initial-tampered'],
    ['capture witness', 'capture', (value) => { value.witnesses['first-paint'].sha256 = '0'.repeat(64); }, 'capture-witness:first-paint-tampered'],
    ['network app tree', 'network', (value) => { value.app_tree_manifest.sha256 = '0'.repeat(64); }, 'network-app-tree-manifest-tampered'],
    ['application patch set', 'application', (value) => { value.patch_set_sha256 = 'invalid'; }, 'application-receipt-patch_set_sha256-invalid'],
    ['application asset set', 'application', (value) => { value.asset_set_sha256 = 'invalid'; }, 'application-receipt-asset_set_sha256-invalid'],
    ['identity signing deferral', 'identity', (value) => { value.signing.status = 'signed'; }, 'identity-signing-invalid'],
    ['capture teardown', 'capture', (value) => { value.teardown.browser_exited = false; }, 'capture-teardown-invalid'],
    ['capture status', 'capture', (value) => { value.capture_status = 'failed'; }, 'capture-status-invalid'],
    ['network classification', 'network', (value) => { value.destinations[0].classification = 'product-service'; }, 'network-destination-classification-invalid'],
    ['network destinations unique', 'network', (value) => { value.destinations.push({ ...value.destinations[0] }); }, 'network-observed-destinations-not-unique'],
    ['network NetLog binding', 'network', (value) => { value.phase_netlog_sha256.initial = '0'.repeat(64); }, 'network-netlog-hash-mismatch:initial'],
    ['network US28', 'network', (value) => { value.us28_status = 'fail'; }, 'network-us28-not-pass'],
    ['review assertion', 'review', (value) => { value.assertions['first-paint'] = 'fail'; }, 'onboarding-review-assertions-not-pass'],
  ];
  for (const [label, receiptName, mutate, blocker] of cases) {
    const fixture = await createEvidenceFixture();
    const path = fixture.paths[receiptName];
    const value = JSON.parse(await readFile(path, 'utf8'));
    mutate(value);
    await writeFile(path, `${JSON.stringify(value)}\n`);
    const packetKey = { application: 'applicationReceipt', identity: 'identityAuditReceipt', capture: 'captureReceipt', network: 'networkReceipt', review: 'onboardingReviewReceipt' }[receiptName];
    fixture.packet[packetKey] = await receiptReference(path);
    const result = await validateFixture(fixture);
    assert.ok(result.blockers.includes(blocker), label);
    assert.deepEqual(result.blockers, [...result.blockers].sort(), label);
    assert.equal(result.verdict, 'BLOCKED');
    assert.equal(result.us01, 'pending-signing');
    assert.equal(result.downstream_status, 'BLOCKED');
  }
});

test('rejects nested unknown keys in every compact evidence layer', async () => {
  const cases = [
    ['application artifact', 'application', (value) => { value.executable.unexpected = true; }, 'application-executable-unknown-key:unexpected'],
    ['identity plist', 'identity', (value) => { value.plist.unexpected = true; }, 'identity-plist-unknown-key:unexpected'],
    ['capture teardown', 'capture', (value) => { value.teardown.unexpected = true; }, 'capture-teardown-unknown-key:unexpected'],
    ['network destination', 'network', (value) => { value.destinations[0].unexpected = true; }, 'network-destination-unknown-key:unexpected'],
    ['review reviewer', 'review', (value) => { value.reviewer.unexpected = true; }, 'onboarding-review-reviewer-unknown-key:unexpected'],
  ];
  for (const [label, receiptName, mutate, blocker] of cases) {
    const fixture = await createEvidenceFixture();
    const path = fixture.paths[receiptName];
    const value = JSON.parse(await readFile(path, 'utf8'));
    mutate(value);
    await writeFile(path, `${JSON.stringify(value)}\n`);
    const packetKey = { application: 'applicationReceipt', identity: 'identityAuditReceipt', capture: 'captureReceipt', network: 'networkReceipt', review: 'onboardingReviewReceipt' }[receiptName];
    fixture.packet[packetKey] = await receiptReference(path);
    assert.ok((await validateFixture(fixture)).blockers.includes(blocker), label);
  }
});

test('derives network classes mechanically instead of trusting caller labels', async () => {
  const cases = [
    ['loopback', { destination: 'http://127.0.0.1:9222/', classification: 'loopback-test-fixture' }, 'network-replay-row-missing'],
    ['IANA navigation', { destination: 'https://example.com/', classification: 'user-navigation' }, 'network-replay-coverage-mismatch'],
    ['mislabeled loopback', { destination: 'http://127.0.0.1:9222/', classification: 'user-navigation' }, 'network-destination-classification-invalid'],
    ['non-IANA navigation', { destination: 'https://example.org/', classification: 'user-navigation' }, 'network-replay-row-missing'],
    ['wildcard certificate host', { destination: 'https://ocsp.example.test/', classification: 'certificate-or-revocation', observed_hostname_or_ip: '*.example.test', purpose: 'revocation', raw_event_sha256: '4'.repeat(64) }, 'network-certificate-observed-host-invalid'],
    ['missing certificate purpose', { destination: 'https://ocsp.example.test/', classification: 'certificate-or-revocation', observed_hostname_or_ip: 'ocsp.example.test', raw_event_sha256: '4'.repeat(64) }, 'network-destination-missing-key:purpose'],
    ['missing raw event digest', { destination: 'https://ocsp.example.test/', classification: 'certificate-or-revocation', observed_hostname_or_ip: 'ocsp.example.test', purpose: 'revocation' }, 'network-destination-missing-key:raw_event_sha256'],
  ];
  for (const [label, destination, blocker] of cases) {
    const fixture = await createEvidenceFixture();
    const value = JSON.parse(await readFile(fixture.paths.network, 'utf8'));
    const original = label === 'IANA navigation' ? value.destinations.find((row) => row.classification === 'user-navigation') : value.destinations[0];
    if (destination.classification === 'certificate-or-revocation') destination.raw_event = original.raw_event;
    value.destinations = [{ phase: original.phase, type: original.type, source: original.source, raw_event: original.raw_event, raw_event_sha256: original.raw_event_sha256, ...destination }];
    if (label === 'missing raw event digest') delete value.destinations[0].raw_event_sha256;
    await writeFile(fixture.paths.network, `${JSON.stringify(value)}\n`);
    fixture.packet.networkReceipt = await receiptReference(fixture.paths.network);
    const result = await validateFixture(fixture);
    if (blocker) assert.ok(result.blockers.includes(blocker), label);
    else assert.equal(result.verdict, 'BOUNDED-PASS', label);
  }
});

test('hashes the exact referenced NetLog event bytes for certificate or revocation evidence', async () => {
  const fixture = await createEvidenceFixture();
  const rawEventPath = join(fixture.external, 'revocation-event.json');
  await writeFile(rawEventPath, '{"type":"OCSP_REQUEST","source":{"id":7},"params":{"url":"https://ocsp.example.test/"}}\n');
  const network = JSON.parse(await readFile(fixture.paths.network, 'utf8'));
  network.destinations[0].raw_event = await receiptReference(rawEventPath);
  await writeFile(fixture.paths.network, `${JSON.stringify(network)}\n`);
  fixture.packet.networkReceipt = await receiptReference(fixture.paths.network);
  const result = await validateFixture(fixture);
  assert.ok(result.blockers.includes('network-certificate-raw-event-digest-mismatch'));
});

test('binds the certificate or revocation hostname to the referenced NetLog event', async () => {
  const fixture = await createEvidenceFixture();
  const rawEventPath = join(fixture.external, 'revocation-event.json');
  await writeFile(rawEventPath, '{"type":"OCSP_REQUEST","params":{"url":"https://different.example.test/"}}\n');
  const rawEvent = await receiptReference(rawEventPath);
  const network = JSON.parse(await readFile(fixture.paths.network, 'utf8'));
  network.destinations[0].raw_event = rawEvent;
  network.destinations[0].raw_event_sha256 = rawEvent.sha256;
  await writeFile(fixture.paths.network, `${JSON.stringify(network)}\n`);
  fixture.packet.networkReceipt = await receiptReference(fixture.paths.network);
  const result = await validateFixture(fixture);
  assert.ok(result.blockers.includes('network-certificate-raw-event-host-mismatch'));
});

test('rejects a forged OCSP event sidecar absent from the captured NetLog', async () => {
  const fixture = await createEvidenceFixture();
  const rawEventPath = join(fixture.external, 'forged-revocation-event.json');
  await writeFile(rawEventPath, '{"type":"OCSP_REQUEST","source":{"id":999},"params":{"url":"https://ocsp.example.test/"}}');
  const rawEvent = await receiptReference(rawEventPath);
  const network = JSON.parse(await readFile(fixture.paths.network, 'utf8'));
  network.destinations[0].raw_event = rawEvent;
  network.destinations[0].raw_event_sha256 = rawEvent.sha256;
  await writeFile(fixture.paths.network, `${JSON.stringify(network)}\n`);
  fixture.packet.networkReceipt = await receiptReference(fixture.paths.network);
  const result = await validateFixture(fixture);
  assert.ok(result.blockers.includes('network-certificate-raw-event-not-in-netlog'));
  assert.equal(result.verdict, 'BLOCKED');
});

test('rejects an ordinary HTTPS product host mislabeled as certificate or revocation traffic', async () => {
  const fixture = await createEvidenceFixture();
  const rawEventPath = join(fixture.external, 'product-request-event.json');
  await writeFile(rawEventPath, '{"type":"URL_REQUEST_START_JOB","params":{"url":"https://product.example.test/"}}\n');
  const rawEvent = await receiptReference(rawEventPath);
  const network = JSON.parse(await readFile(fixture.paths.network, 'utf8'));
  network.destinations = [{
    phase: 'initial',
    type: 'URL_REQUEST_START_JOB',
    source: { type: 'URL_REQUEST', id: 1 },
    destination: 'https://product.example.test/',
    classification: 'certificate-or-revocation',
    observed_hostname_or_ip: 'product.example.test',
    purpose: 'revocation',
    raw_event: rawEvent,
    raw_event_sha256: rawEvent.sha256,
  }];
  await writeFile(fixture.paths.network, `${JSON.stringify(network)}\n`);
  fixture.packet.networkReceipt = await receiptReference(fixture.paths.network);
  const result = await validateFixture(fixture);
  assert.ok(result.blockers.includes('network-certificate-raw-event-purpose-mismatch'));
  assert.equal(result.verdict, 'BLOCKED');
});

test('cross-binds executable and app-tree path as well as bytes and digest', async () => {
  for (const receiptName of ['identity', 'capture', 'network']) {
    for (const [field, blocker] of [['executable', 'receipt-executable-mismatch'], ['app_tree_manifest', 'receipt-app-tree-manifest-mismatch']]) {
      const fixture = await createEvidenceFixture();
      const value = JSON.parse(await readFile(fixture.paths[receiptName], 'utf8'));
      const original = value[field];
      const duplicate = join(fixture.external, `duplicate-${receiptName}-${field}`);
      await writeFile(duplicate, await readFile(original.path));
      value[field] = await receiptReference(duplicate);
      await writeFile(fixture.paths[receiptName], `${JSON.stringify(value)}\n`);
      const packetKey = { identity: 'identityAuditReceipt', capture: 'captureReceipt', network: 'networkReceipt' }[receiptName];
      fixture.packet[packetKey] = await receiptReference(fixture.paths[receiptName]);
      assert.ok((await validateFixture(fixture)).blockers.includes(blocker), `${receiptName}.${field}`);
    }
  }
});

test('blocks null and non-object compact values without throwing', async () => {
  const packetResult = await validateEvidence(null);
  assert.equal(packetResult.verdict, 'BLOCKED');
  assert.deepEqual(packetResult.blockers, [...packetResult.blockers].sort());
  for (const [receiptName, nonObject, blocker] of [['application', null, 'application-receipt-invalid'], ['identity', [], 'identity-audit-receipt-invalid'], ['capture', 'invalid', 'capture-receipt-invalid'], ['network', null, 'network-receipt-invalid'], ['review', 42, 'onboarding-review-receipt-invalid']]) {
    const fixture = await createEvidenceFixture();
    const path = fixture.paths[receiptName];
    await writeFile(path, `${JSON.stringify(nonObject)}\n`);
    const packetKey = { application: 'applicationReceipt', identity: 'identityAuditReceipt', capture: 'captureReceipt', network: 'networkReceipt', review: 'onboardingReviewReceipt' }[receiptName];
    fixture.packet[packetKey] = await receiptReference(path);
    assert.ok((await validateFixture(fixture)).blockers.includes(blocker), receiptName);
  }
});

test('recursively rejects sensitive compact values and sensitive raw paths', async () => {
  const compactFixture = await createEvidenceFixture();
  const identity = JSON.parse(await readFile(compactFixture.paths.identity, 'utf8'));
  identity.plist.local_hostname = 'developer-machine';
  await writeFile(compactFixture.paths.identity, `${JSON.stringify(identity)}\n`);
  compactFixture.packet.identityAuditReceipt = await receiptReference(compactFixture.paths.identity);
  assert.ok((await validateFixture(compactFixture)).blockers.includes('compact-evidence-sensitive-data'));

  const rawFixture = await createEvidenceFixture();
  const capture = JSON.parse(await readFile(rawFixture.paths.capture, 'utf8'));
  const sensitivePath = join(rawFixture.external, 'secret-profile-netlog.json');
  await writeFile(sensitivePath, '{"events":[]}\n');
  capture.phases.initial = await receiptReference(sensitivePath);
  await writeFile(rawFixture.paths.capture, `${JSON.stringify(capture)}\n`);
  rawFixture.packet.captureReceipt = await receiptReference(rawFixture.paths.capture);
  assert.ok((await validateFixture(rawFixture)).blockers.includes('capture-netlog:initial-sensitive-path'));
});

test('cannot emit GO or mark US-01 satisfied from operator-supplied verdict fields', async () => {
  const fixture = await createEvidenceFixture();
  const result = await validateFixture(fixture, { ...fixture.packet, verdict: 'GO', us01: 'satisfied' });
  assert.equal(result.verdict, 'BLOCKED');
  assert.equal(result.us01, 'pending-signing');
  assert.equal(result.downstream_status, 'BLOCKED');
  assert.ok(result.blockers.includes('evidence-unknown-key:verdict'));
  assert.ok(result.blockers.includes('evidence-unknown-key:us01'));
});

async function createEvidenceFixture({ recordReview = true, installContracts = true } = {}) {
  const container = await mkdtemp(join(tmpdir(), 'dunton-evidence-'));
  const repositoryRoot = join(container, 'repository');
  const fixtureProductDirectory = join(repositoryRoot, 'apps', 'dunton', 'apps', 'browser', 'product');
  const receiptsDirectory = join(fixtureProductDirectory, 'evidence');
  const root = join(container, 'run');
  const external = join(root, 'external');
  await mkdir(root, { recursive: true });
  await mkdir(receiptsDirectory, { recursive: true });
  await mkdir(external, { recursive: true });
  if (installContracts) {
    await mkdir(join(fixtureProductDirectory, 'contract'), { recursive: true });
    for (const name of ['product.json', 'onboarding.json', 'network-allowlist.json']) {
      await writeFile(join(fixtureProductDirectory, 'contract', name), await readFile(join(productDirectory, 'contract', name)));
    }
    const mark = resolve(fixtureProductDirectory, '../../../docs/design-system/assets/brand/mark-dunton.svg');
    await mkdir(resolve(mark, '..'), { recursive: true });
    await writeFile(mark, await readFile(resolve(productDirectory, '../../../docs/design-system/assets/brand/mark-dunton.svg')));
  }
  const executablePath = join(external, 'Dunton.app', 'Contents', 'MacOS', 'Dunton');
  const toolchainPath = join(external, 'build-toolchain.json');
  const appTreePath = join(external, 'app-tree-manifest.json');
  const netlogPath = join(external, 'initial-netlog.json');
  const relaunchNetlogPath = join(external, 'relaunch-netlog.json');
  const rawEventPath = join(external, 'revocation-event.json');
  const revocationEvent = { type: 7, source: { type: 10, id: 1 }, params: { url: 'https://ocsp.example.test/' } };
  const constants = { logEventTypes: { 1: 'URL_REQUEST_START_JOB', 2: 'DEPENDENCY', 3: 'HOST_RESOLVER_IMPL_JOB', 4: 'DNS_TRANSACTION_QUERY', 5: 'TCP_CONNECT', 6: 'UDP_CONNECT', 7: 'OCSP_REQUEST', 13: 'HOST_RESOLVER_MANAGER_REQUEST', 14: 'HOST_RESOLVER_MANAGER_CACHE_HIT', 15: 'TRANSPORT_CONNECT_JOB_CONNECT_ATTEMPT', 16: 'TCP_CONNECT_ATTEMPT', 18: 'HTTP_STREAM_REQUEST_BOUND_TO_JOB', 19: 'SOCKET_POOL_BOUND_TO_CONNECT_JOB' }, logSourceType: { 10: 'URL_REQUEST', 11: 'HTTP_STREAM_JOB', 12: 'HOST_RESOLVER_IMPL_JOB', 13: 'DNS_TRANSACTION', 14: 'SSL_CONNECT_JOB', 16: 'UDP_SOCKET', 19: 'SOCKET' } };
  const retainedNetlog = { constants, events: [revocationEvent] };
  const s = (type) => ({ type, id: type });
  const relaunchRetainedNetlog = { constants, events: [{ type: 1, source: s(10), params: { url: 'https://example.com/' } }, { type: 18, source: s(10), params: { source_dependency: s(11) } }, { type: 2, source: s(11), params: { source_dependency: s(12) } }, { type: 3, source: s(12), params: { host: 'https://example.com', source_dependency: s(13) } }, { type: 4, source: s(13), params: { hostname: 'example.com', source_dependency: s(16) } }, { type: 6, source: s(16), params: { address: '192.0.2.53:53' } }, { type: 19, source: s(11), params: { source_dependency: s(14) } }, { type: 13, source: s(14), params: { host: 'https://example.com' } }, { type: 14, source: s(14), params: { results: { ip_endpoints: [{ endpoint_address: '93.184.216.34', endpoint_port: 0 }] } } }, { type: 15, source: s(14), params: { address: '93.184.216.34:443', source_dependency: s(19) } }, { type: 16, source: s(19), params: { address: '93.184.216.34:443' } }, { type: 5, source: s(19), params: { local_address: '192.0.2.2:55108', remote_address: '93.184.216.34:443' } }] };
  const relaunchRows = analyzeNetLog(relaunchRetainedNetlog, 'same-profile-relaunch');
  assert.deepEqual(relaunchRows.map(({ destination, classification }) => [destination, classification]), [['https://example.com/', 'user-navigation'], ['udp://192.0.2.53:53', 'user-navigation'], ['tcp://93.184.216.34:443', 'user-navigation']]);
  await mkdir(join(external, 'Dunton.app', 'Contents', 'MacOS'),{recursive:true});
  await writeFile(executablePath, 'Dunton executable\n');
  await writeFile(toolchainPath,'{"actool_path":"/Applications/Xcode.app/Contents/Developer/usr/bin/actool","mac_deployment_target":"12.0","macos_sdk_version":"26.6","schema":"dunton-browser-toolchain-evidence/v1","xcodebuild_version":"Xcode 26.6\\nBuild version 17G86"}\n');await chmod(toolchainPath,0o600);
  await writeFile(appTreePath, '{"Dunton":"binary hash"}\n');
  await writeFile(netlogPath, `${JSON.stringify(retainedNetlog)}\n`);
  await writeFile(relaunchNetlogPath, `${JSON.stringify(relaunchRetainedNetlog)}\n`);
  await writeFile(rawEventPath, canonicalJson(revocationEvent));
  const executable = await receiptReference(executablePath);
  const toolchainEvidence = await receiptReference(toolchainPath);
  const appTreeManifest = await receiptReference(appTreePath);
  const netlog = await receiptReference(netlogPath);
  const relaunchNetlog = await receiptReference(relaunchNetlogPath);
  const rawEvent = await receiptReference(rawEventPath);
  const identityFields = {
    baseline: product.baseline,
    post_overlay_source_tree_sha256: '1'.repeat(64),
    product_contract_semantic_sha256: hash(canonicalJson(product)),
    onboarding_contract_semantic_sha256: hash(canonicalJson(JSON.parse(await readFile(join(productDirectory, 'contract/onboarding.json'), 'utf8')))),
    network_allowlist_contract_semantic_sha256: hash(canonicalJson(networkAllowlist)),
    patch_set_sha256: '2'.repeat(64),
    asset_set_sha256: '3'.repeat(64),
    toolchain_evidence: toolchainEvidence,
    executable,
    app_tree_manifest: appTreeManifest,
  };
  const paths = {
    application: join(receiptsDirectory, 'application.json'),
    identity: join(receiptsDirectory, 'identity-audit.json'),
    capture: join(receiptsDirectory, 'clean-install-capture.json'),
    network: join(receiptsDirectory, 'network-audit.json'),
    review: join(receiptsDirectory, 'onboarding-review.json'),
  };
  await writeFile(paths.application, `${JSON.stringify({ schema: 'dunton-browser-application-receipt/v1', application_input_bytes: 1, application_input_bytes_sha256: '4'.repeat(64), ...identityFields, assertions: [{ id: 'application', status: 'pass' }] })}\n`);
  const applicationReceipt = await receiptReference(paths.application);
  await writeFile(paths.identity, `${JSON.stringify({
    schema: 'dunton-browser-identity-audit-receipt/v1',
    ...identityFields,
    application_receipt_bytes_sha256: applicationReceipt.sha256,
    plist: { bundle_identifier: 'com.dunton.browser', bundle_name: 'Dunton Browser', executable_name: 'Dunton' },
    profile: { directory_name: 'Dunton', baseline_profile_absent: true },
    strings: { forbidden_visible_markers_absent: true },
    policy: { privacy: 'dunton://policy/privacy', terms: 'dunton://policy/terms', support: 'dunton://support', local_only: true },
    cleanup: { temporary_profile_removed: true, browser_process_stopped: true },
    signing: { status: 'deferred', blocker: 'issue-12' },
    assertions: [{ id: 'identity-audit', status: 'pass' }],
  })}\n`);
  const identityAuditReceipt = await receiptReference(paths.identity);
  const witnessReferences = {};
  const witnessHashes = {};
  for (const name of witnessNames) {
    const path = join(external, `${name}.witness`);
    await writeFile(path, `${name} witness bytes\n`);
    witnessReferences[name] = await receiptReference(path);
    witnessHashes[name] = witnessReferences[name].sha256;
  }
  await writeFile(paths.capture, `${JSON.stringify({
    schema: 'dunton-browser-capture-receipt/v1',
    application_receipt_bytes_sha256: applicationReceipt.sha256,
    identity_audit_receipt_bytes_sha256: identityAuditReceipt.sha256,
    executable,
    app_tree_manifest: appTreeManifest,
    phases: { initial: netlog, 'same-profile-relaunch': relaunchNetlog },
    witnesses: witnessReferences,
    profile_cleanup: 'absent',
    teardown: { browser_exited: true, owned_processes_absent: true, owned_listeners_closed: true },
    capture_status: 'captured',
  })}\n`);
  const captureReceipt = await receiptReference(paths.capture);
  await writeFile(paths.network, `${JSON.stringify({
    schema: 'dunton-browser-network-receipt/v1',
    application_receipt_bytes_sha256: applicationReceipt.sha256,
    identity_audit_receipt_bytes_sha256: identityAuditReceipt.sha256,
    executable,
    app_tree_manifest: appTreeManifest,
    phase_netlog_sha256: { initial: netlog.sha256, 'same-profile-relaunch': relaunchNetlog.sha256 },
    destinations: await Promise.all([...analyzeNetLog(retainedNetlog, 'initial'), ...relaunchRows].map(async (row, index) => { const sidecarPath = index === 0 ? rawEventPath : join(external, `network-event-${index}.json`); if (index !== 0) await writeFile(sidecarPath, row.canonical_event); const reference = index === 0 ? rawEvent : await receiptReference(sidecarPath); const { event, canonical_event, event_index, ...facts } = row; return { ...facts, raw_event: reference, raw_event_sha256: reference.sha256 }; })),
    us28_status: 'pass',
    assertions: [{ id: 'network', status: 'pass' }],
  })}\n`);
  const reviewInput = {
    schema: 'dunton-onboarding-review-input/v1',
    application_receipt_bytes_sha256: applicationReceipt.sha256,
    identity_audit_bytes_sha256: identityAuditReceipt.sha256,
    capture_receipt_bytes_sha256: captureReceipt.sha256,
    witness_bytes_sha256: witnessHashes,
    assertions: reviewAssertions,
    reviewed_at: '2026-08-27T10:15:30+03:00',
    reviewer: { id: 'reviewer-01', role: 'product-owner' },
  };
  const inputPath = join(receiptsDirectory, 'onboarding-review-input.json');
  const outputPath = paths.review;
  await writeFile(inputPath, `${JSON.stringify(reviewInput)}\n`);
  const packet = {
    schema: 'dunton-browser-evidence/v1',
    runRoot: root,
    externalRepoRoot: external,
    applicationReceipt: await compactReceiptReference(paths.application, repositoryRoot),
    identityAuditReceipt: await compactReceiptReference(paths.identity, repositoryRoot),
    captureReceipt: await compactReceiptReference(paths.capture, repositoryRoot),
    networkReceipt: await compactReceiptReference(paths.network, repositoryRoot),
    onboardingReviewReceipt: undefined,
  };
  const fixture = { root, external, repositoryRoot, fixtureProductDirectory, receiptsDirectory, paths, packet, packetPath: join(receiptsDirectory, 'packet.json'), reviewInput, inputPath, outputPath };
  if (recordReview) {
    await runRecorder(fixture);
    fixture.packet.onboardingReviewReceipt = await compactReceiptReference(paths.review, repositoryRoot);
  }
  return fixture;
}

async function createContractCandidate() {
  const root = await mkdtemp(join(tmpdir(), 'dunton-contracts-'));
  const candidate = join(root, 'apps', 'browser', 'product');
  await mkdir(join(candidate, 'contract'), { recursive: true });
  for (const name of ['product.json', 'onboarding.json', 'network-allowlist.json']) {
    await writeFile(join(candidate, 'contract', name), await readFile(join(productDirectory, 'contract', name)));
  }
  const mark = join(root, 'docs', 'design-system', 'assets', 'brand', 'mark-dunton.svg');
  await mkdir(resolve(mark, '..'), { recursive: true });
  await writeFile(mark, await readFile(resolve(productDirectory, '../../../docs/design-system/assets/brand/mark-dunton.svg')));
  return candidate;
}

function runRecorder(fixture) {
  return execFileAsync(process.execPath, [
    join(productDirectory, 'record-onboarding-review.mjs'),
    '--input', fixture.inputPath,
    '--capture-evidence', fixture.paths.capture,
    '--application-evidence', fixture.paths.application,
    '--identity-evidence', fixture.paths.identity,
    '--output', fixture.outputPath,
  ]);
}

function validateFixture(fixture, packet = fixture.packet) {
  return validateEvidence(packet, {
    productDirectory: fixture.fixtureProductDirectory,
    repositoryRoot: fixture.repositoryRoot,
  });
}

async function receiptReference(path) {
  const bytes = await readFile(path);
  return { path, bytes: bytes.length, sha256: hash(bytes) };
}

async function compactReceiptReference(path, repositoryRoot) {
  return { ...(await receiptReference(path)), path: relative(repositoryRoot, path) };
}
