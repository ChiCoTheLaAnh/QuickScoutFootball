import type { Player } from './wyscout';

export interface CohortFilters {
  league: string;
  club: string;
  minMinutes: number;
  minWideShare: number;
  completeOnly: boolean;
}

export const defaultCohortFilters: CohortFilters = {
  league: '',
  club: '',
  minMinutes: 1200,
  minWideShare: 60,
  completeOnly: false,
};

function threshold(value: string | null, minimum: number, maximum = Infinity) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : minimum;
}

export function readCohortFilters(params: URLSearchParams): CohortFilters {
  return {
    league: params.get('league') ?? '',
    club: params.get('club') ?? '',
    minMinutes: threshold(params.get('minMinutes'), defaultCohortFilters.minMinutes),
    minWideShare: threshold(params.get('minWideShare'), defaultCohortFilters.minWideShare, 100),
    completeOnly: params.get('completeOnly') === '1',
  };
}

export function writeCohortFilters(params: URLSearchParams, filters: CohortFilters) {
  for (const key of ['league', 'club', 'minMinutes', 'minWideShare'] as const) {
    if (filters[key] === defaultCohortFilters[key]) params.delete(key);
    else params.set(key, String(filters[key]));
  }
  if (filters.completeOnly) params.set('completeOnly', '1');
  else params.delete('completeOnly');
  return params;
}

export function filterCohort(players: Player[], filters: CohortFilters) {
  return players.filter(player =>
    player.clubs.some(stint => (!filters.league || stint.league === filters.league) &&
      (!filters.club || stint.name === filters.club)) &&
    player.minutes >= filters.minMinutes &&
    player.wideShare >= filters.minWideShare / 100 &&
    (!filters.completeOnly || Object.values(player.values).every(value => value !== null)));
}
