import { defaultCohortFilters, normalizeCandidateQuery, readCohortFilters, writeCohortFilters } from './cohort';

export const historicalMetrics = ['npg90', 'np_shots90', 'sot90', 'key_passes90', 'progressive90', 'completion_pct', 'interceptions90'] as const;
export type HistoricalMetric = typeof historicalMetrics[number];
export const presets = ['overview', 'scoring', 'creation', 'progression', 'defending', 'custom'] as const;
export const displayModes = ['both', 'raw', 'percentile'] as const;
export type MetricSort = { metric: HistoricalMetric; mode: 'raw' | 'percentile'; direction: 'asc' | 'desc' };
export const profileSections = ['overview', 'performance', 'similar', 'comparison'] as const;
export const maxComparisonPlayers = 5;

export const analyticsVersion = '1';
export const analyticsSessionKey = 'quickscout.analytics.v1';

export interface AnalyticsState {
  version: typeof analyticsVersion;
  dataset: 'wyscout-public';
  season: '2017/18';
  cohort: 'wide-forwards';
  filters: ReturnType<typeof readCohortFilters>;
  query: string;
  player: number | null;
  compare: number | null;
  metric: HistoricalMetric;
  x: HistoricalMetric;
  y: HistoricalMetric;
  labView: 'scatter' | 'distribution';
  labCustom: boolean;
  preset: typeof presets[number];
  columns: HistoricalMetric[];
  display: typeof displayModes[number];
  sort: MetricSort | null;
  players: number[];
  reference: number | null;
  similarityReference: number | null;
  similarityCandidate: number | null;
  section: typeof profileSections[number];
}

const keys = ['av', 'league', 'club', 'q', 'minMinutes', 'minWideShare', 'completeOnly', 'player', 'compare', 'metric', 'x', 'y', 'labView', 'labCustom', 'preset', 'columns', 'display', 'metricSort', 'players', 'reference', 'similarityReference', 'similarityCandidate', 'section'];
export function hasAnalyticsState(params: URLSearchParams) {
  return keys.some(key => params.has(key));
}

function metric(value: string | null, fallback: HistoricalMetric): HistoricalMetric {
  return historicalMetrics.find(item => item === value) ?? fallback;
}

function identity(value: string | null) {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function readAnalyticsState(input: URLSearchParams): AnalyticsState {
  const params = input.has('av') && input.get('av') !== analyticsVersion ? new URLSearchParams() : input;
  const player = identity(params.get('player'));
  const compare = identity(params.get('compare'));
  const x = metric(params.get('x'), 'np_shots90');
  const y = metric(params.get('y'), 'npg90');
  const [sortKey, sortMode, direction, extra] = (params.get('metricSort') ?? '').split('.');
  const sortMetric = historicalMetrics.find(item => item === sortKey);
  const players = [...new Set(params.has('players')
    ? (params.get('players') ?? '').split(',').map(identity).filter(id => id !== null)
    : compare ? [player, compare].filter(id => id !== null) : [])].slice(0, maxComparisonPlayers);
  const reference = identity(params.get('reference'));
  return {
    version: analyticsVersion, dataset: 'wyscout-public', season: '2017/18', cohort: 'wide-forwards',
    filters: readCohortFilters(params), query: normalizeCandidateQuery(params.get('q') ?? '').slice(0, 100).trimEnd(),
    player, compare: compare === player ? null : compare, metric: metric(params.get('metric'), 'npg90'),
    x, y: x === y ? x === 'npg90' ? 'np_shots90' : 'npg90' : y,
    labView: params.get('labView') === 'distribution' || params.get('view') === 'distribution' ? 'distribution' : 'scatter',
    labCustom: params.get('labCustom') === '1',
    preset: presets.find(value => value === params.get('preset')) ?? 'overview',
    columns: [...new Set((params.get('columns') ?? '').split(',')
      .map(key => historicalMetrics.find(item => item === key)).filter(key => key !== undefined))],
    display: displayModes.find(value => value === params.get('display')) ?? 'both',
    sort: sortMetric && extra === undefined && (sortMode === 'raw' || sortMode === 'percentile') &&
      (direction === 'asc' || direction === 'desc') ? { metric: sortMetric, mode: sortMode, direction } : null,
    players,
    reference: reference !== null && players.includes(reference) ? reference : null,
    similarityReference: identity(params.get('similarityReference')),
    similarityCandidate: identity(params.get('similarityCandidate')),
    section: profileSections.find(value => value === params.get('section')) ?? 'overview',
  };
}

export function hasCustomCandidateFilters({ filters, query }: AnalyticsState) {
  return Boolean(query) || (Object.keys(defaultCohortFilters) as (keyof typeof filters)[])
    .some(key => filters[key] !== defaultCohortFilters[key]);
}

export function writeAnalyticsState(state: AnalyticsState) {
  const params = writeCohortFilters(new URLSearchParams({ av: analyticsVersion }), state.filters);
  const { player, compare, metric, x, y, query } = state;
  if (player) params.set('player', String(player));
  if (compare && compare !== player) params.set('compare', String(compare));
  if (query) params.set('q', query);
  params.set('metric', metric);
  params.set('x', x);
  params.set('y', y);
  if (state.labView === 'distribution') params.set('labView', state.labView);
  if (state.labCustom) params.set('labCustom', '1');
  if (state.preset !== 'overview') params.set('preset', state.preset);
  if (state.columns.length) params.set('columns', state.columns.join(','));
  if (state.display !== 'both') params.set('display', state.display);
  if (state.sort) params.set('metricSort', [state.sort.metric, state.sort.mode, state.sort.direction].join('.'));
  if (state.players.length || compare) params.set('players', state.players.join(','));
  if (state.reference !== null) params.set('reference', String(state.reference));
  if (state.similarityReference != null) params.set('similarityReference', String(state.similarityReference));
  if (state.similarityCandidate != null) params.set('similarityCandidate', String(state.similarityCandidate));
  if (state.section !== 'overview') params.set('section', state.section);
  return params;
}

export function analyticsHref(path: string, state: AnalyticsState, options: { tab?: string; player?: number } = {}) {
  const params = writeAnalyticsState({ ...state, player: options.player ?? state.player });
  if (options.tab) params.set('tab', options.tab);
  return path + '?' + params.toString();
}
