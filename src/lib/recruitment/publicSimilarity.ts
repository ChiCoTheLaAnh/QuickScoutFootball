import registry from '../../../research/statistical-foundation/wyscout-registry.v1.json';
import { fitCohort } from '../statistics/engine';
import type { Observation, StatisticalSnapshot } from '../statistics/snapshot';
import { filterCohort, type CohortFilters } from './cohort';
import type { Player, Study } from './wyscout';

export function missingSimilarityMetrics(metrics: Study['metrics'], player: Player) {
  return metrics.filter(({ key }) => player.values[key] === null);
}

export function overallRanks<T extends { playerId: string; distance: number }>(candidates: T[]) {
  let rank = 0;
  return [...candidates].sort((a, b) => a.distance - b.distance || Number(a.playerId) - Number(b.playerId))
    .map((candidate, index, rows) => {
      if (candidate.distance !== rows[index - 1]?.distance) rank = index + 1;
      return { ...candidate, rank };
    });
}

export function distanceLabels(candidates: { distance: number }[]) {
  const distances = [...new Set(candidates.map(row => row.distance))];
  for (let precision = 6; precision <= 16; precision++) {
    const labels = distances.map(distance => distance.toFixed(precision));
    if (new Set(labels).size === distances.length && distances.every((distance, i) => !distance || Number(labels[i]))) {
      return new Map(distances.map((distance, i) => [distance, labels[i]]));
    }
  }
  return new Map(distances.map(distance => [distance, String(distance)]));
}

export function createPublicSimilarity(study: Study) {
  const seasonId = 'wyscout:2017-18';
  const metricIds = registry.metrics.map(metric => metric.id);
  const snapshot: StatisticalSnapshot = {
    schemaVersion: 1, provider: 'wyscout', datasetId: 'wyscout-salah-2017-18.v1',
    // The server loader verifies the frozen release before passing it to the workspace.
    sourceDigest: '08859017c024dd07261808506f801d704e63810b6d92bc7ba677cde5ea30a254',
    publication: 'research-only', registry,
    seasons: [{ id: seasonId, label: study.season }],
    competitionSeasons: Object.keys(study.competitionFixtures).map(league => ({
      competitionId: league, id: league, seasonId,
    })),
    profiles: study.profiles.map(player => ({
      playerId: String(player.id), name: player.name, seasonId,
      position: 'Forward', positionTags: ['wide-forward'],
      minutes: { status: 'observed', value: player.minutes },
      stints: player.clubs.map(club => ({
        clubId: String(club.id), competitionId: club.league, competitionSeasonId: club.league,
      })),
      metrics: Object.fromEntries(study.metrics.map(({ key }): [string, Observation] => {
        const value = player.values[key];
        return [`wyscout2017.${key}.v1`, value === null
          ? { status: 'missing', reason: key === 'npg90' ? 'unreconciled_score' : 'source_missing' }
          : { status: 'observed', value }];
      })),
    })),
  };
  const fit = fitCohort(snapshot, {
    id: 'wyscout.wide-forwards.v1', seasonId, position: 'Forward', positionTag: 'wide-forward',
    minimumMinutes: 1200, minimumReferenceSize: 20, metricIds,
  });
  if (fit.eligibleSize !== 152 || fit.referenceSize !== 151) throw new Error('Unexpected public similarity cohort');
  return {
    eligibleSize: fit.eligibleSize,
    referenceSize: fit.referenceSize,
    rank(target: number) {
      const result = fit.rank(String(target), 'category');
      return result.status === 'ok' ? { ...result, candidates: overallRanks(result.candidates) } : result;
    },
  };
}

type Ranking = ReturnType<ReturnType<typeof createPublicSimilarity>['rank']>;
export type SimilarityCandidate = Extract<Ranking, { status: 'ok' }>['candidates'][number];

export function filterSimilarity<T extends { playerId:string }>(
  study: Study, target: number, ranking: T[], filters: CohortFilters, query: string,
) {
  const matching = filterCohort(study.profiles, filters, query).filter(player => player.id !== target);
  const ids = new Set(matching.map(player => String(player.id)));
  return {
    ranked: ranking.filter(row => ids.has(row.playerId)),
    unranked: matching.filter(player => missingSimilarityMetrics(study.metrics, player).length > 0),
  };
}

export function similarityEvidence(
  metrics: Study['metrics'], reference: Player, candidate: Player, features: SimilarityCandidate['features'],
) {
  const terms = new Map(features.map(feature => [feature.metricId, feature.contribution]));
  return metrics.map(metric => {
    const referenceValue = reference.values[metric.key];
    const candidateValue = candidate.values[metric.key];
    return {
      metric, referenceValue, candidateValue,
      referencePercentile: reference.percentiles[metric.key],
      candidatePercentile: candidate.percentiles[metric.key],
      difference: candidateValue === null || referenceValue === null ? null : candidateValue - referenceValue,
      contribution: terms.get(`wyscout2017.${metric.key}.v1`)!,
    };
  });
}
