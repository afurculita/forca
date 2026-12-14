import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { lstat, readdir, readlink } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const plainObject = (value) => value !== null && typeof value === 'object' &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

export function canonicalJson(value) {
  const seen = new Set();
  const encode = (item) => {
    if (item === null || typeof item === 'string' || typeof item === 'boolean') return JSON.stringify(item);
    if (typeof item === 'number') {
      if (!Number.isFinite(item)) throw new TypeError('canonicalJson does not support non-finite numbers');
      return JSON.stringify(item);
    }
    if (Array.isArray(item)) {
      for (let index = 0; index < item.length; index += 1) if (!Object.hasOwn(item, index)) throw new TypeError('canonicalJson does not support sparse arrays');
      if (Object.keys(item).some((key) => !/^(?:0|[1-9]\d*)$/.test(key) || Number(key) >= item.length)) throw new TypeError('canonicalJson does not support array properties');
      if (seen.has(item)) throw new TypeError('canonicalJson does not support cyclic values');
      seen.add(item); const result = `[${item.map(encode).join(',')}]`; seen.delete(item); return result;
    }
    if (plainObject(item)) {
      if (seen.has(item)) throw new TypeError('canonicalJson does not support cyclic values');
      seen.add(item);
      const result = `{${Object.keys(item).sort().map((key) => `${JSON.stringify(key)}:${encode(item[key])}`).join(',')}}`;
      seen.delete(item); return result;
    }
    throw new TypeError('canonicalJson supports only JSON values');
  };
  return encode(value);
}

export function assertClosed(value, keys, label) {
  if (!plainObject(value)) throw new TypeError(`${label} must be a plain record`);
  const expected = [...keys].sort();
  const actual = Object.keys(value).sort();
  if (expected.length !== actual.length || expected.some((key, index) => key !== actual[index])) {
    throw new Error(`${label} must have exactly keys: ${expected.join(', ')}`);
  }
}

export async function sha256File(path) {
  return await new Promise((resolveHash, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(path);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.once('error', reject);
    stream.once('end', () => resolveHash(hash.digest('hex')));
  });
}

const safeRoot = async (root) => {
  const absolute = resolve(root);
  const stat = await lstat(absolute);
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('tree root must be a real directory');
  return absolute;
};

export async function treeManifest(root) {
  const absolute = await safeRoot(root);
  const entries = [];
  const walk = async (directory) => {
    for (const entry of (await readdir(directory)).sort()) {
      const path = join(directory, entry); const stat = await lstat(path);
      const name = relative(absolute, path).split(sep).join('/');
      const mode = stat.mode & 0o777;
      if (stat.isSymbolicLink()) entries.push({ path: name, type: 'symlink', target: await readlink(path), mode });
      else if (stat.isDirectory()) { entries.push({ path: name, type: 'directory', mode }); await walk(path); }
      else if (stat.isFile()) entries.push({ path: name, type: 'file', mode, size: stat.size, sha256: await sha256File(path) });
      else throw new Error(`tree contains unsupported entry: ${name}`);
    }
  };
  await walk(absolute);
  return entries.sort((left, right) => left.path.localeCompare(right.path));
}

export function parsePs(text) {
  const rows = String(text).split(/\r?\n/).filter(Boolean);
  return rows.map((row, index) => {
    const fields = row.trim().match(/^(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(.+)$/);
    if (!fields) throw new Error(`malformed ps row ${index + 1}`);
    const [, pid, ppid, pgid, sid, start, executable, command] = fields;
    const parseId = (input) => {
      if (!/^\d+$/.test(input) || !Number.isSafeInteger(Number(input))) throw new Error(`malformed ps row ${index + 1}`);
      return Number(input);
    };
    if (!start || !executable.startsWith('/')) throw new Error(`malformed ps row ${index + 1}`);
    return { pid: parseId(pid), ppid: parseId(ppid), pgid: parseId(pgid), sid: parseId(sid), start, executable, command };
  });
}

export function ownedProcessRows(rows, rootIdentity) {
  const byPid = new Map(rows.map((row) => [row.pid, row]));
  const root = byPid.get(rootIdentity.pid);
  const identityKeys = ['pid', 'start', 'executable', 'executableRealpath', 'executableSha256', 'ppid', 'pgid', 'sid'];
  if (!root || identityKeys.some((key) => rootIdentity[key] === undefined) || ['pid', 'start', 'executable', 'ppid', 'pgid', 'sid'].some((key) => rootIdentity[key] !== root[key])) throw new Error('root process is missing or reused');
  const owned = new Set([rootIdentity.pid]);
  let changed = true;
  while (changed) { changed = false; for (const row of rows) if (!owned.has(row.pid) && owned.has(row.ppid)) { owned.add(row.pid); changed = true; } }
  return rows.filter((row) => owned.has(row.pid)).sort((a, b) => a.pid - b.pid);
}

export function assertProcessIdentity(expected, observed) {
  for (const key of ['pid', 'start', 'executable', 'executableRealpath', 'executableSha256', 'ppid', 'pgid', 'sid']) {
    if (!(key in expected) || !(key in observed) || expected[key] === undefined || observed[key] === undefined) throw new Error(`process identity invalid: ${key}`);
    if (expected[key] !== observed[key]) throw new Error(`process identity mismatch: ${key}`);
  }
}

export function forbiddenMatches(values, markers) {
  const normalized = markers.map((marker) => String(marker).toLowerCase()).sort();
  return [...new Set(values.flatMap((value) => normalized.filter((marker) => String(value).toLowerCase().includes(marker))))].sort();
}

export async function connectCdp(webSocketUrl, receiveEvent = () => {}) {
  const socket = new WebSocket(webSocketUrl);
  const pending = new Map(); let nextId = 1; let closed = false;
  const fail = (error) => { for (const { reject, timer } of pending.values()) { clearTimeout(timer); reject(error); } pending.clear(); };
  await new Promise((resolveOpen, rejectOpen) => {
    const timer = setTimeout(() => { closed = true; socket.close(); rejectOpen(new Error('CDP connection timed out')); }, 5_000);
    socket.addEventListener('open', () => { clearTimeout(timer); resolveOpen(); }, { once: true });
    socket.addEventListener('error', () => { clearTimeout(timer); closed = true; rejectOpen(new Error('CDP connection failed')); }, { once: true });
  });
  socket.addEventListener('message', ({ data }) => { let message; try { message = JSON.parse(data); } catch { return; } const request = pending.get(message.id); if (!request) { if (typeof message.method === 'string') receiveEvent(message); return; } pending.delete(message.id); clearTimeout(request.timer); message.error ? request.reject(new Error(`CDP error ${message.error.code}: ${message.error.message}`)) : request.resolve(message.result); });
  const closeError = () => new Error('CDP connection closed');
  socket.addEventListener('error', () => { closed = true; fail(closeError()); socket.close(); });
  socket.addEventListener('close', () => { closed = true; fail(closeError()); }, { once: true });
  return { request(method, params = {}, timeoutMs = 5_000) { if (closed) return Promise.reject(closeError()); const id = nextId++; return new Promise((resolveRequest, rejectRequest) => { const timer = setTimeout(() => { pending.delete(id); rejectRequest(Object.assign(new Error(`CDP request timed out: ${method}`), { code: 'CDP_REQUEST_TIMEOUT' })); }, timeoutMs); pending.set(id, { resolve: resolveRequest, reject: rejectRequest, timer }); try { socket.send(JSON.stringify({ id, method, params })); } catch { pending.delete(id); clearTimeout(timer); rejectRequest(closeError()); } }); }, close() { if (!closed) { closed = true; fail(closeError()); socket.close(); } } };
}

const nativeHelper = join(dirname(fileURLToPath(import.meta.url)), 'native', '.build', 'archive-helper');
const splitPath = (path) => { const absolute = resolve(path); return [dirname(absolute), basename(absolute)]; };
const runArchiveHelper = async (arguments_) => {
  const { code, stdout, stderr } = await new Promise((resolveRun, rejectRun) => {
    const child = spawn(nativeHelper, arguments_, { stdio: ['ignore', 'pipe', 'pipe'] }); let stdout = ''; let stderr = '';
    child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { stdout += chunk; if (stdout.length > 16 * 1024 * 1024) child.kill(); });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.once('error', rejectRun); child.once('close', (code) => resolveRun({ code, stdout, stderr }));
  }).catch((error) => { if (error?.code === 'ENOENT') throw new Error('native archive helper is not built; run `bun run build-native.mjs`'); throw error; });
  if (code !== 0) throw new Error(stderr.trim() || 'native archive helper failed');
  return JSON.parse(stdout);
};

export async function createArchive(sourceDirectory, temporaryArchive) {
  const [sourceParent, sourceLeaf] = splitPath(sourceDirectory);
  const [archiveParent, archiveLeaf] = splitPath(temporaryArchive);
  return await runArchiveHelper(['create', sourceParent, sourceLeaf, archiveParent, archiveLeaf]);
}

export async function verifyArchive(archivePath, expectedSha256, extractionRoot) {
  const [archiveParent, archiveLeaf] = splitPath(archivePath);
  const [destinationParent, destinationLeaf] = splitPath(extractionRoot);
  return await runArchiveHelper(['verify', archiveParent, archiveLeaf, expectedSha256, destinationParent, destinationLeaf]);
}
