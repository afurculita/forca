import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const NAMES = ['first-paint', 'local-policy-pages', 'dismissal-relaunch', 'keyboard-focus', 'browse-without-account'];
const KEYS = ['schema', 'application_receipt_bytes_sha256', 'identity_audit_bytes_sha256', 'capture_receipt_bytes_sha256', 'witness_bytes_sha256', 'assertions', 'reviewed_at', 'reviewer'];
const CLI = ['input', 'capture-evidence', 'application-evidence', 'identity-evidence', 'output'];
const DIGEST = /^[0-9a-f]{64}$/;
const SECRET = /(?:secret|password|credential|api[-_ ]?key|private[-_ ]?key|bearer\s|token)/i;

function closed(value, keys, label) { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${label}-invalid`); for (const key of keys) if (!(key in value)) throw new Error(`${label}-missing-key:${key}`); for (const key of Object.keys(value)) if (!keys.includes(key)) throw new Error(`${label}-unknown-key:${key}`); }
function digest(value, label) { if (typeof value !== 'string' || !DIGEST.test(value)) throw new Error(`${label}-invalid`); }
function parse(args) { if (args.length !== CLI.length * 2) throw new Error('review-arguments-invalid'); const out = {}; for (let index = 0; index < args.length; index += 2) { const key = args[index]?.slice(2); if (!args[index]?.startsWith('--') || !CLI.includes(key) || key in out || !args[index + 1]) throw new Error('review-arguments-invalid'); out[key] = resolve(args[index + 1]); } return out; }
async function file(path, label) { let stat; try { stat = await lstat(path); } catch { throw new Error(`${label}-missing`); } if (stat.isSymbolicLink() || !stat.isFile()) throw new Error(`${label}-not-regular`); const hash = createHash('sha256'), chunks = []; let bytes = 0; for await (const chunk of createReadStream(path, { highWaterMark: 64 * 1024 })) { hash.update(chunk); chunks.push(chunk); bytes += chunk.length; } return { raw: Buffer.concat(chunks), bytes, sha256: hash.digest('hex') }; }
function json(value, label) { try { return JSON.parse(value.raw); } catch { throw new Error(`${label}-invalid-json`); } }
function timestamp(value) { const match = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-](\d{2}):(\d{2}))$/.exec(value); const year = Number(match?.[1]), month = Number(match?.[2]), day = Number(match?.[3]), leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0), days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; if (!match || month < 1 || month > 12 || day < 1 || day > days[month - 1] || Number(match[4]) > 23 || Number(match[5]) > 59 || Number(match[6]) > 59 || Number(match[7] ?? 0) > 23 || Number(match[8] ?? 0) > 59 || Number.isNaN(Date.parse(value))) throw new Error('reviewed-at-invalid'); }

export async function recordOnboardingReview(input) {
  const [inputFile, captureFile, applicationFile, identityFile] = await Promise.all([file(input.input, 'review-input'), file(input.captureEvidence, 'capture-receipt'), file(input.applicationEvidence, 'application-receipt'), file(input.identityEvidence, 'identity-audit-receipt')]);
  const review = json(inputFile, 'review-input'), capture = json(captureFile, 'capture-receipt'); closed(review, KEYS, 'review-input');
  if (review.schema !== 'dunton-onboarding-review-input/v1') throw new Error('review-input-schema-invalid');
  for (const [key, current, label] of [['application_receipt_bytes_sha256', applicationFile.sha256, 'application'], ['identity_audit_bytes_sha256', identityFile.sha256, 'identity'], ['capture_receipt_bytes_sha256', captureFile.sha256, 'capture']]) { digest(review[key], `review-input-${label}-hash`); if (review[key] !== current) throw new Error(`review-input-${label}-hash-mismatch`); }
  closed(review.witness_bytes_sha256, NAMES, 'review-input-witnesses'); closed(review.assertions, NAMES, 'review-input-assertions'); closed(review.reviewer, ['id', 'role'], 'reviewer'); timestamp(review.reviewed_at);
  for (const key of ['id', 'role']) { if (typeof review.reviewer[key] !== 'string' || review.reviewer[key].trim() === '' || review.reviewer[key] !== review.reviewer[key].trim()) throw new Error(`reviewer-${key}-invalid`); if (SECRET.test(review.reviewer[key])) throw new Error(`reviewer-${key}-secret`); }
  for (const name of NAMES) { digest(review.witness_bytes_sha256[name], `review-input-witness:${name}`); if (!['pass', 'fail'].includes(review.assertions[name])) throw new Error(`review-input-assertion-invalid:${name}`); }
  if (NAMES.some((name) => review.assertions[name] !== 'pass')) throw new Error('review-input-assertions-not-pass');
  closed(capture.witnesses, NAMES, 'capture-witnesses');
  for (const name of NAMES) { const reference = capture.witnesses[name]; closed(reference, ['path', 'bytes', 'sha256'], `capture-witness:${name}`); const witness = await file(reference.path, `capture-witness:${name}`); if (reference.bytes !== witness.bytes || reference.sha256 !== witness.sha256 || review.witness_bytes_sha256[name] !== witness.sha256) throw new Error(`review-input-witness-hash-mismatch:${name}`); }
  const receipt = { schema: 'dunton-onboarding-review-receipt/v1', input_receipt_bytes_sha256: inputFile.sha256, application_receipt_bytes_sha256: review.application_receipt_bytes_sha256, identity_audit_bytes_sha256: review.identity_audit_bytes_sha256, capture_receipt_bytes_sha256: review.capture_receipt_bytes_sha256, witness_bytes_sha256: review.witness_bytes_sha256, assertions: review.assertions, reviewed_at: review.reviewed_at, reviewer: review.reviewer, 'US-02': 'satisfied' };
  await writeFile(input.output, `${JSON.stringify(receipt)}\n`, { flag: 'wx' }); return receipt;
}

if (process.argv[1] === import.meta.filename) { try { const options = parse(process.argv.slice(2)); const receipt = await recordOnboardingReview({ input: options.input, captureEvidence: options['capture-evidence'], applicationEvidence: options['application-evidence'], identityEvidence: options['identity-evidence'], output: options.output }); process.stdout.write(`${JSON.stringify(receipt)}\n`); } catch (error) { process.stderr.write(`${error.code === 'EEXIST' ? 'review-output-exists' : error.message}\n`); process.exitCode = error.message === 'review-arguments-invalid' ? 2 : 1; } }
