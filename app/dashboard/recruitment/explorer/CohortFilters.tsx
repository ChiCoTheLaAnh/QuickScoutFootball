'use client';

import type { Player } from '@/src/lib/recruitment/wyscout';
import type { CohortFilters } from '@/src/lib/recruitment/cohort';
import './controls.css';

export function CohortFilterControls({ filters, onChange, players }: {
  players: Player[];
  filters: CohortFilters;
  onChange: (filters: CohortFilters) => void;
}) {
  const stints = players.flatMap(player => player.clubs);
  const leagues = [...new Set([...stints.map(stint => stint.league), filters.league].filter(Boolean))].sort();
  const clubs = [...new Set([...stints.filter(stint => !filters.league || stint.league === filters.league)
    .map(stint => stint.name), filters.club].filter(Boolean))].sort();
  const minutes = [...new Set([1200, 1500, 1800, 2400, 2700, 3000, filters.minMinutes])].sort((a,b) => a-b);
  const shares = [...new Set([60, 65, 70, 75, 80, 85, 90, 95, filters.minWideShare])].sort((a,b) => a-b);
  return <div className="cohort-filter-controls">
    <label>League<select value={filters.league} onChange={event => onChange({...filters, league:event.target.value, club:''})}>
      <option value="">All leagues</option>{leagues.map(value => <option key={value}>{value}</option>)}
    </select></label>
    <label>Club<select value={filters.club} onChange={event => onChange({...filters, club:event.target.value})}>
      <option value="">All clubs</option>{clubs.map(value => <option key={value}>{value}</option>)}
    </select></label>
    <label>Minimum minutes<select value={filters.minMinutes} onChange={event => onChange({...filters, minMinutes: Number(event.target.value)})}>
      {minutes.map(value => <option key={value} value={value}>{value.toLocaleString('en-US')} min</option>)}
    </select></label>
    <label>Minimum wide share<select value={filters.minWideShare} onChange={event => onChange({...filters, minWideShare: Number(event.target.value)})}>
      {shares.map(value => <option key={value} value={value}>{value}%</option>)}
    </select></label>
    <label className="cohort-check"><input type="checkbox" checked={filters.completeOnly} onChange={event => onChange({...filters, completeOnly:event.target.checked})}/> Complete metrics only</label>
  </div>;
}
