import { chmod, lstat, mkdtemp, mkdir, readFile, symlink, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { describe, expect, test } from 'bun:test';
import {
  assertClosed, assertProcessIdentity, canonicalJson, forbiddenMatches,
  connectCdp, createArchive, ownedProcessRows, parsePs, sha256File, treeManifest, verifyArchive,
} from '../lib.mjs';
import * as browsePrimitives from '../lib.mjs';

const setTarOctal = (header, offset, width, value) => {
  header.write(`${value.toString(8).padStart(width - 1, '0')}\0`, offset, width, 'ascii');
};
const refreshTarChecksum = (header) => {
  header.fill(0x20, 148, 156);
  setTarOctal(header, 148, 8, header.reduce((sum, byte) => sum + byte, 0));
};

describe('browse primitives', () => {
  test('keeps the browse primitive API closed to eleven exports', () => {
    expect(Object.keys(browsePrimitives).sort()).toEqual([
      'assertClosed', 'assertProcessIdentity', 'canonicalJson', 'connectCdp', 'createArchive',
      'forbiddenMatches', 'ownedProcessRows', 'parsePs', 'sha256File', 'treeManifest', 'verifyArchive',
    ]);
  });

  test('canonicalJson sorts object keys deterministically', () => {
    expect(canonicalJson({ z: [true, null], a: { y: 2, b: 'x' } })).toBe(
      '{"a":{"b":"x","y":2},"z":[true,null]}',
    );
  });

  test('canonicalJson rejects unsupported and cyclic values', () => {
    const cyclic = {}; cyclic.self = cyclic;
    expect(() => canonicalJson(new Date())).toThrow('canonicalJson supports only JSON values');
    expect(() => canonicalJson(cyclic)).toThrow('canonicalJson does not support cyclic values');
    expect(() => canonicalJson(Array(1))).toThrow('canonicalJson does not support sparse arrays');
    expect(() => canonicalJson([Array(2)])).toThrow('canonicalJson does not support sparse arrays');
    const sparseExtra = Array(1); sparseExtra.extra = true;
    expect(() => canonicalJson(sparseExtra)).toThrow('canonicalJson does not support sparse arrays');
    const denseExtra = [1]; denseExtra.extra = true;
    expect(() => canonicalJson(denseExtra)).toThrow('canonicalJson does not support array properties');
  });

  test('assertClosed requires the exact key set with a stable error', () => {
    expect(() => assertClosed({ a: 1 }, ['a', 'b'], 'receipt')).toThrow(
      'receipt must have exactly keys: a, b',
    );
    expect(() => assertClosed({ a: 1, b: 2 }, ['b', 'a'], 'receipt')).not.toThrow();
  });

  test('sha256File hashes file bytes', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-lib-'));
    const path = join(root, 'value'); await writeFile(path, 'abc');
    expect(await sha256File(path)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  test('treeManifest reports a sorted, symlink-aware tree', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-tree-'));
    await mkdir(join(root, 'dir')); await writeFile(join(root, 'z'), 'z');
    await writeFile(join(root, 'dir', 'a'), 'a'); await symlink('z', join(root, 'link'));
    expect(await treeManifest(root)).toEqual([
      { path: 'dir', type: 'directory', mode: 0o755 },
      { path: 'dir/a', type: 'file', mode: 0o644, size: 1, sha256: 'ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb' },
      { path: 'link', type: 'symlink', target: 'z', mode: 0o755 },
      { path: 'z', type: 'file', mode: 0o644, size: 1, sha256: '594e519ae499312b29433b7dd8a97ff068defcba9755b6d5d00e84c524d67b06' },
    ]);
  });

  test('treeManifest orders every entry by its complete lexical path', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-tree-sort-'));
    await mkdir(join(root, 'a')); await writeFile(join(root, 'a', 'a-child'), 'a'); await writeFile(join(root, 'a-foo'), 'b');
    expect((await treeManifest(root)).map(({ path }) => path)).toEqual(['a', 'a-foo', 'a/a-child']);
  });

  test('parsePs rejects malformed rows and returns strict process facts', () => {
    expect(parsePs('12 1 12 12 started /bin/tool --child hello')).toEqual([
      { pid: 12, ppid: 1, pgid: 12, sid: 12, start: 'started', executable: '/bin/tool', command: '--child hello' },
    ]);
    expect(() => parsePs('12 nope')).toThrow('malformed ps row 1');
  });

  test('ownedProcessRows includes only cumulative descendants', () => {
    const rows = parsePs('1 0 1 1 s /root root\n2 1 1 1 s /child child\n3 2 1 1 s /grand grand\n4 9 4 4 s /other other');
    const identity = { ...rows[0], executableRealpath: '/root', executableSha256: 'a' };
    expect(ownedProcessRows(rows, identity).map(({ pid }) => pid)).toEqual([1, 2, 3]);
    expect(() => ownedProcessRows(rows.slice(1), identity)).toThrow('root process is missing or reused');
    expect(() => ownedProcessRows(rows, { ...identity, start: 'reused' })).toThrow('root process is missing or reused');
  });

  test('assertProcessIdentity independently checks each safety field', () => {
    const identity = { pid: 1, start: 's', executable: '/x', executableRealpath: '/x', executableSha256: 'a', ppid: 0, pgid: 1, sid: 1 };
    assertProcessIdentity(identity, { ...identity });
    for (const key of Object.keys(identity)) expect(() => assertProcessIdentity(identity, { ...identity, [key]: 'mismatch' })).toThrow(`process identity mismatch: ${key}`);
    for (const key of Object.keys(identity)) expect(() => assertProcessIdentity({ ...identity, [key]: undefined }, { ...identity, [key]: undefined })).toThrow(`process identity invalid: ${key}`);
  });

  test('forbiddenMatches is case-insensitive and deterministic', () => {
    expect(forbiddenMatches(['Agent Rail', 'ok', 'WORKBENCH'], ['workbench', 'agent rail'])).toEqual(['agent rail', 'workbench']);
  });

  test('connectCdp resolves results and cleans up server errors', async () => {
    const server = Bun.serve({
      port: 0,
      fetch(request, instance) { return instance.upgrade(request) ? undefined : new Response('no'); },
      websocket: { message(socket, data) { const request = JSON.parse(data); socket.send(JSON.stringify(request.method === 'Bad' ? { id: request.id, error: { code: -1, message: 'bad' } } : { id: request.id, result: { ok: true } })); } },
    });
    const client = await connectCdp(`ws://localhost:${server.port}`);
    try {
      await expect(client.request('Good')).resolves.toEqual({ ok: true });
      await expect(client.request('Bad')).rejects.toThrow('CDP error -1: bad');
    } finally { client.close(); server.stop(true); }
  });

  test('connectCdp rejects timed-out and closed requests', async () => {
    const server = Bun.serve({
      port: 0,
      fetch(request, instance) { return instance.upgrade(request) ? undefined : new Response('no'); },
      websocket: { message(socket, data) { if (JSON.parse(data).method === 'Close') socket.close(); } },
    });
    const client = await connectCdp(`ws://localhost:${server.port}`);
    try {
      await expect(client.request('Silent', {}, 10)).rejects.toThrow('CDP request timed out: Silent');
      await expect(client.request('Close')).rejects.toThrow('CDP connection closed');
      await expect(client.request('AfterClose')).rejects.toThrow('CDP connection closed');
    } finally { client.close(); server.stop(true); }
  });

  test('createArchive and verifyArchive hash and restore a safe tree', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-archive-'));
    const source = join(root, 'source'); const archive = join(root, 'out.tgz'); const extracted = join(root, 'extracted');
    await mkdir(source); await writeFile(join(source, 'payload'), 'archive data');
    const created = await createArchive(source, archive);
    expect(created.manifest).toHaveLength(1);
    expect(created.sha256).toBe(await sha256File(archive));
    expect(created.manifest[0].sha256).toBe(await sha256File(join(source, 'payload')));
    await expect(verifyArchive(archive, created.sha256, extracted)).resolves.toMatchObject({ sha256: created.sha256 });
    expect(await readFile(join(extracted, 'payload'), 'utf8')).toBe('archive data');
    await expect(verifyArchive(archive, '0'.repeat(64), join(root, 'wrong'))).rejects.toThrow('archive SHA-256 mismatch');
  });

  test('createArchive has a stable hash across source mtime changes', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-deterministic-')); const source = join(root, 'source'); const first = join(root, 'one.tgz'); const second = join(root, 'two.tgz');
    await mkdir(source); const file = join(source, 'payload'); await writeFile(file, 'same');
    const initial = await createArchive(source, first); await utimes(file, new Date(10), new Date(20)); const repeated = await createArchive(source, second);
    expect(initial.sha256).toBe(repeated.sha256);
  });

  test('createArchive refuses to overwrite an existing archive', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-exclusive-')); const source = join(root, 'source'); const archive = join(root, 'out.tgz');
    await mkdir(source); await writeFile(join(source, 'payload'), 'safe'); await writeFile(archive, 'owned');
    await expect(createArchive(source, archive)).rejects.toThrow('archive output already exists');
    expect(await readFile(archive, 'utf8')).toBe('owned');
  });

  test('createArchive and verifyArchive preserve only approved modes', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-modes-')); const source = join(root, 'source'); const archive = join(root, 'out.tgz'); const extracted = join(root, 'extracted');
    await mkdir(join(source, 'public', 'private'), { recursive: true }); await writeFile(join(source, 'public', 'private', 'tool'), 'safe');
    await chmod(join(source, 'public'), 0o755); await chmod(join(source, 'public', 'private'), 0o700); await chmod(join(source, 'public', 'private', 'tool'), 0o755);
    const created = await createArchive(source, archive); await verifyArchive(archive, created.sha256, extracted);
    expect((await lstat(join(extracted, 'public'))).mode & 0o777).toBe(0o755);
    expect((await lstat(join(extracted, 'public', 'private'))).mode & 0o777).toBe(0o700);
    expect((await lstat(join(extracted, 'public', 'private', 'tool'))).mode & 0o777).toBe(0o755);
    await chmod(join(source, 'public', 'private', 'tool'), 0o666);
    await expect(createArchive(source, join(root, 'bad.tgz'))).rejects.toThrow('violates archive limits');
  });

  test('createArchive rejects symlink source entries', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-unsafe-'));
    const source = join(root, 'source'); const archive = join(root, 'out.tgz'); const extracted = join(root, 'extracted');
    await mkdir(source); await symlink('../outside', join(source, 'escape'));
    await expect(createArchive(source, archive)).rejects.toThrow('archive source contains symlink: escape');
  });

  test('verifyArchive refuses an extraction path below a symlink', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-extract-link-')); const source = join(root, 'source'); const outside = join(root, 'outside'); const archive = join(root, 'out.tgz');
    await mkdir(source); await mkdir(outside); await writeFile(join(source, 'payload'), 'safe'); await symlink(outside, join(root, 'link'));
    const created = await createArchive(source, archive);
    await expect(verifyArchive(archive, created.sha256, join(root, 'link', 'nested'))).rejects.toThrow('extraction parent must be a real directory');
    await expect(readFile(join(outside, 'nested', 'payload'))).rejects.toThrow();
  });

  test('verifyArchive preflights every member destination before writing', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-member-link-')); const source = join(root, 'source'); const extracted = join(root, 'extracted'); const outside = join(root, 'outside'); const archive = join(root, 'out.tgz');
    await mkdir(join(source, 'sub'), { recursive: true }); await mkdir(extracted); await mkdir(outside); await writeFile(join(source, 'sub', 'payload'), 'safe'); await symlink(outside, join(extracted, 'sub'));
    const created = await createArchive(source, archive);
    await expect(verifyArchive(archive, created.sha256, extracted)).rejects.toThrow('EEXIST');
    await expect(readFile(join(outside, 'payload'))).rejects.toThrow();
  });

  test('verifyArchive rejects malformed USTAR magic and checksum before extraction', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-malformed-')); const source = join(root, 'source'); const archive = join(root, 'out.tgz');
    await mkdir(source); await writeFile(join(source, 'payload'), 'safe'); const created = await createArchive(source, archive);
    const tar = gunzipSync(await readFile(archive)); tar[257] = 0; await writeFile(archive, gzipSync(tar));
    await expect(verifyArchive(archive, await sha256File(archive), join(root, 'extract'))).rejects.toThrow('invalid archive format');
    expect(created.sha256).not.toBe(await sha256File(archive));
  });

  test('verifyArchive rejects mode bits outside the exact preservation whitelist', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-mode-bits-')); const source = join(root, 'source'); const archive = join(root, 'out.tgz');
    await mkdir(source); await writeFile(join(source, 'payload'), 'safe'); await createArchive(source, archive);
    const tar = gunzipSync(await readFile(archive)); const header = tar.subarray(0, 512); setTarOctal(header, 100, 8, 0o100644); refreshTarChecksum(header); await writeFile(archive, gzipSync(tar));
    await expect(verifyArchive(archive, await sha256File(archive), join(root, 'extract'))).rejects.toThrow('invalid archive format');
  });

  test('verifyArchive rejects the USTAR prefix field even with a valid checksum', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-prefix-')); const source = join(root, 'source'); const archive = join(root, 'out.tgz');
    await mkdir(source); await writeFile(join(source, 'payload'), 'safe'); await createArchive(source, archive);
    const tar = gunzipSync(await readFile(archive)); const header = tar.subarray(0, 512); header[345] = 120; refreshTarChecksum(header); await writeFile(archive, gzipSync(tar));
    await expect(verifyArchive(archive, await sha256File(archive), join(root, 'extract'))).rejects.toThrow('invalid archive format');
  });

  test.each([
    ['uid', 108], ['gid', 116], ['mtime', 136], ['linkname', 157], ['uname', 265],
    ['gname', 297], ['devmajor', 329], ['devminor', 337], ['header padding', 500],
  ])('verifyArchive rejects noncanonical unused USTAR %s bytes', async (_field, offset) => {
    const root = await mkdtemp(join(tmpdir(), 'browse-ustar-unused-')); const source = join(root, 'source'); const archive = join(root, 'out.tgz');
    await mkdir(source); await writeFile(join(source, 'payload'), 'safe'); await createArchive(source, archive);
    const tar = gunzipSync(await readFile(archive)); const header = tar.subarray(0, 512); header[offset] = 49; refreshTarChecksum(header); await writeFile(archive, gzipSync(tar));
    await expect(verifyArchive(archive, await sha256File(archive), join(root, 'extract'))).rejects.toThrow('invalid archive format');
  });

  test('uses only the raw USTAR name field through its 100-byte boundary', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-name-boundary-')); const source = join(root, 'source'); const archive = join(root, 'out.tgz'); const extracted = join(root, 'extracted');
    await mkdir(source); await writeFile(join(source, 'x'.repeat(100)), 'safe'); const created = await createArchive(source, archive);
    await expect(verifyArchive(archive, created.sha256, extracted)).resolves.toMatchObject({ manifest: [{ path: 'x'.repeat(100) }] });
    await writeFile(join(source, 'y'.repeat(101)), 'unsafe');
    await expect(createArchive(source, join(root, 'too-long.tgz'))).rejects.toThrow('violates archive limits');
  });

  test('verifyArchive removes only its new extraction root after a member conflict', async () => {
    const root = await mkdtemp(join(tmpdir(), 'browse-cleanup-')); const source = join(root, 'source'); const archive = join(root, 'out.tgz'); const extracted = join(root, 'extracted');
    await mkdir(source); await writeFile(join(source, 'payload'), 'safe'); await createArchive(source, archive);
    const original = gunzipSync(await readFile(archive)); const forged = Buffer.alloc(6 * 512);
    original.copy(forged, 0, 0, 1024); original.copy(forged, 1024, 0, 1024);
    const second = forged.subarray(1024, 1536); second.fill(0, 0, 100); second.write('payload/child'); refreshTarChecksum(second);
    await writeFile(archive, gzipSync(forged));
    await expect(verifyArchive(archive, await sha256File(archive), extracted)).rejects.toThrow('unsafe extraction destination');
    await expect(lstat(extracted)).rejects.toThrow();
  });

  test.each([
    ['USTAR version', (tar) => { tar[263] = 49; }],
    ['header checksum', (tar) => { tar[148] = 0; }],
    ['terminator', (tar) => { tar[tar.length - 1] = 1; }],
    ['trailing entry data', (tar) => { tar[tar.length - 1024] = 1; }],
  ])('verifyArchive rejects malformed %s before extraction', async (_label, mutate) => {
    const root = await mkdtemp(join(tmpdir(), 'browse-corrupt-')); const source = join(root, 'source'); const archive = join(root, 'out.tgz'); const extraction = join(root, 'extract');
    await mkdir(source); await writeFile(join(source, 'payload'), 'safe'); await createArchive(source, archive);
    const tar = gunzipSync(await readFile(archive)); mutate(tar); await writeFile(archive, gzipSync(tar));
    await expect(verifyArchive(archive, await sha256File(archive), extraction)).rejects.toThrow();
    await expect(readFile(join(extraction, 'payload'))).rejects.toThrow();
  });
});
