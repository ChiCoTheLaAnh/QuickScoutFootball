import { expect, it } from 'vitest';
import { readAnalyticsState } from './analyticsState';
import { historicalStudyHref, readHistoricalStudyAnalyticsState } from './historicalStudyState';

it('round-trips shared selections while excluding legacy report state', () => {
  const state = readAnalyticsState(new URLSearchParams('av=1&player=118&players=118,120353&reference=118&league=France&preset=scoring&display=raw&labView=distribution&similarityReference=120353&similarityCandidate=3322'));
  const input = new URL(historicalStudyHref(state,true),'https://quickscout.example').searchParams;
  expect(input.get('view')).toBe('methods');
  expect(input.has('player')).toBe(false);
  input.set('player','11066');
  input.set('compare','3322');
  input.set('search','Sterling');
  expect(readHistoricalStudyAnalyticsState(input)).toEqual(state);
});

it('keeps direct historical deep links from filling the saved comparison', () => {
  const result = readHistoricalStudyAnalyticsState(new URLSearchParams('player=3322&compare=11066&tab=comparison'));
  expect(result).toMatchObject({player:null,compare:null,players:[],reference:null});
});
