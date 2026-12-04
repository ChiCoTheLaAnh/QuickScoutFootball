import { expect, it } from 'vitest';
import { readAnalyticsState, writeAnalyticsState } from './analyticsState';
import registry from '../../../research/statistical-foundation/wyscout-registry.v1.json';
import { metricDefinitions, sortPlayers } from './playerAnalytics';
import { loadStudy } from './wyscout';

it('round trips player analytics and discards invalid or excess selection', () => {
  const state = readAnalyticsState(new URLSearchParams('player=1&compare=2&preset=custom&columns=npg90,npg90,bad,sot90&display=percentile&metricSort=sot90.percentile.asc&players=2,3,3,4,5,6,7&reference=7'));
  expect(state).toMatchObject({ preset:'custom', columns:['npg90','sot90'], display:'percentile', sort:{ metric:'sot90', mode:'percentile', direction:'asc' }, players:[2,3,4,5,6], reference:null });
  expect(readAnalyticsState(writeAnalyticsState(state))).toEqual(state);
  expect(readAnalyticsState(new URLSearchParams('player=1&compare=2')).players).toEqual([1,2]);
  expect(readAnalyticsState(new URLSearchParams('player=1&compare=2&players=')).players).toEqual([]);
});

it('puts unavailable measurements last in both directions and breaks ties by identity', () => {
  const p = loadStudy().profiles[0];
  const sample = [3,2,1,4].map(id => ({...p, id, values:{...p.values,npg90:id === 4 ? null : id === 3 ? 0 : 1}}));
  expect(sortPlayers(sample,{metric:'npg90',mode:'raw',direction:'asc'}).map(p=>p.id)).toEqual([3,1,2,4]);
  expect(sortPlayers(sample,{metric:'npg90',mode:'raw',direction:'desc'}).map(p=>p.id)).toEqual([1,2,3,4]);
});


it('uses the validated Wyscout definitions for all seven published measurements', () => {
  const entries = Object.entries(metricDefinitions).map(([key,definition]) =>
    [`wyscout2017.${key}.v1`, definition]);
  expect(Object.fromEntries(entries)).toEqual(
    Object.fromEntries(registry.metrics.map(metric=>[metric.id, metric.definition])),
  );
});
