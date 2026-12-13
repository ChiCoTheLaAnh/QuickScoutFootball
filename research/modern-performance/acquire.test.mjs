import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { acquire, fictionalAdapter, replay } from './acquire.mjs';

let root;
let time;
const clock = { now: () => time, sleep: async ms => { time += ms; } };
const scope = { source: 'fictional-cursor', competition: 'premier-league', season: '2026/27', cutoff: '2026-12-02T23:59:59.999Z' };
const adapter = source => fictionalAdapter({ ...scope, source }, [[{ id: 1 }], [{ id: 2 }]]);
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'quickscout-b1-'));
  time = Date.parse('2026-12-03T00:00:00Z');
});
afterEach(async () => rm(root, { recursive: true, force: true }));

it.each(['fictional-numbered', 'fictional-cursor'])('replays %s and rejects tampered bytes', async source => {
  const id = await acquire(root, adapter(source), { clock });
  const result = await replay(root, id);
  expect(result.rows).toEqual([{ id: 1 }, { id: 2 }]);
  expect(await replay(root, id)).toEqual(result);
  await writeFile(join(root, 'objects', result.manifest.pages[0].digest), 'changed');
  await expect(replay(root, id)).rejects.toThrow('Checksum mismatch');
});

it('backs off on 429 and fails closed on exhausted quota', async () => {
  const source = adapter(scope.source);
  const request = source.request;
  const initial = time;
  let attempts = 0;
  source.request = async token => ++attempts === 1 ? { status: 429, retryAfterMs: 300 } : request(token);
  await acquire(root, source, { clock });
  expect(attempts).toBe(3);
  expect(time - initial).toBeGreaterThanOrEqual(300);
  await expect(acquire(root, adapter(scope.source), { clock, budget: 2 })).rejects.toThrow('headroom');
});

it('rejects missing probe quota, contradictory pages and a repeated cursor', async () => {
  const source = adapter(scope.source);
  const request = source.request;
  source.request = async token => ({ ...(await request(token)), remaining: undefined });
  await expect(acquire(root, source, { clock })).rejects.toThrow('headroom');
  source.request = async token => {
    const result = await request(token);
    const page = JSON.parse(result.bytes);
    return { ...result, bytes: Buffer.from(JSON.stringify({ ...page, totalPages: 3, next: 'next:two' })) };
  };
  await expect(acquire(root, source, { clock })).rejects.toThrow('Repeated cursor');
});

it('preserves an accepted pointer after validation failure and enforces deadline and retry limits', async () => {
  const id = await acquire(root, adapter(scope.source), { clock });
  const pointer = (await readdir(root)).find(name => name.startsWith('accepted-'));
  await expect(acquire(root, adapter(scope.source), {
    clock, validate: () => { throw new Error('Bad normalized rows'); },
  })).rejects.toThrow('Bad normalized rows');
  expect(await readFile(join(root, pointer), 'utf8')).toBe(id);
  const source = adapter(scope.source);
  source.request = async () => ({ status: 503 });
  await expect(acquire(root, source, { clock })).rejects.toThrow('Retries exhausted');
  await expect(acquire(root, source, { clock, deadlineMs: 50 })).rejects.toThrow('deadline');
});

it('blocks a concurrent promotion and keeps the last accepted manifest readable', async () => {
  const id = await acquire(root, adapter(scope.source), { clock });
  const pointer = (await readdir(root)).find(name => name.startsWith('accepted-'));
  await mkdir(join(root, pointer + '.lock'));
  await expect(acquire(root, adapter(scope.source), { clock })).rejects.toMatchObject({ code: 'EEXIST' });
  expect(await readFile(join(root, pointer), 'utf8')).toBe(id);
  expect((await replay(root, id)).rows).toEqual([{ id: 1 }, { id: 2 }]);
});
