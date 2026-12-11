import { maxComparisonPlayers, type AnalyticsState, type HistoricalMetric, type MetricSort } from './analyticsState';
import type { Player } from './wyscout';

export const studyPath = '/dashboard/recruitment';
export const briefPath = studyPath + '/brief';
export const explorerPath = studyPath + '/explorer';
export const profilePath = studyPath + '/profile';
export const comparisonPath = studyPath + '/comparison';
export const similarityPath = studyPath + '/similarity';

export const metricDefinitions: Record<HistoricalMetric, string> = {
  npg90: 'Attributed non-penalty goals excluding own goals and goalkeeper mirror events.',
  np_shots90: 'Attributed non-penalty shots, direct free-kick shots and goal-tagged corners, excluding own goals.',
  sot90: 'Attributed shots on target by goal tag or in-goal location; includes penalties.',
  key_passes90: 'Attributed events tagged 302, counted once per event.',
  progressive90: 'Attributed completed open-play passes moving at least 10 points forward on the provider x-axis.',
  completion_pct: 'Provider-tagged completed event-type 8 passes as a share of event-type 8 attempts.',
  interceptions90: 'Attributed events tagged 1401 across event types.',
};

export const presetDetails: Record<AnalyticsState['preset'], {label: string; metrics: HistoricalMetric[]; scope?: string}> = {
  overview: {label:'Overview',metrics:['npg90','key_passes90','progressive90']},
  scoring: {label:'Scoring',metrics:['npg90','np_shots90','sot90'],scope:'Shots on target include penalties.'},
  creation: {label:'Creation',metrics:['key_passes90'],scope:'Creation coverage is limited to tagged key passes.'},
  progression: {label:'Progression',metrics:['progressive90','completion_pct'],scope:'Progression covers completed forward-progress passes from open play. Completion includes all event-type 8 passes.'},
  defending: {label:'Defending',metrics:['interceptions90'],scope:'Defensive coverage is limited to tagged interceptions.'},
  custom: {label:'Custom',metrics:[]},
};

export function activeMetrics({ preset, columns }: AnalyticsState) {
  return preset === 'custom' ? columns : presetDetails[preset].metrics;
}

export function sortPlayers(players: Player[], sort: MetricSort | null) {
  return [...players].sort((a,b) => {
    if (!sort) return a.name.localeCompare(b.name,'en') || a.id-b.id;
    const group = sort.mode === 'raw' ? 'values' : 'percentiles';
    const left = a[group][sort.metric], right = b[group][sort.metric];
    if (left === null || right === null) return Number(left === null)-Number(right === null) || a.id-b.id;
    return (sort.direction === 'asc' ? left-right : right-left) || a.id-b.id;
  });
}

export function toggleComparison(state: AnalyticsState, player: number) {
  if (state.players.includes(player)) return {
    ...state, players: state.players.filter(id => id !== player),
    reference: state.reference === player ? null : state.reference,
  };
  return state.players.length < maxComparisonPlayers ? {...state, players:[...state.players,player]} : state;
}

export const formatValue = (value: number | null, digits = 2) =>
  value === null ? 'Unavailable' : value.toLocaleString('en', { maximumFractionDigits:digits });

export const formatDelta = (value: number, digits = 2) =>
  value.toLocaleString('en', { signDisplay:'exceptZero', maximumFractionDigits:digits });
