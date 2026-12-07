import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { loadStudy } from '../recruitment/wyscout';
import { createPublicSimilarity, distanceLabels, filterSimilarity, overallRanks, similarityEvidence } from '../recruitment/publicSimilarity';
import { defaultCohortFilters } from '../recruitment/cohort';
import protocol from '../../../research/statistical-foundation/similarity-protocol.v1.json';

const study = loadStudy();

it('uses numeric IDs for exact ties and leaves near ties distinct', () => {
  const items = [{ playerId:'10', distance:1 }, { playerId:'2', distance:1 },
    { playerId:'1', distance:1 + 1e-12 }];
  expect(overallRanks(items).map(row => [row.playerId,row.rank])).toEqual([['2',1],['10',1],['1',3]]);
  const labels = distanceLabels(items);
  expect(labels.get(1)).not.toEqual(labels.get(1 + 1e-12));
  const tiny = distanceLabels([{distance:0}, {distance:1e-20}]);
  expect(tiny.get(0)).not.toEqual(tiny.get(1e-20));
});

it('checks the public cohort, full pair matrix and filtered subsets', () => {
  const fit = createPublicSimilarity(study);
  const reversed = createPublicSimilarity({ ...study, profiles: [...study.profiles].reverse() });
  expect([fit.eligibleSize,fit.referenceSize]).toEqual([protocol.eligible,protocol.complete]);
  const incomplete = study.profiles.find(row => row.values.npg90 === null)!;
  expect(fit.rank(incomplete.id)).toMatchObject({ status:'evidence_gap', reason:'incomplete_profile' });
  const complete = study.profiles.filter(row => study.metrics.every(metric => row.values[metric.key] !== null));
  const columns = study.metrics.map(metric => {
    const values = complete.map(player => player.values[metric.key]!);
    const center = values.reduce((a,b) => a+b,0) / values.length;
    return { center, spread: Math.sqrt(values.reduce((sum,value) => sum + (value-center)**2,0) / values.length) };
  });
  const byId = new Map(study.profiles.map(row => [String(row.id),row]));
  const matrix = new Map<string, ReturnType<typeof overallRanks<{
    playerId: string; distance: number; features: { contribution: number; standardizedDelta: number }[];
  }>>>();
  const transferred = study.profiles.find(row => new Set(row.clubs.map(stint => stint.league)).size > 1)!;
  const firstStint = transferred.clubs[0];
  const otherStint = transferred.clubs.find(stint => stint.league !== firstStint.league)!;
  let filterChecks = 0;
  let maxReverseDifference = 0;
  for (const player of complete) {
    const id = String(player.id);
    const result = fit.rank(player.id);
    const repeat = reversed.rank(player.id);
    if (result.status !== 'ok' || repeat.status !== 'ok') throw new Error('Missing target results');
    const ranked = result.candidates;
    const repeated = repeat.candidates;
    expect(ranked).toHaveLength(protocol.complete - 1);
    expect(result.excludedForEvidence).toBe(1);
    expect(ranked.some(row => [id,String(incomplete.id)].includes(row.playerId))).toBe(false);
    expect(repeated.map(row => [row.playerId,row.rank])).toEqual(ranked.map(row => [row.playerId,row.rank]));
    for (const [index,row] of ranked.entries()) {
      maxReverseDifference = Math.max(maxReverseDifference,Math.abs(row.distance - repeated[index].distance));
    }
    matrix.set(id,ranked);
    const { name:club, league } = player.clubs[0];
    for (const patch of [{club}, {league}, {club,league,minMinutes:1500}, {club,league:'absent'},
      {minMinutes:2000}, {club:firstStint.name,league:otherStint.league}]) {
      const filters = {...defaultCohortFilters,...patch};
      const matches = (candidate: string) => {
        const row = byId.get(candidate)!;
        return row.minutes >= filters.minMinutes && row.clubs.some(stint =>
          (!filters.club || stint.name === filters.club) && (!filters.league || stint.league === filters.league));
      };
      const filtered = filterSimilarity(study, player.id, ranked, filters, '');
      expect(filtered.ranked).toEqual(ranked.filter(row => matches(row.playerId)));
      expect(filtered.unranked.map(row => row.id)).toEqual(matches(String(incomplete.id)) ? [incomplete.id] : []);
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
    columns, rows:Object.fromEntries(matrix), filterChecks,
    maxSymmetry,maxReconciliation,maxReverseDifference,
  }));
});

it('preserves released percentiles and reconciles zero evidence', () => {
  const player = study.profiles.find(row => row.id === study.targetId)!;
  const result = createPublicSimilarity(study).rank(player.id);
  if (result.status !== 'ok') throw new Error('Expected Salah rankings');
  const candidate = study.profiles.find(row => row.id === Number(result.candidates[0].playerId))!;
  const evidence = similarityEvidence(study.metrics, player, candidate, result.candidates[0].features);
  expect(evidence.map(row => row.referencePercentile)).toEqual(study.metrics.map(metric => player.percentiles[metric.key]));
  expect(evidence.map(row => row.candidatePercentile)).toEqual(study.metrics.map(metric => candidate.percentiles[metric.key]));
  const zero = similarityEvidence(study.metrics, player, player,
    result.candidates[0].features.map(feature => ({...feature, contribution:0})));
  expect(zero.every(row => row.difference === 0 && row.contribution === 0)).toBe(true);
});
