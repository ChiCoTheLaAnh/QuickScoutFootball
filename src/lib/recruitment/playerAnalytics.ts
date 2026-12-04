import { maxComparisonPlayers, type AnalyticsState, type HistoricalMetric, type MetricSort } from './analyticsState';
import type { Player } from './wyscout';

export const studyPath = '/dashboard/recruitment';
export const explorerPath = studyPath + '/explorer';
export const profilePath = studyPath + '/profile';
export const comparisonPath = studyPath + '/comparison';

export const metricDefinitions: Record<HistoricalMetric, string> = {
  npg90: 'Goals excluding penalties and own goals per 90 regulation minutes.',
  np_shots90: 'Non-penalty shots, including direct free-kick attempts and scoring corners, per 90.',
  sot90: 'Shots with a goal or an in-goal destination tag, including penalties, per 90.',
  key_passes90: 'Events carrying Wyscout key-pass tag 302 per 90.',
  progressive90: 'Completed passes advancing at least ten points on the attacking-direction 0–100 pitch axis per 90.',
  completion_pct: 'Completed event-type 8 passes divided by all such attempts, times 100.',
  interceptions90: 'Events carrying Wyscout interception tag 1401 per 90.',
};

export const presetDetails: Record<AnalyticsState['preset'], {label: string; metrics: HistoricalMetric[]; scope?: string}> = {
  overview: {label:'Overview',metrics:['npg90','key_passes90','progressive90']},
  scoring: {label:'Scoring',metrics:['npg90','np_shots90','sot90'],scope:'Shots on target include penalties.'},
  creation: {label:'Creation',metrics:['key_passes90'],scope:'Creation coverage is limited to tagged key passes.'},
  progression: {label:'Progression',metrics:['progressive90','completion_pct'],scope:'Progression covers completed forward-progress passes. Completion includes all event-type 8 passes.'},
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
