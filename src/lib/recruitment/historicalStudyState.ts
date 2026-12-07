import { readAnalyticsState, writeAnalyticsState, type AnalyticsState } from './analyticsState';
import { studyPath } from './playerAnalytics';

// The frozen study already uses player and compare for its own legacy report controls.
export function historicalStudyHref(state: AnalyticsState, methods = false) {
  const params = writeAnalyticsState(state);
  const player = params.get('player');
  if (player) params.set('analyticsPlayer', player);
  params.delete('player');
  params.delete('compare');
  if (methods) params.set('view', 'methods');
  return studyPath + '?' + params.toString();
}

export function readHistoricalStudyAnalyticsState(input: URLSearchParams) {
  const params = new URLSearchParams(input);
  const player = params.get('analyticsPlayer');
  params.delete('player');
  params.delete('compare');
  if (player) params.set('player', player);
  return readAnalyticsState(params);
}
