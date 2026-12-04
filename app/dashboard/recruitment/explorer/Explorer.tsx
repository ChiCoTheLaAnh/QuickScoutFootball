'use client';

import { analyticsHref, readAnalyticsState } from '@/src/lib/recruitment/analyticsState';
import Link from 'next/link';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { Player } from '@/src/lib/recruitment/wyscout';
import { defaultCohortFilters, filterCohort, readCohortFilters, writeCohortFilters } from '@/src/lib/recruitment/cohort';
import { CohortFilterControls } from './CohortFilters';
import StudyAttribution from '../StudyAttribution';
import './explorer.css';

const reportPath = '/dashboard/recruitment';

function normalize(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export default function Explorer({ players, targetId }: { players: Player[]; targetId: number }) {
  const search = useSearchParams();
  const query = search.get('q') ?? '';
  const [expanded, setExpanded] = useState(false);
  const filters = readCohortFilters(new URLSearchParams(search));
  const active = (Object.keys(filters) as (keyof typeof filters)[]).filter(key => filters[key] !== defaultCohortFilters[key]).length;
  const needle = normalize(query.trim());
  const results = filterCohort(players, filters).filter(player =>
    player.clubs.some(club => (!filters.league || club.league === filters.league) && (!filters.club || club.name === filters.club) &&
      (normalize(player.name).includes(needle) || normalize(club.name).includes(needle)))
  ).sort((a, b) => a.name.localeCompare(b.name, 'en'));

  function update(params: URLSearchParams) {
    const url = new URL(window.location.href);
    url.search = params.toString();
    window.history.replaceState(null, '', url);
  }

  function changeParam(key: string, value: string) {
    const params = new URLSearchParams(window.location.search);
    if (value) params.set(key, value);
    else params.delete(key);
    update(params);
  }

  function resetFilters() {
    const params = new URLSearchParams(window.location.search);
    for (const key of ['q', 'league', 'club', 'minMinutes', 'minWideShare', 'completeOnly']) params.delete(key);
    update(params);
  }

  return <main className="cohort-explorer">
    <header><p className="cohort-season">2017/18 · Wyscout</p><h1>Player Explorer</h1>
      <p>Browse the released wide forwards across five leagues. Each profile combines the player’s recorded club stints.</p></header>
    <section className="cohort-tools" aria-label="Explorer filters">
      <div className="cohort-search">
        <label>Search players or clubs<input type="search" value={query} placeholder="Player or club name" onChange={event => changeParam('q', event.target.value)}/></label>
      </div>
      <button className="cohort-disclosure" aria-expanded={expanded} aria-controls="explorer-options" onClick={() => setExpanded(!expanded)}>Filters ({active} active)</button>
      <div id="explorer-options" className={expanded ? 'expanded' : ''}>
        <CohortFilterControls players={players} filters={filters} onChange={next => update(writeCohortFilters(new URLSearchParams(window.location.search), next))}/>
      </div>
      <button type="button" onClick={resetFilters}>Reset filters</button>
    </section>
    <section aria-label="Player results"><h2 aria-live="polite">{results.length} of {players.length} players</h2>
      {results.length === 0 ? <p className="cohort-empty">No players match these filters. Try a shorter search or reset the filters.</p> :
      <div className="cohort-table"><table><thead><tr><th>Player</th><th>Club stints · league</th><th>Minutes</th><th>Wide share</th><th>Metrics</th><th>Actions</th></tr></thead>
        <tbody>{results.map(player => {
          const report = analyticsHref(reportPath,readAnalyticsState(new URLSearchParams(search)),{player:player.id});
          const available = Object.values(player.values).filter(value => value !== null).length;
          return <tr key={player.id}><th scope="row">{player.name}{player.id===targetId && <small>Study target</small>}</th>
            <td>{player.clubs.map(club => <span key={club.id+'-'+club.league}>{club.name} · {club.league}</span>)}</td>
            <td>{player.minutes.toLocaleString('en-US')}</td><td>{(player.wideShare*100).toFixed(1)}%</td>
            <td>{available}/7{available < 7 && <small>Incomplete</small>}</td>
            <td><div className="cohort-links"><Link prefetch={false} href={report}>Report</Link><Link prefetch={false} href={report+'&tab=comparison'}>Compare</Link></div></td>
          </tr>;
        })}</tbody></table></div>}
    </section>
    <StudyAttribution/>
  </main>;
}
