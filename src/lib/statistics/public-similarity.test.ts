import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { loadStudy } from '../recruitment/wyscout';
import { fitCohort } from './engine';
import type { Observation, StatisticalSnapshot } from './snapshot';
import registry from '../../../research/statistical-foundation/wyscout-registry.v1.json';
import protocol from '../../../research/statistical-foundation/similarity-protocol.v1.json';
import { cohorts } from '../../../research/statistical-foundation/wyscout-adapter';

const study = loadStudy();
const rule = cohorts[2];
const snapshot: StatisticalSnapshot = {
  schemaVersion: 1, provider: 'wyscout', datasetId: 'offline-release-validation',
  sourceDigest: protocol.releaseSha256, publication: 'research-only', registry,
  seasons: [{ id: rule.seasonId, label: study.season }],
  competitionSeasons: Object.keys(study.competitionFixtures).map(league => ({
    competitionId: league, id: league, seasonId: rule.seasonId,
  })),
  profiles: study.profiles.map(player => ({
    playerId: String(player.id), name: player.name, seasonId: rule.seasonId,
    position: 'Forward', positionTags: ['wide-forward'],
    minutes: { status: 'observed', value: player.minutes },
    stints: player.clubs.map(club => ({
      clubId: String(club.id), competitionId: club.league, competitionSeasonId: club.league,
    })),
    metrics: Object.fromEntries(study.metrics.map(({ key }): [string, Observation] => {
      const value = player.values[key];
      return [`wyscout2017.${key}.v1`, value === null
        ? { status: 'missing', reason: 'unreconciled_score' } : { status: 'observed', value }];
    })),
  })),
};

function stableRanks<T extends { playerId: string; distance: number }>(candidates: T[]) {
  let rank = 0;
  return [...candidates].sort((a,b) => a.distance - b.distance || Number(a.playerId) - Number(b.playerId))
    .map((candidate, index, rows) => {
      if (candidate.distance !== rows[index - 1]?.distance) rank = index + 1;
      return { ...candidate, rank };
    });
}

it('uses numeric IDs for exact ties and leaves near ties distinct', () => {
  const items = [{ playerId:'2', distance:1 }, { playerId:'10', distance:1 },
    { playerId:'1', distance:1 + 1e-12 }];
  expect(stableRanks(items).map(row => [row.playerId,row.rank])).toEqual([['2',1],['10',1],['1',3]]);
});

it('checks the public cohort, full pair matrix and filtered subsets', () => {
  const fit = fitCohort(snapshot, rule);
  const reversed = fitCohort({ ...snapshot, profiles: [...snapshot.profiles].reverse() }, rule);
  expect([fit.eligibleSize,fit.referenceSize]).toEqual([protocol.eligible,protocol.complete]);
  const incomplete = study.profiles.find(row => row.values.npg90 === null)!;
  expect(fit.rank(String(incomplete.id), 'category')).toMatchObject({ status:'evidence_gap', reason:'incomplete_profile' });
  const complete = study.profiles.filter(row => study.metrics.every(metric => row.values[metric.key] !== null));
  const columns = study.metrics.map(metric => {
    const values = complete.map(player => player.values[metric.key]!);
    const center = values.reduce((a,b) => a+b,0) / values.length;
    return { center, spread: Math.sqrt(values.reduce((sum,value) => sum + (value-center)**2,0) / values.length) };
  });
  const byId = new Map(snapshot.profiles.map(row => [row.playerId,row]));
  const matrix = new Map<string, ReturnType<typeof stableRanks<{
    playerId: string; distance: number; features: { contribution: number; standardizedDelta: number }[];
  }>>>();
  const transferred = snapshot.profiles.find(row => new Set(row.stints.map(stint => stint.competitionId)).size > 1)!;
  const firstStint = transferred.stints[0];
  const otherStint = transferred.stints.find(stint => stint.competitionId !== firstStint.competitionId)!;
  expect(transferred.stints.some(stint => stint.clubId === firstStint.clubId
    && stint.competitionId === otherStint.competitionId)).toBe(false);
  let nativeTieOrderDifferences = 0;
  let filterChecks = 0;
  let maxReverseDifference = 0;
  for (const player of complete) {
    const id = String(player.id);
    const result = fit.rank(id,'category');
    const repeat = reversed.rank(id,'category');
    if (result.status !== 'ok' || repeat.status !== 'ok') throw new Error('Missing target results');
    const ranked = stableRanks(result.candidates);
    const repeated = stableRanks(repeat.candidates);
    expect(ranked).toHaveLength(protocol.complete - 1);
    expect(result.excludedForEvidence).toBe(1);
    expect(ranked.some(row => [id,String(incomplete.id)].includes(row.playerId))).toBe(false);
    expect(repeated.map(row => [row.playerId,row.rank])).toEqual(ranked.map(row => [row.playerId,row.rank]));
    if (result.candidates.some((row,index) => row.playerId !== ranked[index].playerId)) nativeTieOrderDifferences++;
    for (const [index,row] of ranked.entries()) {
      maxReverseDifference = Math.max(maxReverseDifference,Math.abs(row.distance - repeated[index].distance));
    }
    matrix.set(id,ranked);
    const { clubId, competitionId } = byId.get(id)!.stints[0];
    for (const filter of [{ clubId }, { competitionId }, { clubId,competitionId,minimumMinutes:1500 },
      { clubId,competitionId:'absent' }, { minimumMinutes:2000 },
      { clubId:firstStint.clubId,competitionId:otherStint.competitionId }]) {
      const matches = (candidate: string) => {
        const row = byId.get(candidate)!;
        return row.minutes.status === 'observed' && row.minutes.value >= (filter.minimumMinutes ?? 0)
          && row.stints.some(stint => (!filter.clubId || stint.clubId === filter.clubId)
            && (!filter.competitionId || stint.competitionId === filter.competitionId));
      };
      const expected = ranked.filter(row => matches(row.playerId));
      const filtered = fit.rank(id,'category',filter);
      expect(filtered.referenceSize).toBe(protocol.complete);
      expect(filtered.excludedForEvidence).toBe(Number(matches(String(incomplete.id))));
      if (filtered.status === 'ok') {
        const overallRanks = new Map(ranked.map(row => [row.playerId,row.rank]));
        expect(stableRanks(filtered.candidates).map(row => ({ ...row, rank:overallRanks.get(row.playerId) }))).toEqual(expected);
      } else {
        expect(expected).toHaveLength(0);
        expect(filtered.reason).toBe('no_candidates');
      }
      filterChecks++;
    }
  }
  const published = new Map(study.profiles.map(row => [String(row.id), row]));
  const outputTolerance = protocol.publishedOutputRoundingBound + protocol.arithmeticTolerance;
  for (const candidate of matrix.get(String(study.targetId))!) {
    const frozen = published.get(candidate.playerId)!;
    expect(candidate.rank).toBe(frozen.ranks!.category);
    expect(Math.abs(candidate.distance-frozen.scores!.category)).toBeLessThanOrEqual(outputTolerance);
    const terms = candidate.features.map(feature => feature.contribution);
    const errors = study.metrics.map(({key},index) => Math.abs(terms[index]-frozen.squaredContributions![key]));
    expect(Math.max(...errors)).toBeLessThanOrEqual(outputTolerance);
  }
  let maxSymmetry = 0;
  let maxReconciliation = 0;
  for (const [id,rows] of matrix) {
    for (const row of rows) {
      const reverse = matrix.get(row.playerId)!.find(other => other.playerId === id)!;
      maxSymmetry = Math.max(maxSymmetry, Math.abs(row.distance-reverse.distance),
        ...row.features.map((feature,i) => Math.abs(feature.contribution-reverse.features[i].contribution)));
      maxReconciliation = Math.max(maxReconciliation, Math.abs(row.distance**2-row.features.reduce((sum,feature) => sum+feature.contribution,0)));
    }
  }
  expect(Math.max(maxSymmetry,maxReconciliation,maxReverseDifference)).toBeLessThanOrEqual(protocol.arithmeticTolerance);
  const output = process.env.V5_PUBLIC_SIMILARITY_OUTPUT;
  if (output) writeFileSync(output, JSON.stringify({
    columns, rows:Object.fromEntries(matrix), filterChecks, nativeTieOrderDifferences,
    maxSymmetry,maxReconciliation,maxReverseDifference,
  }));
});
