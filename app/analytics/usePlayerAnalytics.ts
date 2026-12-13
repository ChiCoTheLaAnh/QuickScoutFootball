'use client';

import { useSearchParams } from 'next/navigation';
import { analyticsHref, readAnalyticsState, writeAnalyticsState, type AnalyticsState } from '@/src/lib/recruitment/analyticsState';
import type { Player } from '@/src/lib/recruitment/wyscout';

export function usePlayerAnalytics(profiles: Player[]) {
  const search = useSearchParams();
  const params = new URLSearchParams(search);
  function readState(query: URLSearchParams) {
    const state = readAnalyticsState(query);
    state.players = state.players.filter(id => profiles.some(player => player.id === id));
    if (!state.players.includes(state.reference ?? 0)) state.reference = null;
    return state;
  }
  const state = readState(params);

  const fromBrief = params.get('from') === 'brief';
  function href(...args: Parameters<typeof analyticsHref>) {
    return analyticsHref(...args) + (fromBrief ? '&from=brief' : '');
  }

  function update(patch: Partial<AnalyticsState> | ((current: AnalyticsState) => Partial<AnalyticsState>), replace = false) {
    // The address bar updates before Next commits useSearchParams to the rendered tree.
    const currentQuery = new URLSearchParams(window.location.search);
    const current = readState(currentQuery);
    const updated = writeAnalyticsState({ ...current, ...(typeof patch === 'function' ? patch(current) : patch) });
    if (currentQuery.get('from') === 'brief') updated.set('from', 'brief');
    const next = updated.toString();
    if (next === currentQuery.toString()) return;
    const href = window.location.pathname + '?' + next;
    if (replace) window.history.replaceState(null, '', href);
    else window.history.pushState(null, '', href);
  }

  return { state, params, update, href };
}
