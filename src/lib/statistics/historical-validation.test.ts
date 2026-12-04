import { writeFile } from 'node:fs/promises';
import { expect, test } from 'vitest';
import { fitCohort, type SimilarityMethod } from './engine';
import { cohorts, wyscoutAdapter } from '../../../research/statistical-foundation/wyscout-adapter';

const output = process.env.V5_VALIDATION_OUTPUT;
const methods: SimilarityMethod[] = ['category', 'euclidean', 'cosine'];

function timing(samples: number[]) {
  const sorted = samples.sort((left, right) => left - right);
  return {
    queries: sorted.length,
    medianMs: sorted[Math.ceil(sorted.length / 2) - 1],
    p95Ms: sorted[Math.ceil(sorted.length * 0.95) - 1],
  };
}

test.skipIf(!output)('benchmarks and records all eligible historical target queries', async () => {
  const snapshot = await wyscoutAdapter().loadSnapshot();
  expect(snapshot.profiles).toHaveLength(2571);
  const profiles = new Map(snapshot.profiles.map(profile => [profile.playerId, profile]));
  const result = cohorts.map(rule => {
    const start = performance.now();
    const fit = fitCohort(snapshot, rule);
    const fitMs = performance.now() - start;
    const timings = methods.map(() => [] as number[]);
    let filterChecks = 0;
    const targets = snapshot.profiles.filter(profile =>
      profile.position === rule.position && profile.minutes.status === 'observed' &&
      profile.minutes.value >= rule.minimumMinutes && (!rule.positionTag || profile.positionTags?.includes(rule.positionTag))
    );
    const queries = targets.map(profile => {
      const percentiles = rule.metricIds.map(id => {
        const result = fit.percentile(profile.playerId, id);
        return result.status === 'ok' ? [result.percentile, result.referenceSize] : [null, result.referenceSize];
      });
      const rankings = methods.map((method, index) => {
        const before = performance.now();
        const ranking = fit.rank(profile.playerId, method);
        if (ranking.status !== 'ok') return ranking.reason;
        timings[index].push(performance.now() - before);
        const filter = profile.stints[0];
        const filtered = fit.rank(profile.playerId, method, filter);
        const subset = ranking.candidates.filter(candidate =>
          profiles.get(candidate.playerId)!.stints.some(stint =>
            stint.clubId === filter.clubId && stint.competitionId === filter.competitionId));
        const sameCandidates = filtered.status === 'ok'
          ? JSON.stringify(filtered.candidates) === JSON.stringify(subset) : subset.length === 0;
        if (filtered.referenceSize !== ranking.referenceSize || !sameCandidates) {
          throw new Error(`Candidate filter refitted ${rule.id} for ${profile.playerId}`);
        }
        filterChecks++;
        return {
          count: ranking.candidates.length,
          neighbors: ranking.candidates.slice(0, 10).map(row => [
            row.playerId, row.distance, row.features.map(feature => feature.contribution),
          ]),
        };
      });
      return { playerId: profile.playerId, percentiles, rankings };
    });

    return { id: rule.id, eligible: fit.eligibleSize, complete: fit.referenceSize,
      fitMs, benchmarks: timings.map(timing), filterChecks, queries };
  });
  await writeFile(output!, JSON.stringify({ node: process.version, platform: process.platform, arch: process.arch, result }));
}, 60_000);
