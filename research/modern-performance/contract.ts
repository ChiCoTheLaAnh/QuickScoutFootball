import { z } from 'zod';

export const protocol = {
  version: 1,
  registryVersion: 'modern-performance.v1',
  competition: 'premier-league',
  observedCutoff: '2026-12-02T23:59:59.999Z',
  completedFixtureCount: 380,
  auditedFixturesPerSeason: 12,
  participationCoverage: 0.98,
  coreCoverage: 0.95,
  positionKnownShare: 0.80,
  positionDominance: 0.60,
  minimumMinutes: { '2025/26': 1200, '2026/27': 900 },
  percentileMinimum: 30,
  percentileP95Shift: 10,
  similarityMinimum: 40,
  similarityCompleteShare: 0.95,
  medianNeighborOverlap: 0.80,
  medianSpearman: 0.90,
  minimumTargetTopFiveOverlap: 0.60,
} as const;

const count = z.number().int().nonnegative();
const observation = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('observed'), value: count }),
  z.strictObject({ status: z.literal('missing') }),
  z.strictObject({ status: z.literal('not_applicable') }),
  z.strictObject({ status: z.literal('quarantined') }),
]);

const candidateCount = (sourceField: string | null, definition: string) => ({
  sourceField,
  definition,
  inputUnit: 'count',
  aggregation: 'sum',
  applicability: 'played appearance with a reconciled provider observation',
  approval: 'unverified',
} as const);

// These selectors are candidates for C2. No raw provider parser consumes them.
export const apiFootballRegistry = {
  version: protocol.registryVersion,
  provider: 'apiFootball',
  comparabilityGroup: 'api-football.fixture-player.v1',
  metrics: {
    goals: candidateCount('goals.total', 'Goals under the provider attribution rules'),
    shots: candidateCount('shots.total', 'Total shots with provider-specific blocked-shot treatment'),
    shotsOnTarget: candidateCount('shots.on', 'Shots on target under provider outcome definitions'),
    assists: candidateCount('goals.assists', 'Goals assisted under provider attribution rules'),
    keyPasses: candidateCount('passes.key', 'Key passes with assist overlap to verify'),
    passesAttempted: candidateCount('passes.total', 'Pass attempts in the provider pass population'),
    passesCompleted: candidateCount(null, 'Completed passes in the same attempt population; direct field unverified'),
    takeOnsAttempted: candidateCount('dribbles.attempts', 'Provider-defined take-on attempts'),
    takeOnsCompleted: candidateCount('dribbles.success', 'Successful attempts under the same take-on definition'),
    tackles: candidateCount('tackles.total', 'Tackles under the provider event definition'),
    interceptions: candidateCount('tackles.interceptions', 'Interceptions under the provider event definition'),
  },
  per90: { unit: 'count per 90 minutes', denominator: 'reliable minutes on matched fixtures' },
  passAccuracy: { unit: 'percent', denominator: 'observed attempts on fixtures with both pass counts' },
} as const;

const metricIds = z.enum(Object.keys(apiFootballRegistry.metrics) as (keyof typeof apiFootballRegistry.metrics)[]);

const namespacedId = z.string().regex(/^fictional:[a-z0-9-]+$/);
const instant = z.iso.datetime({ precision: 3 });
const appearance = z.strictObject({
  fixtureId: namespacedId,
  clubId: namespacedId,
  playerId: namespacedId,
  minutes: observation,
  metrics: z.record(metricIds, observation),
});
const fixture = z.strictObject({ id: namespacedId, endedAt: instant });
const snapshot = z.strictObject({
  version: z.literal(protocol.version),
  registryVersion: z.literal(protocol.registryVersion),
  provider: z.literal('fictional'),
  competition: z.literal(protocol.competition),
  season: z.enum(['2025/26', '2026/27']),
  cutoff: instant,
  retrievedAt: instant,
  fixtures: z.array(fixture).min(1),
  appearances: z.array(appearance).min(1),
});

export type Observation = z.infer<typeof observation>;
type Appearance = z.infer<typeof appearance>;

export interface ModernPerformanceAdapter {
  loadSnapshot(): Promise<unknown>;
}

export async function loadFictionalSnapshot(adapter: ModernPerformanceAdapter) {
  return parseFictionalSnapshot(await adapter.loadSnapshot());
}

export function parseFictionalSnapshot(input: unknown) {
  const data = snapshot.parse(input);
  if (data.retrievedAt < data.cutoff ||
      (data.season === '2026/27' && data.cutoff !== protocol.observedCutoff)) {
    throw new Error('Invalid snapshot cutoff or retrieval time');
  }
  const fixtures = new Set<string>();
  for (const match of data.fixtures) {
    if (fixtures.has(match.id)) throw new Error('Duplicate fixture');
    if (match.endedAt > data.cutoff) throw new Error('Fixture ended after cutoff');
    fixtures.add(match.id);
  }
  const playersByFixture = new Set<string>();
  for (const row of data.appearances) {
    if (!fixtures.has(row.fixtureId)) throw new Error('Unknown appearance fixture');
    const key = JSON.stringify([row.fixtureId, row.playerId]);
    if (playersByFixture.has(key)) throw new Error('Duplicate player in fixture');
    playersByFixture.add(key);
  }
  return data;
}

function observedValue(value: Observation): number | null {
  return value.status === 'observed' ? value.value : null;
}

export function per90(rows: readonly Appearance[], field: z.infer<typeof metricIds>) {
  let numerator = 0;
  let minutes = 0;
  let observedFixtures = 0;
  for (const row of rows) {
    const value = observedValue(row.metrics[field]);
    const exposure = observedValue(row.minutes);
    if (value === null || exposure === null || exposure === 0) continue;
    numerator += value;
    minutes += exposure;
    observedFixtures++;
  }
  return { value: minutes > 0 ? numerator * 90 / minutes : null, minutes, observedFixtures };
}

export function passAccuracy(rows: readonly Appearance[]) {
  let attempts = 0;
  let completed = 0;
  let observedFixtures = 0;
  for (const row of rows) {
    const attempted = observedValue(row.metrics.passesAttempted);
    const successful = observedValue(row.metrics.passesCompleted);
    const exposure = observedValue(row.minutes);
    if (attempted === null || successful === null || exposure === null || exposure === 0) continue;
    if (successful > attempted) throw new Error('Completed passes exceed attempts');
    attempts += attempted;
    completed += successful;
    observedFixtures++;
  }
  return { value: attempts > 0 ? completed * 100 / attempts : null, attempts, observedFixtures };
}
