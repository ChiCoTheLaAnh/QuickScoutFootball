import { createHash, randomUUID } from 'node:crypto';
import { link, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const instant = z.iso.datetime({ precision: 3 });
const scopeSchema = z.strictObject({
  source: z.enum(['fictional-numbered', 'fictional-cursor']),
  competition: z.literal('premier-league'),
  season: z.enum(['2025/26', '2026/27']),
  cutoff: instant,
}).refine(scope => scope.season !== '2026/27' || scope.cutoff === '2026-12-02T23:59:59.999Z');
const manifestSchema = z.strictObject({
  version: z.literal(1),
  scope: scopeSchema,
  adapterVersion: z.literal(1),
  registryVersion: z.literal('modern-performance.v1'),
  rights: z.literal('fictional'),
  pages: z.array(z.strictObject({
    ordinal: z.number().int().positive(),
    digest,
    retrievedAt: instant,
  })).min(1),
});

const pageSchema = z.strictObject({
  scope: scopeSchema,
  rows: z.array(z.unknown()),
  next: z.string().min(1).nullable(),
  totalPages: z.number().int().positive(),
});

export function decodeFictionalPage(bytes) {
  return pageSchema.parse(JSON.parse(bytes.toString('utf8')));
}

const encode = value => Buffer.from(JSON.stringify(value));
const scopeKey = scope => sha256(encode(scope));

export function fictionalAdapter(scopeInput, rows = []) {
  const scope = scopeSchema.parse(scopeInput);
  const tokens = scope.source === 'fictional-numbered' ? ['1', '2'] : ['start', 'next:two'];
  return {
    scope,
    initialToken: tokens[0],
    async request(token) {
      const index = tokens.indexOf(token);
      if (index < 0) throw new Error('Unexpected fictional request token');
      return {
        status: 200,
        remaining: 20 - index,
        bytes: encode({ scope, rows: rows[index] ?? [], next: tokens[index + 1] ?? null, totalPages: 2 }),
      };
    },
  };
}

async function writeImmutable(root, folder, bytes) {
  const hash = sha256(bytes);
  const dir = join(root, folder);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const temp = join(dir, randomUUID());
  try {
    await writeFile(temp, bytes, { flag: 'wx', mode: 0o600 });
    try {
      await link(temp, join(dir, hash));
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      await readChecked(root, folder, hash);
    }
  } finally {
    await rm(temp, { force: true });
  }
  return hash;
}

async function readChecked(root, folder, hash) {
  const bytes = await readFile(join(root, folder, digest.parse(hash)));
  if (sha256(bytes) !== hash) throw new Error('Checksum mismatch');
  return bytes;
}

export async function replay(root, id) {
  const manifest = manifestSchema.parse(JSON.parse(await readChecked(root, 'manifests', id)));
  const rows = [];
  const tokens = new Set();
  for (const [index, entry] of manifest.pages.entries()) {
    const last = index === manifest.pages.length - 1;
    const page = decodeFictionalPage(await readChecked(root, 'objects', entry.digest));
    if (entry.ordinal !== index + 1 || entry.retrievedAt < manifest.scope.cutoff ||
        scopeKey(page.scope) !== scopeKey(manifest.scope) ||
        page.totalPages !== manifest.pages.length || (page.next === null) !== last ||
        (page.next !== null && (tokens.has(page.next) || page.rows.length === 0))) {
      throw new Error('Invalid manifest page lineage');
    }
    tokens.add(page.next);
    rows.push(...page.rows);
  }
  return { manifest, rows };
}

async function requestPage(adapter, token, ledger, clock, deadline, paceMs, requiredPages) {
  let delay = 0;
  for (let attempt = 0; attempt <= 3; attempt++) {
    const wait = Math.max(delay, ledger.nextStart - clock.now(), 0);
    if (clock.now() + wait >= deadline || ledger.remaining < requiredPages) {
      throw new Error('Request budget or deadline exhausted');
    }
    if (wait) await clock.sleep(wait);
    const start = clock.now();
    if (start >= deadline) throw new Error('Request deadline exhausted');
    ledger.nextStart = start + paceMs;
    ledger.remaining--;
    const signal = AbortSignal.timeout(Math.max(1, deadline - start));
    let response;
    try {
      response = await adapter.request(token, signal);
    } catch (error) {
      if (error.code !== 'FICTIONAL_TRANSIENT') throw error;
    }
    if (clock.now() >= deadline) throw new Error('Request deadline exhausted');
    if (Number.isSafeInteger(response?.remaining) && response.remaining >= 0) {
      ledger.remaining = Math.min(ledger.remaining, response.remaining);
    }
    if (response?.status === 200) return response;
    if (response && response.status !== 429 && !(response.status >= 500 && response.status <= 599)) {
      throw new Error('Non-retryable response');
    }
    const retryAfter = response?.retryAfterMs ?? 0;
    if (!Number.isSafeInteger(retryAfter) || retryAfter < 0) throw new Error('Invalid retry delay');
    delay = Math.max(retryAfter, 100 * 2 ** attempt);
  }
  throw new Error('Retries exhausted');
}

export async function acquire(root, adapter, options = {}) {
  const scope = scopeSchema.parse(adapter.scope);
  const clock = options.clock ?? { now: Date.now, sleep: ms => new Promise(resolve => setTimeout(resolve, ms)) };
  const { budget = 20, maxPages = 12, deadlineMs = 5000, paceMs = 10 } = options;
  const deadline = clock.now() + deadlineMs;
  const ledger = { remaining: budget, nextStart: clock.now() };
  const pages = [];
  const seen = new Set();
  let expectedPages;
  let token = adapter.initialToken;
  while (token !== null) {
    if (seen.has(token) || pages.length >= maxPages) throw new Error('Repeated cursor or page cap reached');
    seen.add(token);
    const remainingPages = (expectedPages ?? 1) - pages.length;
    const response = await requestPage(adapter, token, ledger, clock, deadline, paceMs, remainingPages);
    const page = decodeFictionalPage(response.bytes);
    expectedPages ??= page.totalPages;
    const ordinal = pages.length + 1;
    if (scopeKey(page.scope) !== scopeKey(scope) || expectedPages !== page.totalPages ||
        expectedPages > maxPages || ordinal > expectedPages || (page.next === null) !== (ordinal === expectedPages) ||
        (page.next !== null && page.rows.length === 0)) {
      throw new Error('Invalid pagination or response scope');
    }
    if (ordinal === 1 && (!Number.isSafeInteger(response.remaining) ||
        ledger.remaining + 1 < Math.ceil(expectedPages * 1.2))) {
      throw new Error('Insufficient probe quota or headroom');
    }
    pages.push({
      ordinal,
      digest: await writeImmutable(root, 'objects', response.bytes),
      retrievedAt: new Date(clock.now()).toISOString(),
    });
    token = page.next;
  }
  const manifest = manifestSchema.parse({
    version: 1, scope, adapterVersion: 1, registryVersion: 'modern-performance.v1', rights: 'fictional', pages,
  });
  const id = await writeImmutable(root, 'manifests', encode(manifest));
  const verified = await replay(root, id);
  await options.validate?.(verified);
  await mkdir(root, { recursive: true, mode: 0o700 });
  const pointer = join(root, `accepted-${scopeKey(scope)}`);
  const lock = `${pointer}.lock`;
  await mkdir(lock, { mode: 0o700 });
  try {
    const current = await readFile(pointer, 'utf8').catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (current !== null) {
      const previous = (await replay(root, current)).manifest;
      if (previous.pages.at(-1).retrievedAt > pages.at(-1).retrievedAt) {
        throw new Error('A newer snapshot is already accepted');
      }
      if (current !== id) {
        const lineage = await writeImmutable(root, 'promotions', encode({ previous: current, next: id }));
        await writeFile(join(lock, 'lineage'), lineage, { mode: 0o600 });
      }
    }
    const temp = join(lock, 'next');
    await writeFile(temp, id, { mode: 0o600 });
    await rename(temp, pointer);
  } finally {
    await rm(lock, { recursive: true, force: true });
  }
  return id;
}
