'use client';

import { useSearchParams } from 'next/navigation';
import { readAnalyticsState, writeAnalyticsState, type AnalyticsState } from '@/src/lib/recruitment/analyticsState';
import type { Player } from '@/src/lib/recruitment/wyscout';

export function usePlayerAnalytics(profiles: Player[]) {
  const search = useSearchParams();
  const params = new URLSearchParams(search);
  const state = readAnalyticsState(params);
  const players = state.players.filter(id => profiles.some(player => player.id === id));
  state.players = players;
  if (!players.includes(state.reference ?? 0)) state.reference = null;

  function update(patch: Partial<AnalyticsState>, replace = false) {
    const next = writeAnalyticsState({ ...state, ...patch }).toString();
    if (next === search.toString()) return;
    const href = window.location.pathname + '?' + next;
    if (replace) window.history.replaceState(null, '', href);
    else window.history.pushState(null, '', href);
  }

  return { state, params, update };
}
