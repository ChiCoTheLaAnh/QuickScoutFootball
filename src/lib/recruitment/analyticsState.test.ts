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

  it('safely normalizes unknown versions and duplicate axes/players', () => {
    expect(readAnalyticsState(new URLSearchParams('av=81&league=France')).filters.league).toBe('');
    expect(readAnalyticsState(new URLSearchParams('x=npg90&y=npg90&player=7&compare=7&metric=xg'))).toMatchObject({
      x:'npg90', y:'np_shots90', player:7, compare:null, metric:'npg90',
    });
  });
});
