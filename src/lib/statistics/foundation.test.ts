import { describe, expect, it } from 'vitest';
import { fitCohort } from './engine';
import { parseSnapshot, type Profile, type StatisticalSnapshot } from './snapshot';

const metric = 'fixture.rate.v1';
const season = '2017-18';
const club = (clubId: string, competitionId: string) => ({ clubId, competitionId, competitionSeasonId: season });

function profile(playerId: string, value: number | null, minutes = 1200): Profile {
  return {
    playerId, seasonId: season, name: playerId, position: 'Forward',
    minutes: { status: 'observed', value: minutes },
    stints: [club('a', 'eng')],
    metrics: { [metric]: value === null ? { status: 'missing', reason: 'source_missing' } : { status: 'observed', value } },
  };
}

const rule = {
  id: 'fixture.v1', seasonId: season, position: 'Forward', minimumMinutes: 1200, minimumReferenceSize: 3,
  metricIds: [metric],
};

function snapshot(profiles: Profile[]): StatisticalSnapshot {
  return {
    schemaVersion: 1, datasetId: 'fixture.v1', provider: 'fixture', sourceDigest: '0'.repeat(64), publication: 'research-only',
    seasons: [{ id: season, label: season }],
    competitionSeasons: [{ competitionId: 'eng', id: season, seasonId: season }],
    registry: { version: 'fixture.v1', metrics: [{
      id: metric, provider: 'fixture', definition: 'Fixture rate', unit: 'events/90', denominator: 'minutes',
      category: 'example', missingness: 'Source unknown or exposure unavailable',
    }] },
    profiles,
  };
}

describe('statistical foundation', () => {
  it('keeps observed zeros, ties, sparse metrics and exposure gaps distinct', () => {
    const fit = fitCohort(snapshot([
      profile('a', 0), profile('b', 0), profile('c', 2), profile('d', null), profile('e', 4, 0),
    ]), rule);
    expect(fit.percentile('a', metric)).toMatchObject({ value: 0, percentile: 100 / 3, referenceSize: 3 });
    expect(fit.percentile('d', metric)).toMatchObject({ reason: 'source_missing', referenceSize: 3 });
    expect(fit.percentile('e', metric)).toMatchObject({ reason: 'ineligible_profile' });
    expect(fit.percentile('a', 'unavailable')).toMatchObject({ reason: 'unsupported_metric' });
    const sparse = fitCohort(snapshot([profile('a', 0), profile('b', 1)]), rule);
    expect(sparse.percentile('a', metric)).toMatchObject({ reason: 'sparse_reference', referenceSize: 2 });
    expect(sparse.rank('a', 'cosine')).toMatchObject({ reason: 'sparse_reference' });
  });

  it('holds the fit constant after club filtering and preserves multi-club identities', () => {
    const transferred = { ...profile('d', 4), stints: [club('a', 'eng'), club('b', 'eng')] };
    const fit = fitCohort(snapshot([profile('a', 0), profile('b', 1), profile('c', 2), transferred]), rule);
    const all = fit.rank('a', 'category');
    const filtered = fit.rank('a', 'category', { clubId: 'b', competitionId: 'eng' });
    expect(filtered).toMatchObject({
      status: 'ok', referenceSize: 4, candidates: [{ playerId: 'd' }],
    });
    if (all.status !== 'ok' || filtered.status !== 'ok') throw new Error('Expected eligible rankings');
    expect(filtered.candidates).toEqual(all.candidates.filter(row => row.playerId === 'd'));
    expect(fit.rank('a', 'category', { clubId: 'b', competitionId: 'fra' })).toMatchObject({ reason: 'no_candidates' });
    expect(fit.rank('d', 'euclidean')).toMatchObject({ status: 'ok', referenceSize: 4 });
  });

  it('explains distances, rejects duplicate identities and abstains for degenerate fits', () => {
    const data = snapshot([profile('a', 0), profile('b', 1), profile('c', 2)]);
    expect(() => parseSnapshot({ ...data, profiles: [...data.profiles, data.profiles[0]] })).toThrow(/duplicate/i);
    const fit = fitCohort(data, rule);
    for (const method of ['category', 'euclidean', 'cosine'] as const) {
      const ranking = fit.rank('a', method);
      if (ranking.status !== 'ok') throw new Error(ranking.reason);
      for (const row of ranking.candidates) {
        const sum = row.features.reduce((total, feature) => total + feature.contribution, 0);
        expect(sum).toBeCloseTo(method === 'cosine' ? row.distance : row.distance ** 2, 12);
      }
    }
    expect(fit.rank('b', 'cosine')).toMatchObject({ reason: 'zero_norm' });
    const constant = fitCohort(snapshot([profile('a', 0), profile('b', 0), profile('c', 0)]), rule);
    expect(constant.percentile('a', metric)).toMatchObject({ percentile: 50 });
    expect(constant.rank('a', 'euclidean')).toMatchObject({ reason: 'constant_feature' });
  });
});
