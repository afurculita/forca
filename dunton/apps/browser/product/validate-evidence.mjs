import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, realpath, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { analyzeNetLog } from './netlog-analyzer.mjs';

const MEBIBYTE = 1024 * 1024;
const MARK_HASH = '10b90030b8e26c34400b58c8babdff4b92078520fbd308575d71432cb9268052';
const PRODUCT_DIRECTORY = resolve(import.meta.dirname);
const WORKSPACE_REPOSITORY = resolve(PRODUCT_DIRECTORY, '../../../../..');
const SHA256 = /^[0-9a-f]{64}$/;
const RFC3339 = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|([+-])(\d{2}):(\d{2}))$/;
const SECRET = /(?:secret|password|credential|api[-_ ]?key|private[-_ ]?key|bearer\s|token)/i;
const SENSITIVE_KEY = /^(?:secret|password|credential|token|api_key|private_key|profile_contents|profile_bytes|host_identity|local_hostname|machine_id|device_id)$/i;
const SENSITIVE_VALUE = /(?:BEGIN [A-Z ]*PRIVATE KEY|(?:secret|password|token|api[-_ ]?key)\s*[:=])/i;
const SENSITIVE_RAW_PARENT = /(?:secret|password|credential|token|profile|host[-_]?identity|machine[-_]?id)/i;
const SENSITIVE_RAW_FILENAME = /(?:secret|password|credential|token|host[-_]?identity|machine[-_]?id)|^profile(?:[._-]|$)/i;
const PROFILE_BEARING_FILENAME = /profile/i;
const GENERATED_PROFILE_EVENT_FILENAME = /^same-profile-relaunch-network-event-\d+\.json$/;
const WITNESS_KEYS = ['first-paint', 'local-policy-pages', 'dismissal-relaunch', 'keyboard-focus', 'browse-without-account'];
const COMPACT_FILES = {
  application: 'application.json',
  'identity-audit': 'identity-audit.json',
  capture: 'clean-install-capture.json',
  network: 'network-audit.json',
  'onboarding-review': 'onboarding-review.json',
};

const exactProduct = {
  schema: 'dunton-browser-product/v1',
  baseline: { coreCommit: 'b0cbc001d3798950f1eef654bd0e747c18fd6f43', packagingCommit: 'e03ee6d666be4a82e37d91b431df7bddf615839e' },
  identity: { productName: 'Dunton', bundleName: 'Dunton Browser', executableName: 'Dunton', bundleIdentifier: 'com.dunton.browser', profileDirectoryName: 'Dunton', internalScheme: 'dunton' },
  policy: { privacy: 'dunton://policy/privacy', terms: 'dunton://policy/terms', support: 'dunton://support' },
  services: { heliumServicesEnabled: false, heliumServiceOrigin: null, automaticUpdatesEnabled: false, remoteOnboardingEnabled: false, remoteNonFreeAssetsEnabled: false },
  forbiddenVisibleMarkers: ['Helium', 'helium.computer', 'services.helium.imput.net', 'imput.net'],
  allowedCleanInstallClasses: ['loopback-test-fixture', 'user-navigation', 'certificate-or-revocation'],
};

const exactOnboarding = {
  schema: 'dunton-browser-onboarding/v1',
  firstPaint: { surface: 'Browse', space: 'General · Default' },
  copy: { heading: 'Browse without an account', body: 'Browse starts without creating a Project, account, model, or agent.', startBrowsing: 'Start browsing', dismiss: 'Not now' },
  states: { offered: { actions: ['start-browsing', 'dismiss'], focusOrder: ['start-browsing', 'dismiss'] }, dismissed: { actions: ['start-browsing'], focusOrder: ['start-browsing'], durable: true }, complete: { actions: ['start-browsing'], focusOrder: ['start-browsing'] } },
  prohibited: ['project', 'account', 'model', 'agent', 'import', 'telemetry', 'network-consent'],
  policyPages: { privacy: { uri: 'dunton://policy/privacy', localOnly: true, links: ['dunton://policy/terms', 'dunton://support'] }, terms: { uri: 'dunton://policy/terms', localOnly: true, links: ['dunton://policy/privacy', 'dunton://support'] }, support: { uri: 'dunton://support', localOnly: true, links: ['dunton://policy/privacy', 'dunton://policy/terms'] } },
};

const exactNetworkAllowlist = {
  schema: 'dunton-browser-network-allowlist/v1',
  serviceAllowlist: [],
  allowedCleanInstallClasses: exactProduct.allowedCleanInstallClasses,
  observedDestinations: { unique: true },
  rules: {
    loopbackTestFixture: { classification: 'loopback-test-fixture', hosts: ['127.0.0.1', '::1', 'localhost'], mechanical: true },
    userNavigation: { classification: 'user-navigation', exactIanaTarget: 'https://example.com/' },
    certificateOrRevocation: { classification: 'certificate-or-revocation', requireObservedHostnameOrIp: true, purposes: ['certificate', 'revocation'], requireRawEventReference: true, requireRawEventSha256: true, wildcardAllowed: false },
  },
};

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}

function sha256(bytes) {
  const hash = createHash('sha256');
  for (let offset = 0; offset < bytes.length; offset += MEBIBYTE) hash.update(bytes.subarray(offset, offset + MEBIBYTE));
  return hash.digest('hex');
}

async function streamFile(path) {
  const hash = createHash('sha256');
  const chunks = [];
  let bytes = 0;
  for await (const chunk of createReadStream(path, { highWaterMark: MEBIBYTE })) {
    hash.update(chunk);
    chunks.push(chunk);
    bytes += chunk.length;
  }
  return { raw: Buffer.concat(chunks), bytes, sha256: hash.digest('hex') };
}

function inside(path, root) {
  if (typeof path !== 'string' || typeof root !== 'string' || !isAbsolute(path) || !isAbsolute(root)) return false;
  const distance = relative(root, path);
  return distance !== '' && !distance.startsWith('..') && !isAbsolute(distance);
}

function closed(value, keys, label, errors) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    errors.push(`${label}-invalid`);
    return false;
  }
  let valid = true;
  for (const key of keys) if (!(key in value)) { errors.push(`${label}-missing-key:${key}`); valid = false; }
  for (const key of Object.keys(value)) if (!keys.includes(key)) { errors.push(`${label}-unknown-key:${key}`); valid = false; }
  return valid;
}

function deepEqual(left, right) { return canonicalJson(left) === canonicalJson(right); }
function validDigest(value) { return typeof value === 'string' && SHA256.test(value); }

function validTimestamp(value) {
  if (typeof value !== 'string') return false;
  const match = RFC3339.exec(value);
  const year = Number(match?.[1]);
  const month = Number(match?.[2]);
  const day = Number(match?.[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return Boolean(match) && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]
    && Number(match[4]) <= 23 && Number(match[5]) <= 59 && Number(match[6]) <= 59
    && Number(match[8] ?? 0) <= 23 && Number(match[9] ?? 0) <= 59 && !Number.isNaN(Date.parse(value));
}

function validateReviewer(value, label, errors) {
  if (!closed(value, ['id', 'role'], label, errors)) return;
  for (const key of ['id', 'role']) {
    const field = value[key];
    if (typeof field !== 'string' || field.trim() === '' || field !== field.trim() || /[\u0000-\u001f\u007f]/.test(field)) errors.push(`${label}-${key}-invalid`);
    else if (SECRET.test(field)) errors.push(`${label}-${key}-secret`);
  }
}

async function regular(path, label, errors) {
  try {
    const stat = await lstat(path);
    if (stat.isSymbolicLink() || !stat.isFile()) {
      errors.push(`${label}-not-regular`);
      return undefined;
    }
    return streamFile(path);
  } catch {
    errors.push(`${label}-missing`);
    return undefined;
  }
}

async function contained(path, root) {
  if (!inside(path, root)) return false;
  try {
    const [candidate, canonicalRoot] = await Promise.all([realpath(path), realpath(root)]);
    return inside(candidate, canonicalRoot);
  } catch { return false; }
}

async function compactFile(path, expectedName, label, context, errors) {
  const candidate = isAbsolute(path ?? '') ? path : resolve(context.repositoryRoot, path ?? '');
  const expected = resolve(context.productDirectory, 'evidence', expectedName);
  const file = await regular(candidate, label, errors);
  if (!file) return undefined;
  if (await realpath(candidate) !== await realpath(expected)) {
    errors.push(`${label}-git-path-invalid`);
    return undefined;
  }
  try { return { ...file, value: JSON.parse(file.raw.toString('utf8')) }; }
  catch { errors.push(`${label}-invalid-json`); return undefined; }
}

async function checkedCompactReference(reference, name, context, errors) {
  const label = `${name}-receipt`;
  if (reference === undefined) {
    errors.push(`${label}-missing`);
    return undefined;
  }
  if (!closed(reference, ['path', 'bytes', 'sha256'], label, errors)) return undefined;
  const file = await compactFile(reference.path, COMPACT_FILES[name], label, context, errors);
  if (!file) return undefined;
  if (reference.bytes !== file.bytes || reference.sha256 !== file.sha256) {
    errors.push(`${label}-tampered`);
    return undefined;
  }
  return file;
}

async function checkedRawReference(reference, label, packet, context, errors) {
  if (!closed(reference, ['path', 'bytes', 'sha256'], label, errors)) return undefined;
  if (typeof reference.path !== 'string' || !isAbsolute(reference.path)) {
    errors.push(`${label}-path-not-absolute`);
    return undefined;
  }
  const filename = basename(reference.path);
  if (SENSITIVE_RAW_PARENT.test(dirname(reference.path)) || SENSITIVE_RAW_FILENAME.test(filename) || (PROFILE_BEARING_FILENAME.test(filename) && !GENERATED_PROFILE_EVENT_FILENAME.test(filename))) {
    errors.push(`${label}-sensitive-path`);
    return undefined;
  }
  if (!(await contained(reference.path, packet.runRoot)) || !(await contained(reference.path, packet.externalRepoRoot))) {
    errors.push(`${label}-path-escape`);
    return undefined;
  }
  const canonicalPath = await realpath(reference.path);
  const canonicalRepository = await realpath(context.repositoryRoot);
  if (canonicalPath === canonicalRepository || inside(canonicalPath, canonicalRepository)) {
    errors.push(`${label}-inside-workspace`);
    return undefined;
  }
  const file = await regular(reference.path, label, errors);
  if (!file) return undefined;
  if (reference.bytes !== file.bytes || reference.sha256 !== file.sha256) errors.push(`${label}-tampered`);
  return file;
}

function exactNested(value, keys, expected, label, errors) {
  if (!closed(value, keys, label, errors)) return;
  if (!deepEqual(value, expected)) errors.push(`${label}-invalid`);
}

function expectedToolchainPath(executablePath) {
  if (typeof executablePath !== 'string' || basename(executablePath) !== 'Dunton') return undefined;
  const macos = dirname(executablePath), contents = dirname(macos), bundle = dirname(contents);
  if (basename(macos) !== 'MacOS' || basename(contents) !== 'Contents' || basename(bundle) !== 'Dunton.app') return undefined;
  return join(dirname(bundle), 'build-toolchain.json');
}

function validateAssertion(value, id, label, errors) {
  if (!Array.isArray(value) || value.length !== 1 || !closed(value[0], ['id', 'status'], `${label}-assertion`, errors) || value[0]?.id !== id) errors.push(`${label}-assertion-missing`);
  else if (value[0].status !== 'pass') errors.push(`${label}-assertion-not-pass`);
}

async function validateApplicationOrIdentity(name, receipt, applicationHash, contractHashes, packet, context, errors) {
  if (!receipt) return;
  const before = errors.length;
  const keys = ['schema', 'baseline', 'post_overlay_source_tree_sha256', 'product_contract_semantic_sha256', 'onboarding_contract_semantic_sha256', 'network_allowlist_contract_semantic_sha256', 'patch_set_sha256', 'asset_set_sha256', 'toolchain_evidence', 'executable', 'app_tree_manifest', 'assertions'];
  if (name === 'application') keys.push('application_input_bytes', 'application_input_bytes_sha256');
  if (name === 'identity-audit') keys.push('application_receipt_bytes_sha256', 'plist', 'profile', 'strings', 'policy', 'cleanup', 'signing');
  if (!closed(receipt.value, keys, `${name}-receipt`, errors)) {
    errors.push(`${name}-receipt-tampered`);
    return;
  }
  const value = receipt.value;
  if (value.schema !== `dunton-browser-${name}-receipt/v1`) errors.push(`${name}-receipt-schema-invalid`);
  if (!deepEqual(value.baseline, exactProduct.baseline)) errors.push(`${name}-receipt-baseline-mismatch`);
  for (const key of ['post_overlay_source_tree_sha256', 'patch_set_sha256', 'asset_set_sha256']) if (!validDigest(value[key])) errors.push(`${name}-receipt-${key}-invalid`);
  if (name === 'application' && (!Number.isSafeInteger(value.application_input_bytes) || value.application_input_bytes <= 0 || !validDigest(value.application_input_bytes_sha256))) errors.push('application-receipt-input-bytes-invalid');
  for (const [key, expected] of Object.entries(contractHashes)) if (value[key] !== expected) errors.push(`${name}-receipt-${key}-mismatch`);
  await checkedRawReference(value.executable, `${name}-executable`, packet, context, errors);
  await checkedRawReference(value.app_tree_manifest, `${name}-app-tree-manifest`, packet, context, errors);
  const toolchainFile=await checkedRawReference(value.toolchain_evidence,`${name}-toolchain-evidence`,packet,context,errors);
  if(value.toolchain_evidence?.path!==expectedToolchainPath(value.executable?.path))errors.push(`${name}-toolchain-evidence-path-invalid`);
  if(toolchainFile){if(((await lstat(value.toolchain_evidence.path)).mode&0o777)!==0o600)errors.push(`${name}-toolchain-evidence-mode-invalid`);let evidence;try{evidence=JSON.parse(toolchainFile.raw);}catch{errors.push(`${name}-toolchain-evidence-invalid`);}if(evidence){const evidenceKeys=['actool_path','mac_deployment_target','macos_sdk_version','schema','xcodebuild_version'];if(!toolchainFile.raw.equals(Buffer.from(`${canonicalJson(evidence)}\n`)))errors.push(`${name}-toolchain-evidence-bytes-invalid`);if(closed(evidence,evidenceKeys,`${name}-toolchain-evidence-payload`,errors)&&(evidence.schema!=='dunton-browser-toolchain-evidence/v1'||typeof evidence.xcodebuild_version!=='string'||!evidence.xcodebuild_version.trim()||evidence.xcodebuild_version.includes('\0')||typeof evidence.actool_path!=='string'||!evidence.actool_path.startsWith('/')||!/^\d+(?:\.\d+){1,2}$/.test(evidence.macos_sdk_version)||!/^\d+(?:\.\d+){1,2}$/.test(evidence.mac_deployment_target)))errors.push(`${name}-toolchain-evidence-invalid`);}}
  validateAssertion(value.assertions, name, name, errors);
  if (name === 'identity-audit') {
    if (value.application_receipt_bytes_sha256 !== applicationHash) errors.push('identity-audit-application-receipt-bytes-mismatch');
    exactNested(value.plist, ['bundle_identifier', 'bundle_name', 'executable_name'], { bundle_identifier: 'com.dunton.browser', bundle_name: 'Dunton Browser', executable_name: 'Dunton' }, 'identity-plist', errors);
    exactNested(value.profile, ['directory_name', 'baseline_profile_absent'], { directory_name: 'Dunton', baseline_profile_absent: true }, 'identity-profile', errors);
    exactNested(value.strings, ['forbidden_visible_markers_absent'], { forbidden_visible_markers_absent: true }, 'identity-strings', errors);
    exactNested(value.policy, ['privacy', 'terms', 'support', 'local_only'], { ...exactProduct.policy, local_only: true }, 'identity-policy', errors);
    exactNested(value.cleanup, ['temporary_profile_removed', 'browser_process_stopped'], { temporary_profile_removed: true, browser_process_stopped: true }, 'identity-cleanup', errors);
    exactNested(value.signing, ['status', 'blocker'], { status: 'deferred', blocker: 'issue-12' }, 'identity-signing', errors);
  }
  if (errors.length > before) errors.push(`${name}-receipt-tampered`);
}

async function validateWitnesses(value, packet, context, errors) {
  if (!closed(value, WITNESS_KEYS, 'capture-witnesses', errors)) return {};
  const hashes = {};
  for (const key of WITNESS_KEYS) {
    const file = await checkedRawReference(value[key], `capture-witness:${key}`, packet, context, errors);
    if (file) {
      hashes[key] = file.sha256;
      if (key === 'first-paint') validateFirstPaintWitness(file, errors);
    }
  }
  return hashes;
}

function validateFirstPaintWitness(file, errors) {
  let observed;
  try { observed = JSON.parse(file.raw); } catch { errors.push('capture-witness:first-paint-invalid'); return; }
  const firstPaint = observed?.result?.value;
  if (!closed(firstPaint, ['url', 'title', 'h1', 'text', 'actions', 'rendered'], 'capture-witness:first-paint', errors)) return;
  if (firstPaint.url !== 'chrome://setup/') errors.push('capture-witness:first-paint-url-invalid');
  if (firstPaint.title !== exactOnboarding.copy.heading) errors.push('capture-witness:first-paint-title-invalid');
  if (firstPaint.h1 !== exactOnboarding.copy.heading) errors.push('capture-witness:first-paint-heading-invalid');
  const expectedText = `${exactOnboarding.copy.heading}\n${exactOnboarding.copy.body}\n${exactOnboarding.copy.startBrowsing}\n${exactOnboarding.copy.dismiss}\nLearn how privacy works`;
  if (typeof firstPaint.text !== 'string' || firstPaint.text.replace(/\s+/g, ' ').trim() !== expectedText.replace(/\s+/g, ' ').trim()) errors.push('capture-witness:first-paint-text-invalid');
  if (!deepEqual(firstPaint.actions, [{ id: 'start-browsing', text: exactOnboarding.copy.startBrowsing }, { id: 'dismiss', text: exactOnboarding.copy.dismiss }])) errors.push('capture-witness:first-paint-actions-invalid');
  const rendered = firstPaint.rendered;
  if (!closed(rendered, ['fonts', 'colors', 'targets', 'focus', 'reducedMotion'], 'capture-witness:first-paint-rendered', errors)) return;
  if (!closed(rendered.fonts, ['body', 'heading', 'loaded'], 'capture-witness:first-paint-fonts', errors)) return;
  if (rendered.fonts.body !== '"IBM Plex Sans", system-ui, sans-serif') errors.push('capture-witness:first-paint-body-font-invalid');
  if (rendered.fonts.heading !== '"Bricolage Grotesque", "IBM Plex Sans", system-ui, sans-serif') errors.push('capture-witness:first-paint-heading-font-invalid');
  if (!closed(rendered.fonts.loaded, ['bricolageGrotesque', 'ibmPlexSans'], 'capture-witness:first-paint-font-load', errors)) return;
  if (!deepEqual(rendered.fonts.loaded, { bricolageGrotesque: true, ibmPlexSans: true })) errors.push('capture-witness:first-paint-font-load-invalid');
  if (!closed(rendered.colors, ['page', 'body'], 'capture-witness:first-paint-colors', errors)) return;
  if (rendered.colors.page !== 'rgb(255, 247, 236)') errors.push('capture-witness:first-paint-page-color-invalid');
  if (rendered.colors.body !== 'rgb(51, 41, 31)') errors.push('capture-witness:first-paint-body-color-invalid');
  if (!closed(rendered.targets, ['primary', 'secondary', 'link'], 'capture-witness:first-paint-targets', errors)) return;
  for (const target of ['primary', 'secondary', 'link']) {
    if (!closed(rendered.targets[target], ['width', 'height'], `capture-witness:first-paint-target:${target}`, errors) || !Number.isFinite(rendered.targets[target]?.width) || !Number.isFinite(rendered.targets[target]?.height) || rendered.targets[target].width < 28 || rendered.targets[target].height < 28) errors.push('capture-witness:first-paint-target-invalid');
  }
  if (!closed(rendered.focus, ['width', 'style', 'color', 'offset'], 'capture-witness:first-paint-focus', errors)) return;
  if (!deepEqual(rendered.focus, { width: '2px', style: 'solid', color: 'rgb(178, 51, 116)', offset: '2px' })) errors.push('capture-witness:first-paint-focus-invalid');
  if (!closed(rendered.reducedMotion, ['transitionDuration', 'transform'], 'capture-witness:first-paint-reduced-motion', errors)) return;
  if (!deepEqual(rendered.reducedMotion, { transitionDuration: '0.001s', transform: 'none' })) errors.push('capture-witness:first-paint-reduced-motion-invalid');
}

async function validateCapture(receipt, bindings, packet, context, errors) {
  if (!receipt) return { witnessHashes: {}, phases: {} };
  const before = errors.length;
  const value = receipt.value;
  if (!closed(value, ['schema', 'application_receipt_bytes_sha256', 'identity_audit_receipt_bytes_sha256', 'executable', 'app_tree_manifest', 'phases', 'witnesses', 'profile_cleanup', 'teardown', 'capture_status'], 'capture-receipt', errors)) {
    errors.push('capture-receipt-tampered');
    return { witnessHashes: {}, phases: {} };
  }
  if (value.schema !== 'dunton-browser-capture-receipt/v1') errors.push('capture-receipt-schema-invalid');
  if (value.application_receipt_bytes_sha256 !== bindings.application) errors.push('capture-application-receipt-bytes-mismatch');
  if (value.identity_audit_receipt_bytes_sha256 !== bindings.identity) errors.push('capture-identity-audit-receipt-bytes-mismatch');
  await checkedRawReference(value.executable, 'capture-executable', packet, context, errors);
  await checkedRawReference(value.app_tree_manifest, 'capture-app-tree-manifest', packet, context, errors);
  const phases = {};
  if (closed(value.phases, ['initial', 'same-profile-relaunch'], 'capture-phases', errors)) for (const phase of ['initial', 'same-profile-relaunch']) phases[phase] = await checkedRawReference(value.phases[phase], `capture-netlog:${phase}`, packet, context, errors);
  const witnessHashes = await validateWitnesses(value.witnesses, packet, context, errors);
  if (value.profile_cleanup !== 'absent') errors.push('capture-profile-cleanup-invalid');
  exactNested(value.teardown, ['browser_exited', 'owned_processes_absent', 'owned_listeners_closed'], { browser_exited: true, owned_processes_absent: true, owned_listeners_closed: true }, 'capture-teardown', errors);
  if (value.capture_status !== 'captured') errors.push('capture-status-invalid');
  if (errors.length > before) errors.push('capture-receipt-tampered');
  return { witnessHashes, phases };
}

async function validateNetwork(receipt, bindings, captureFacts, packet, context, errors) {
  if (!receipt) return;
  const before = errors.length;
  const value = receipt.value;
  if (!closed(value, ['schema', 'application_receipt_bytes_sha256', 'identity_audit_receipt_bytes_sha256', 'executable', 'app_tree_manifest', 'phase_netlog_sha256', 'destinations', 'us28_status', 'assertions'], 'network-receipt', errors)) {
    errors.push('network-receipt-tampered');
    return;
  }
  if (value.schema !== 'dunton-browser-network-receipt/v1') errors.push('network-receipt-schema-invalid');
  if (value.application_receipt_bytes_sha256 !== bindings.application) errors.push('network-application-receipt-bytes-mismatch');
  if (value.identity_audit_receipt_bytes_sha256 !== bindings.identity) errors.push('network-identity-audit-receipt-bytes-mismatch');
  await checkedRawReference(value.executable, 'network-executable', packet, context, errors);
  await checkedRawReference(value.app_tree_manifest, 'network-app-tree-manifest', packet, context, errors);
  if (closed(value.phase_netlog_sha256, ['initial', 'same-profile-relaunch'], 'network-phase-netlog-sha256', errors)) for (const phase of ['initial', 'same-profile-relaunch']) if (value.phase_netlog_sha256[phase] !== captureFacts.phases[phase]?.sha256) errors.push(`network-netlog-hash-mismatch:${phase}`);
  if (!Array.isArray(value.destinations)) errors.push('network-destinations-invalid');
  else {
    const replay = [];
    for (const phase of ['initial', 'same-profile-relaunch']) try { if (captureFacts.phases[phase]) replay.push(...analyzeNetLog(captureFacts.phases[phase].raw, phase)); } catch (error) { errors.push(`network-replay-invalid:${phase}:${error.message}`); }
    if (replay.length !== value.destinations.length) errors.push('network-replay-coverage-mismatch');
    const seen = new Set();
    for (const destination of value.destinations) {
      const uniqueness = `${destination?.phase}\0${destination?.destination}`;
      if (typeof destination?.destination !== 'string' || destination.destination.length === 0 || seen.has(uniqueness)) errors.push('network-observed-destinations-not-unique');
      else seen.add(uniqueness);
      await validateDestinationClassification(destination, captureFacts.phases[destination?.phase], packet, context, errors);
      const expected = replay.find((row) => row.phase === destination?.phase && row.destination === destination?.destination);
      if (!expected) errors.push('network-replay-row-missing');
      else {
        const { event, canonical_event, event_index, ...facts } = expected;
        const claimed = Object.fromEntries(Object.entries(destination).filter(([key]) => !['raw_event', 'raw_event_sha256'].includes(key)));
        if (canonicalJson(claimed) !== canonicalJson(facts)) errors.push('network-replay-row-mismatch');
      }
    }
  }
  if (value.us28_status !== 'pass') errors.push('network-us28-not-pass');
  validateAssertion(value.assertions, 'network', 'network', errors);
  if (errors.length > before) errors.push('network-receipt-tampered');
}

async function validateDestinationClassification(value, netlog, packet, context, errors) {
  if (!['initial', 'same-profile-relaunch'].includes(value?.phase)) errors.push('network-destination-phase-invalid');
  if (!closed(value?.source, ['type', 'id'], 'network-destination-source', errors) || typeof value?.source?.type !== 'string' || !Number.isSafeInteger(value?.source?.id)) errors.push('network-destination-source-invalid');
  let url;
  try { url = new URL(value?.destination); }
  catch { errors.push('network-destination-invalid'); return; }
  const hostname = url.hostname.toLowerCase();
  const rawEvent = await checkedRawReference(value?.raw_event, 'network-raw-event', packet, context, errors);
  let event;
  if (!validDigest(value?.raw_event_sha256) || rawEvent?.sha256 !== value.raw_event_sha256) errors.push('network-raw-event-digest-mismatch');
  if (rawEvent) { try { event = JSON.parse(rawEvent.raw); } catch { errors.push('network-raw-event-invalid-json'); } }
  if (event) {
    const provenance = netLogEventProvenance(netlog, rawEvent, event);
    if (!provenance.present) errors.push('network-raw-event-not-in-netlog'); else if (!provenance.canonical) errors.push('network-raw-event-bytes-not-canonical');
    if (netLogSourceName(netlog, event.source?.type) !== value.source.type || event.source?.id !== value.source.id) errors.push('network-raw-event-source-mismatch');
  }
  const common = ['phase', 'type', 'source', 'destination', 'classification', 'raw_event', 'raw_event_sha256'];
  const loopback = exactNetworkAllowlist.rules.loopbackTestFixture.hosts.includes(hostname) || hostname === '[::1]';
  const userNavigation = value.classification === 'user-navigation';
  if (loopback) {
    if (!closed(value, common, 'network-destination', errors)) return;
    if (value.classification !== 'loopback-test-fixture') errors.push('network-destination-classification-invalid');
    return;
  }
  if (userNavigation) {
    if (!closed(value, common, 'network-destination', errors)) return;
    if (value.classification !== 'user-navigation') errors.push('network-destination-classification-invalid');
    return;
  }
  if (value.classification !== 'certificate-or-revocation') errors.push('network-destination-classification-invalid');
  if (!closed(value, [...common, 'observed_hostname_or_ip', 'purpose'], 'network-destination', errors)) return;
  if (typeof value.observed_hostname_or_ip !== 'string' || value.observed_hostname_or_ip === '' || value.observed_hostname_or_ip.includes('*') || value.observed_hostname_or_ip.toLowerCase() !== hostname) errors.push('network-certificate-observed-host-invalid');
  if (!exactNetworkAllowlist.rules.certificateOrRevocation.purposes.includes(value.purpose)) errors.push('network-certificate-purpose-invalid');
  if (!validDigest(value.raw_event_sha256)) errors.push('network-certificate-raw-event-digest-invalid');
  if (rawEvent) {
    if (value.raw_event_sha256 !== rawEvent.sha256) errors.push('network-certificate-raw-event-digest-mismatch');
    let event;
    try { event = JSON.parse(rawEvent.raw.toString('utf8')); }
    catch { errors.push('network-certificate-raw-event-invalid-json'); }
    if (event) {
      if (netLogEventHost(event) !== hostname) errors.push('network-certificate-raw-event-host-mismatch');
      if (netLogEventPurpose(event, netlog) !== value.purpose) errors.push('network-certificate-raw-event-purpose-mismatch');
      const provenance = netLogEventProvenance(netlog, rawEvent, event);
      if (!provenance.present) errors.push('network-certificate-raw-event-not-in-netlog');
      else if (!provenance.canonical) errors.push('network-certificate-raw-event-bytes-not-canonical');
    }
  }
}

function netLogSourceName(netlog, id) {
  try { const constants = JSON.parse(netlog.raw).constants?.logSourceType ?? {}; return constants[id] ?? Object.entries(constants).find(([, value]) => value === id)?.[0]; }
  catch { return undefined; }
}

function netLogEventProvenance(netlog, rawEvent, event) {
  if (!netlog) return { present: false, canonical: false };
  let captured;
  try { captured = JSON.parse(netlog.raw.toString('utf8')); }
  catch { return { present: false, canonical: false }; }
  if (!Array.isArray(captured?.events)) return { present: false, canonical: false };
  const matches = captured.events.filter((candidate) => canonicalJson(candidate) === canonicalJson(event));
  if (matches.length !== 1) return { present: false, canonical: false };
  return {
    present: true,
    canonical: rawEvent.raw.equals(Buffer.from(canonicalJson(matches[0]))),
  };
}

function netLogEventHost(event) {
  const params = event?.params;
  if (!params || typeof params !== 'object' || Array.isArray(params)) return undefined;
  if (typeof params.url === 'string') {
    try { return new URL(params.url).hostname.toLowerCase(); }
    catch { return undefined; }
  }
  for (const key of ['host', 'hostname', 'ip_address']) {
    if (typeof params[key] === 'string' && params[key] !== '') return params[key].toLowerCase();
  }
  return undefined;
}

function netLogEventPurpose(event, netlog) {
  let type = event?.type;
  if (Number.isSafeInteger(type)) { try { const value = JSON.parse(netlog.raw); const constants = value.constants?.logEventTypes ?? {}; type = constants[type] ?? Object.entries(constants).find(([, id]) => id === type)?.[0]; } catch { return undefined; } }
  if (typeof type !== 'string') return undefined;
  type = type.toUpperCase();
  if (type.includes('OCSP') || type.includes('CRL') || type.includes('REVOCATION')) return 'revocation';
  if (type.includes('CERT_VERIFIER') || type.includes('CERT_VERIFY') || type.includes('CERTIFICATE')) return 'certificate';
  return undefined;
}

function validateReviewFacts(value, label, errors) {
  const keys = ['schema', 'application_receipt_bytes_sha256', 'identity_audit_bytes_sha256', 'capture_receipt_bytes_sha256', 'witness_bytes_sha256', 'assertions', 'reviewed_at', 'reviewer'];
  if (!closed(value, keys, label, errors)) return;
  if (value.schema !== 'dunton-onboarding-review-input/v1') errors.push(`${label}-schema-invalid`);
  for (const key of ['application_receipt_bytes_sha256', 'identity_audit_bytes_sha256', 'capture_receipt_bytes_sha256']) if (!validDigest(value[key])) errors.push(`${label}-${key}-invalid`);
  if (closed(value.witness_bytes_sha256, WITNESS_KEYS, `${label}-witnesses`, errors)) for (const key of WITNESS_KEYS) if (!validDigest(value.witness_bytes_sha256[key])) errors.push(`${label}-witness:${key}-invalid`);
  if (closed(value.assertions, WITNESS_KEYS, `${label}-assertions`, errors)) {
    for (const key of WITNESS_KEYS) if (value.assertions[key] !== 'pass') errors.push(`${label}-assertion-not-pass:${key}`);
  }
  if (!validTimestamp(value.reviewed_at)) errors.push(`${label}-reviewed-at-invalid`);
  validateReviewer(value.reviewer, `${label}-reviewer`, errors);
}

function validateReview(receipt, input, references, captureFacts, errors) {
  if (!receipt || !input) return;
  const before = errors.length;
  const value = receipt.value;
  const keys = ['schema', 'input_receipt_bytes_sha256', 'application_receipt_bytes_sha256', 'identity_audit_bytes_sha256', 'capture_receipt_bytes_sha256', 'witness_bytes_sha256', 'assertions', 'reviewed_at', 'reviewer', 'US-02'];
  if (!closed(value, keys, 'onboarding-review-receipt', errors)) {
    errors.push('onboarding-review-receipt-tampered');
    return;
  }
  if (value.schema !== 'dunton-onboarding-review-receipt/v1') errors.push('onboarding-review-receipt-schema-invalid');
  if (value.input_receipt_bytes_sha256 !== input.sha256) errors.push('onboarding-review-input-receipt-bytes-mismatch');
  const { schema: _inputSchema, ...inputFacts } = input.value;
  const { schema: _outputSchema, input_receipt_bytes_sha256: _inputHash, 'US-02': _us02, ...outputFacts } = value;
  if (!deepEqual(outputFacts, inputFacts)) errors.push('onboarding-review-input-facts-mismatch');
  if (value.application_receipt_bytes_sha256 !== references.application?.sha256) errors.push('onboarding-review-application-receipt-bytes-mismatch');
  if (value.identity_audit_bytes_sha256 !== references['identity-audit']?.sha256) errors.push('onboarding-review-identity-audit-receipt-bytes-mismatch');
  if (value.capture_receipt_bytes_sha256 !== references.capture?.sha256) errors.push('onboarding-review-capture-receipt-bytes-mismatch');
  if (closed(value.witness_bytes_sha256, WITNESS_KEYS, 'onboarding-review-witnesses', errors)) for (const key of WITNESS_KEYS) if (value.witness_bytes_sha256[key] !== captureFacts.witnessHashes[key]) errors.push(`onboarding-review-witness-bytes-mismatch:${key}`);
  if (closed(value.assertions, WITNESS_KEYS, 'onboarding-review-assertions', errors) && WITNESS_KEYS.some((key) => value.assertions[key] !== 'pass')) errors.push('onboarding-review-assertions-not-pass');
  if (!validTimestamp(value.reviewed_at)) errors.push('onboarding-review-reviewed-at-invalid');
  validateReviewer(value.reviewer, 'onboarding-review-reviewer', errors);
  if (value['US-02'] !== 'satisfied') errors.push('onboarding-review-us02-invalid');
  if (errors.length > before) errors.push('onboarding-review-receipt-tampered');
}

function sameArtifact(left, right) { return Boolean(left && right && left.path === right.path && left.bytes === right.bytes && left.sha256 === right.sha256); }

function validateCrossBindings(references, errors) {
  const application = references.application?.value;
  const identity = references['identity-audit']?.value;
  if (application && identity) {
    for (const key of ['baseline', 'post_overlay_source_tree_sha256', 'product_contract_semantic_sha256', 'onboarding_contract_semantic_sha256', 'network_allowlist_contract_semantic_sha256', 'patch_set_sha256', 'asset_set_sha256', 'toolchain_evidence']) if (!deepEqual(application[key], identity[key])) errors.push('identity-audit-receipt-tampered');
  }
  for (const name of ['identity-audit', 'capture', 'network']) {
    const value = references[name]?.value;
    if (application && value && !sameArtifact(application.executable, value.executable)) errors.push('receipt-executable-mismatch');
    if (application && value && !sameArtifact(application.app_tree_manifest, value.app_tree_manifest)) errors.push('receipt-app-tree-manifest-mismatch');
  }
}

function containsSensitive(value) {
  if (typeof value === 'string') return SENSITIVE_VALUE.test(value);
  if (Array.isArray(value)) return value.some(containsSensitive);
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(([key, nested]) => SENSITIVE_KEY.test(key) || containsSensitive(nested));
}

export async function validateProductContracts(productDirectory = PRODUCT_DIRECTORY) {
  const errors = [];
  const markPath = resolve(productDirectory, '../../../docs/design-system/assets/brand/mark-dunton.svg');
  const mark = await regular(markPath, 'canonical-mark-source', errors);
  if (mark && mark.sha256 !== MARK_HASH) errors.push('canonical-mark-source-hash-mismatch');
  for (const [file, expected] of Object.entries({ 'product.json': exactProduct, 'onboarding.json': exactOnboarding, 'network-allowlist.json': exactNetworkAllowlist })) {
    try {
      if (!deepEqual(JSON.parse(await readFile(resolve(productDirectory, 'contract', file), 'utf8')), expected)) errors.push(`contract-${file}-invalid`);
    } catch { errors.push(`contract-${file}-missing-or-invalid`); }
  }
  return [...new Set(errors)].sort();
}

export async function validateEvidence(packet, options = {}) {
  const context = {
    productDirectory: resolve(options.productDirectory ?? PRODUCT_DIRECTORY),
    repositoryRoot: resolve(options.repositoryRoot ?? WORKSPACE_REPOSITORY),
  };
  const errors = await validateProductContracts(context.productDirectory);
  if (!closed(packet, ['schema', 'runRoot', 'externalRepoRoot', 'applicationReceipt', 'identityAuditReceipt', 'captureReceipt', 'networkReceipt', 'onboardingReviewReceipt'], 'evidence', errors)) {
    for (const [key, name] of Object.entries({ applicationReceipt: 'application', identityAuditReceipt: 'identity-audit', captureReceipt: 'capture', networkReceipt: 'network', onboardingReviewReceipt: 'onboarding-review' })) {
      if (packet?.[key] === undefined) errors.push(`${name}-receipt-missing`);
    }
    return blocked(errors);
  }
  if (packet?.schema !== 'dunton-browser-evidence/v1') errors.push('evidence-schema-invalid');
  await validateRoots(packet ?? {}, context, errors);
  if (containsSensitive(packet)) errors.push('compact-evidence-sensitive-data');
  const references = {
    application: await checkedCompactReference(packet?.applicationReceipt, 'application', context, errors),
    'identity-audit': await checkedCompactReference(packet?.identityAuditReceipt, 'identity-audit', context, errors),
    capture: await checkedCompactReference(packet?.captureReceipt, 'capture', context, errors),
    network: await checkedCompactReference(packet?.networkReceipt, 'network', context, errors),
    'onboarding-review': await checkedCompactReference(packet?.onboardingReviewReceipt, 'onboarding-review', context, errors),
  };
  const input = await compactFile(resolve(context.productDirectory, 'evidence', 'onboarding-review-input.json'), 'onboarding-review-input.json', 'onboarding-review-input', context, errors);
  if ([...Object.values(references), input].some((file) => file && containsSensitive(file.value))) errors.push('compact-evidence-sensitive-data');
  if (input) validateReviewFacts(input.value, 'onboarding-review-input', errors);
  const contractHashes = {
    product_contract_semantic_sha256: sha256(Buffer.from(canonicalJson(exactProduct))),
    onboarding_contract_semantic_sha256: sha256(Buffer.from(canonicalJson(exactOnboarding))),
    network_allowlist_contract_semantic_sha256: sha256(Buffer.from(canonicalJson(exactNetworkAllowlist))),
  };
  await validateApplicationOrIdentity('application', references.application, undefined, contractHashes, packet, context, errors);
  await validateApplicationOrIdentity('identity-audit', references['identity-audit'], references.application?.sha256, contractHashes, packet, context, errors);
  const bindings = { application: references.application?.sha256, identity: references['identity-audit']?.sha256 };
  const captureFacts = await validateCapture(references.capture, bindings, packet, context, errors);
  await validateNetwork(references.network, bindings, captureFacts, packet, context, errors);
  validateCrossBindings(references, errors);
  validateReview(references['onboarding-review'], input, references, captureFacts, errors);
  return blocked(errors);
}

async function validateRoots(packet, context, errors) {
  if (typeof packet.runRoot !== 'string' || !isAbsolute(packet.runRoot)) errors.push('run-root-not-absolute');
  else {
    try {
      const stat = await lstat(packet.runRoot);
      if (stat.isSymbolicLink() || !stat.isDirectory()) errors.push('run-root-not-directory');
      const [runRoot, repository] = await Promise.all([realpath(packet.runRoot), realpath(context.repositoryRoot)]);
      if (runRoot === repository || inside(runRoot, repository)) errors.push('run-root-inside-workspace');
    } catch { errors.push('run-root-not-directory'); }
  }
  if (typeof packet.externalRepoRoot !== 'string' || !isAbsolute(packet.externalRepoRoot)) errors.push('external-repo-root-invalid');
  else {
    if (!(await contained(packet.externalRepoRoot, packet.runRoot))) errors.push('external-repo-root-invalid');
    try {
      const stat = await lstat(packet.externalRepoRoot);
      if (stat.isSymbolicLink() || !stat.isDirectory()) errors.push('external-repo-root-not-directory');
      const [externalRoot, repository] = await Promise.all([realpath(packet.externalRepoRoot), realpath(context.repositoryRoot)]);
      if (externalRoot === repository || inside(externalRoot, repository)) errors.push('external-repo-root-inside-workspace');
    } catch { errors.push('external-repo-root-not-directory'); }
  }
}

function blocked(errors) {
  const blockers = [...new Set(errors)].sort();
  if (blockers.length === 0) return { verdict: 'BOUNDED-PASS', us01: 'pending-signing', us02: 'satisfied', us28: 'satisfied', downstream_status: 'BLOCKED', blockers: ['US-01-signing-identity-pending-issue-12'] };
  return { verdict: 'BLOCKED', us01: 'pending-signing', us02: 'blocked', us28: 'blocked', downstream_status: 'BLOCKED', blockers };
}

function parseCli(arguments_) {
  const output = arguments_.at(-2) === '--output' ? resolve(arguments_.at(-1)) : undefined;
  const values = output ? arguments_.slice(0, -2) : arguments_;
  let input, options = {};
  if (values.length === 1) [input] = values;
  else if (values.length === 5 && values[0] === '--product-directory' && values[2] === '--repository-root') { options = { productDirectory: values[1], repositoryRoot: values[3] }; input = values[4]; }
  if (!input || output && output !== resolve(options.productDirectory ?? PRODUCT_DIRECTORY, 'evidence', 'verdict.json')) return {};
  return { input, options, output };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const { input, options = {}, output } = parseCli(process.argv.slice(2));
  if (!input) {
    process.stderr.write('usage: node validate-evidence.mjs /absolute/evidence-packet.json [--output apps/browser/product/evidence/verdict.json]\n');
    process.exitCode = 2;
  } else {
    if (output) { try { await lstat(output); process.stderr.write('verdict-output-exists\n'); process.exitCode = 1; } catch (error) { if (error.code !== 'ENOENT') throw error; } }
    if (process.exitCode) process.exitCode = 1;
    else {
    const errors = [];
    const file = isAbsolute(input) ? await regular(input, 'operator-input', errors) : undefined;
    if (!isAbsolute(input)) errors.push('operator-input-path-not-absolute');
    let packet;
    try { packet = file && JSON.parse(file.raw.toString('utf8')); }
    catch { errors.push('operator-input-invalid-json'); }
    const result = errors.length ? blocked(errors) : await validateEvidence(packet, options);
    process.stdout.write(`${JSON.stringify(result)}\n`);
    if (output && result.verdict === 'BOUNDED-PASS') await writeFile(output, `${canonicalJson(result)}\n`, { flag: 'wx' });
    process.exitCode = result.verdict === 'BOUNDED-PASS' ? 0 : 1;
    }
  }
}
