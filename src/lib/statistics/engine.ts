import { parseSnapshot, type Observation, type Profile, type StatisticalSnapshot } from './snapshot';

export interface CohortRule {
  id: string;
  seasonId: string;
  position: string;
  minimumMinutes: number;
  minimumReferenceSize: number;
  metricIds: readonly string[];
  positionTag?: string;
}

export interface CandidateFilters {
  competitionId?: string;
  clubId?: string;
  minimumMinutes?: number;
}

export type SimilarityMethod = 'category' | 'euclidean' | 'cosine';
type MissingReason = Extract<Observation, { status: 'missing' }>['reason'];
type GapReason = MissingReason | 'unsupported_metric' | 'ineligible_profile' | 'sparse_reference' |
  'constant_feature' | 'zero_norm' | 'incomplete_profile' | 'no_candidates';
interface Gap {
  status: 'evidence_gap';
  reason: GapReason;
  referenceSize: number;
  metricIds?: readonly string[];
}

const gap = (reason: GapReason, referenceSize: number, metricIds?: readonly string[]): Gap =>
  ({ status: 'evidence_gap', reason, referenceSize, ...(metricIds ? { metricIds } : {}) });

const value = (observation?: Observation) =>
  observation?.status === 'observed' ? observation.value : undefined;

function bound(sorted: readonly number[], target: number, upper: boolean) {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (sorted[mid] < target || (upper && sorted[mid] === target)) low = mid + 1;
    else high = mid;
  }
  return low;
}

function matches(profile: Profile, filter: CandidateFilters) {
  return (value(profile.minutes) ?? 0) >= (filter.minimumMinutes ?? 0) &&
    profile.stints.some(stint => (!filter.clubId || filter.clubId === stint.clubId) &&
      (!filter.competitionId || filter.competitionId === stint.competitionId));
}

const sum = (numbers: readonly number[]) => numbers.reduce((total, number) => total + number, 0);

export function fitCohort(snapshot: StatisticalSnapshot, rule: CohortRule) {
  const data = parseSnapshot(snapshot);
  if (!Number.isInteger(rule.minimumReferenceSize) || rule.minimumReferenceSize < 2 ||
      !Number.isFinite(rule.minimumMinutes) || rule.minimumMinutes <= 0 ||
      !rule.id || !rule.position || !data.seasons.some(season => season.id === rule.seasonId)) {
    throw new Error('Invalid reference cohort rule');
  }
  const metricIds = [...rule.metricIds];
  const definitions = new Map(data.registry.metrics.map(metric => [metric.id, metric]));
  if (!metricIds.length || new Set(metricIds).size !== metricIds.length ||
      metricIds.some(id => !definitions.has(id))) throw new Error('Invalid reference metric definitions');


  const eligible = data.profiles.filter(profile =>
    profile.seasonId === rule.seasonId && profile.position === rule.position &&
    (value(profile.minutes) ?? 0) >= rule.minimumMinutes &&
    (!rule.positionTag || profile.positionTags?.includes(rule.positionTag)));
  const profiles = new Map(eligible.map(profile => [profile.playerId, profile]));
  const complete = eligible.flatMap(profile => {
    const row = metricIds.map(id => value(profile.metrics[id]));
    return row.every(number => number !== undefined) ? [{ profile, row }] : [];
  });
  const referenceSize = complete.length;
  const minimumSize = rule.minimumReferenceSize;
  const percentilePopulations = new Map(data.registry.metrics.map(metric => [
    metric.id, eligible.flatMap(profile => {
      const number = value(profile.metrics[metric.id]);
      return number === undefined ? [] : [number];
    }).sort((left, right) => left - right),
  ]));
  const columns = metricIds.map((id, index) => {
    const numbers = complete.map(item => item.row[index]);
    const center = sum(numbers) / referenceSize;
    const spread = numbers.every(number => number === numbers[0]) ? 0 :
      Math.sqrt(sum(numbers.map(number => (number - center) ** 2)) / referenceSize);
    return { id, center, spread, category: definitions.get(id)!.category };
  });
  const constant = columns.filter(column => !Number.isFinite(column.spread) || column.spread === 0);
  const counts = new Map<string, number>();
  for (const column of columns) counts.set(column.category, (counts.get(column.category) ?? 0) + 1);
  const weights = columns.map(column => 1 / (counts.size * counts.get(column.category)!));
  const vectors = referenceSize >= minimumSize && !constant.length ? complete.map(({ profile, row }) => {
    const z = row.map((number, index) => (number - columns[index].center) / columns[index].spread);
    return { profile, row, z, norm: Math.hypot(...z) };
  }) : [];
  const byId = new Map(vectors.map(vector => [vector.profile.playerId, vector]));

  function percentile(playerId: string, metricId: string) {
    const sorted = percentilePopulations.get(metricId);
    if (!sorted) return gap('unsupported_metric', 0, [metricId]);
    const profile = profiles.get(playerId);
    if (!profile) return gap('ineligible_profile', sorted.length);
    const observation = profile.metrics[metricId];
    if (observation?.status !== 'observed') {
      return gap(observation?.status === 'missing' ? observation.reason : 'unsupported_metric', sorted.length, [metricId]);
    }
    if (sorted.length < minimumSize) return gap('sparse_reference', sorted.length, [metricId]);
    const lower = bound(sorted, observation.value, false);
    const upper = bound(sorted, observation.value, true);
    return { status: 'ok' as const, value: observation.value, referenceSize: sorted.length,
      percentile: 100 * (lower + upper) / (2 * sorted.length) };
  }

  function rank(targetId: string, method: SimilarityMethod, filters: CandidateFilters = {}) {
    const profile = profiles.get(targetId);
    if (!profile) return gap('ineligible_profile', referenceSize);
    const missing = metricIds.filter(id => value(profile.metrics[id]) === undefined);
    if (missing.length) return gap('incomplete_profile', referenceSize, missing);
    if (referenceSize < minimumSize) return gap('sparse_reference', referenceSize);
    if (constant.length) return gap('constant_feature', referenceSize, constant.map(column => column.id));
    const target = byId.get(targetId)!;
    if (method === 'cosine' && target.norm === 0) return gap('zero_norm', referenceSize);

    let excludedForEvidence = eligible.filter(candidate => candidate.playerId !== targetId &&
      matches(candidate, filters) && !byId.has(candidate.playerId)).length;
    const candidates = vectors.flatMap(candidate => {
      if (candidate === target || !matches(candidate.profile, filters)) return [];
      if (method === 'cosine' && candidate.norm === 0) {
        excludedForEvidence++;
        return [];
      }
      const features = columns.map(({ id }, i) => {
        const delta = candidate.z[i] - target.z[i];
        const contribution = method === 'cosine'
          ? 0.5 * (candidate.z[i] / candidate.norm - target.z[i] / target.norm) ** 2
          : delta ** 2 * (method === 'category' ? weights[i] : 1);
        return { metricId: id, targetValue: target.row[i], candidateValue: candidate.row[i],
          standardizedDelta: delta, contribution };
      });
      const total = sum(features.map(feature => feature.contribution));
      return [{ playerId: candidate.profile.playerId, distance: method === 'cosine' ? total : Math.sqrt(total), features }];
    });
    candidates.sort((left, right) => left.distance - right.distance ||
      (left.playerId < right.playerId ? -1 : Number(left.playerId !== right.playerId)));
    return candidates.length
      ? { status: 'ok' as const, referenceSize, excludedForEvidence, candidates }
      : { ...gap('no_candidates', referenceSize), excludedForEvidence };
  }

  return {
    context: { cohortId: rule.id, seasonId: rule.seasonId, position: rule.position, datasetId: data.datasetId,
      sourceDigest: data.sourceDigest, registryVersion: data.registry.version, provider: data.provider,
      minimumMinutes: rule.minimumMinutes, minimumReferenceSize: minimumSize, positionTag: rule.positionTag, metricIds },
    eligibleSize: eligible.length,
    referenceSize,
    percentile,
    rank,
  };
}
