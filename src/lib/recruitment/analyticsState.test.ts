import { describe, expect, it } from 'vitest';
import { analyticsHref, hasAnalyticsState, readAnalyticsState, writeAnalyticsState } from './analyticsState';

describe('historical analytical URL state', () => {
  it('round trips legacy cohort and comparison parameters in version one', () => {
    const state = readAnalyticsState(new URLSearchParams('league=France&minMinutes=1500&player=120353&compare=1&x=progressive90&y=key_passes90&metric=completion_pct'));
    expect(state).toMatchObject({ version:'1', dataset:'wyscout-public', season:'2017/18', cohort:'wide-forwards', filters:{league:'France', minMinutes:1500} });
    expect(readAnalyticsState(writeAnalyticsState(state))).toEqual(state);
    expect(analyticsHref('/study',state,{tab:'comparison',player:1})).not.toContain('compare=');
    expect(hasAnalyticsState(new URLSearchParams('av=1'))).toBe(true);
  });

  it('decodes malformed values and ignores unrelated query keys', () => {
    const params = new URLSearchParams('q=++Goncalo+++Guedes++&player=1e3&compare=4.5&minMinutes=bad&minWideShare=Infinity&completeOnly=true&unknown=1');
    expect(readAnalyticsState(params)).toMatchObject({
      query: 'Goncalo Guedes', player: null, compare: null,
      filters: { minMinutes: 1200, minWideShare: 60, completeOnly: false },
    });
    expect(writeAnalyticsState(readAnalyticsState(params)).has('unknown')).toBe(false);
    expect(hasAnalyticsState(new URLSearchParams('unknown=1'))).toBe(false);
  });

  it('safely normalizes unknown versions and duplicate axes/players', () => {
    expect(readAnalyticsState(new URLSearchParams('av=81&league=France')).filters.league).toBe('');
    expect(readAnalyticsState(new URLSearchParams('x=npg90&y=npg90&player=7&compare=7&metric=xg'))).toMatchObject({
      x:'npg90', y:'np_shots90', player:7, compare:null, metric:'npg90',
    });
  });
});
