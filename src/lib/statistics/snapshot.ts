import { z } from 'zod';

const id = z.string().min(1);
const observation = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('observed'), value: z.number().finite() }),
  z.strictObject({ status: z.literal('missing'), reason: z.enum([
    'source_missing', 'quarantined_exposure', 'zero_exposure', 'zero_denominator',
    'unreconciled_score', 'missing_event_coordinates',
  ]) }),
  z.strictObject({ status: z.literal('unsupported') }),
]);

const profile = z.strictObject({
  playerId: id,
  seasonId: id,
  name: z.string(),
  position: id,
  positionTags: z.array(id).optional(),
  minutes: observation,
  stints: z.array(z.strictObject({ clubId: id, competitionId: id, competitionSeasonId: id })).min(1),
  metrics: z.record(id, observation),
});

const metric = z.strictObject({
  id, provider: id, definition: id, unit: id, denominator: id, category: id, missingness: id,
});

const snapshot = z.strictObject({
  schemaVersion: z.literal(1),
  datasetId: id,
  provider: id,
  sourceDigest: z.string().regex(/^[a-f0-9]{64}$/),
  publication: z.literal('research-only'),
  registry: z.strictObject({ version: id, metrics: z.array(metric).min(1) }),
  seasons: z.array(z.strictObject({ id, label: id })).min(1),
  competitionSeasons: z.array(z.strictObject({ competitionId: id, id, seasonId: id })).min(1),
  profiles: z.array(profile).min(1),
});

export type Observation = z.infer<typeof observation>;
export type Profile = z.infer<typeof profile>;
export type StatisticalSnapshot = z.infer<typeof snapshot>;

export interface StatisticalProviderAdapter {
  loadSnapshot(): Promise<StatisticalSnapshot>;
}

function keyed<T>(items: readonly T[], key: (item: T) => string, label: string) {
  const result = new Map<string, T>();
  for (const item of items) {
    const value = key(item);
    if (result.has(value)) throw new Error(`Duplicate ${label} identity: ${value}`);
    result.set(value, item);
  }
  return result;
}

const competitionSeasonKey = (competitionId: string, seasonId: string) =>
  JSON.stringify([competitionId, seasonId]);

export function parseSnapshot(input: unknown): StatisticalSnapshot {
  const data = snapshot.parse(input);
  const metrics = keyed(data.registry.metrics, item => item.id, 'metric');
  const seasons = keyed(data.seasons, item => item.id, 'season');
  const competitions = keyed(data.competitionSeasons, item => competitionSeasonKey(item.competitionId, item.id), 'competition season');
  keyed(data.profiles, row => JSON.stringify([row.seasonId, row.playerId]), 'player season');

  for (const definition of metrics.values()) {
    if (definition.provider !== data.provider) throw new Error('A snapshot must use registry definitions from its own provider');
  }
  for (const competition of competitions.values()) {
    if (!seasons.has(competition.seasonId)) throw new Error('Unknown competition season parent');
  }
  for (const row of data.profiles) {
    if (!seasons.has(row.seasonId)) throw new Error('Unknown profile season');
    if (row.minutes.status === 'observed' && row.minutes.value < 0) throw new Error('Negative exposure');
    keyed(row.stints, stint => JSON.stringify([stint.competitionId, stint.competitionSeasonId, stint.clubId]), 'club stint');
    for (const stint of row.stints) {
      const season = competitions.get(competitionSeasonKey(stint.competitionId, stint.competitionSeasonId));
      if (season?.seasonId !== row.seasonId) throw new Error('Unknown or mismatched stint competition season');
    }
    for (const key of Object.keys(row.metrics)) {
      if (!metrics.has(key)) throw new Error(`Unregistered metric: ${key}`);
    }
  }
  return data;
}
