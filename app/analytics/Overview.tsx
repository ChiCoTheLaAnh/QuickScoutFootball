'use client';

import { historicalStudyHref } from '@/src/lib/recruitment/historicalStudyState';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { defaultCohortFilters, filterCohort } from '@/src/lib/recruitment/cohort';
import {
  analyticsHref, analyticsSessionKey, hasAnalyticsState, hasCustomCandidateFilters, readAnalyticsState, writeAnalyticsState,
  type AnalyticsState, type HistoricalMetric,
} from '@/src/lib/recruitment/analyticsState';
import type { Study } from '@/src/lib/recruitment/wyscout';
import { histogram, scatterRows } from '../dashboard/recruitment/lab/analytics';
import { PlayerIdentity } from './PlayerIdentity';

const studyPath = '/dashboard/recruitment';
const numbers = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const format = (n: number | null) => n == null ? 'Unavailable' : numbers.format(n);
const ticks = [0, 25, 50, 75, 100];

export function Overview({ study }: { study: Study }) {
  const search = useSearchParams().toString();
  const params = new URLSearchParams(search);
  const state = readAnalyticsState(params);
  const { profiles, metrics } = study;
  const selected = profiles.find(p => p.id === state.player);
  const { filters, query } = state;
  const visible = filterCohort(profiles, filters, query);
  const visibleIds = new Set(visible.map(p => p.id));
  const metric = metrics.find(m => m.key === state.metric)!;
  const x = metrics.find(m => m.key === state.x)!;
  const y = metrics.find(m => m.key === state.y)!;
  const rows = scatterRows(profiles, x.key, y.key);
  const xMax = Math.ceil(Math.max(1, ...rows.map(p => p.x)));
  const yMax = Math.ceil(Math.max(1, ...rows.map(p => p.y)));
  const yValues = rows.map(row => row.y).sort((a,b) => a-b);
  const median = yValues.length ? (yValues[Math.floor((yValues.length-1)/2)] + yValues[Math.floor(yValues.length/2)]) / 2 : null;
  const leaders = visible.filter(p => p.values[metric.key] != null)
    .sort((a,b) => b.values[metric.key]! - a.values[metric.key]! || a.id-b.id).slice(0, 6);
  const bins = histogram(profiles, profiles, metric.key);
  const maxBin = Math.max(1, ...bins.map(bin => bin.players.length));
  const leagues = [...new Set([...profiles.flatMap(p => p.clubs.map(c => c.league)), filters.league])].filter(Boolean).sort();
  const activeFilters = [
    filters.league && `Competition: ${filters.league}`,
    filters.club && `Club: ${filters.club}`,
    query && `Search: “${query}”`,
    `≥ ${format(filters.minMinutes)} minutes`,
    `≥ ${format(filters.minWideShare)}% wide share`,
    filters.completeOnly ? 'Complete observations only' : '',
  ].filter(Boolean);

  useEffect(() => {
    const query = new URLSearchParams(search);
    try {
      if (hasAnalyticsState(query)) {
        sessionStorage.setItem(analyticsSessionKey, writeAnalyticsState(readAnalyticsState(query)).toString());
      } else {
        const saved = sessionStorage.getItem(analyticsSessionKey);
        if (saved) window.history.replaceState(null, '', '/?' + saved);
      }
    } catch {
      // The URL remains usable when session storage is unavailable.
    }
  }, [search]);

  function update(patch: Partial<AnalyticsState>) {
    const next = writeAnalyticsState({ ...state, ...patch });
    if (next.toString() !== search) window.history.pushState(null, '', '/?' + next.toString());
  }

  const profile = (player: number) => analyticsHref(studyPath + '/profile', { ...state, section:'performance' }, { player });

  return <main className="v5-overview">
    <header className="v5-overview-heading">
      <div><p className="v5-kicker">Wyscout · Big Five · 2017/18</p><h1>Performance overview</h1>
        <p>Explore published historical football evidence.</p></div>
      <Link href={historicalStudyHref(state,true)}>Coverage and methodology</Link>
    </header>

    <section className="v5-surface v5-scope" aria-label="Historical scope">
      <div><strong>{study.referenceSize} wide forwards</strong><small>Public fixed reference · {metric.n} observed for {metric.label.toLowerCase()}</small></div>
      <label>Competition<select value={state.filters.league} onChange={event => update({filters: {...state.filters, league:event.target.value}})}>
        <option value="">All leagues</option>{leagues.map(league => <option key={league}>{league}</option>)}</select></label>
      <label>Minimum minutes<select value={state.filters.minMinutes} onChange={event => update({filters:{...state.filters,minMinutes:Number(event.target.value)}})}>
        {[...new Set([1200,1500,1800,2400,state.filters.minMinutes])].sort((a,b)=>a-b).map(minutes => <option key={minutes} value={minutes}>{format(minutes)}</option>)}</select></label>
      <strong role="status">{visible.length} {visible.length === 1 ? 'candidate' : 'candidates'} in view</strong>
      <div className="v5-candidate-filters">
        <ul aria-label="Active candidate filters">{activeFilters.map(filter => <li key={filter}>{filter}</li>)}</ul>
        {hasCustomCandidateFilters(state) && <button type="button" onClick={() => update({ filters: defaultCohortFilters, query: '' })}>Reset candidate filters</button>}
      </div>
    </section>

    <div className="v5-analytics-grid">
      <section className="v5-surface">
        <div className="v5-section-head"><h2>Performance landscape</h2><Link href={analyticsHref(studyPath + '/lab',state)}>Open Data Lab →</Link></div>
        <div className="v5-y-caption">{y.label} · {y.unit}</div>
        <div className="v5-plot" role="group" aria-label="Historical scatter plot">
          {ticks.map(tick => <div key={tick} className="v5-y-tick" style={{bottom:tick+'%'}}><span>{format(yMax * tick/100)}</span></div>)}
          {ticks.map(tick => <div key={tick} className="v5-x-tick" style={{left:tick+'%'}}><span>{format(xMax * tick/100)}</span></div>)}
          {median != null && <div className="v5-median" style={{bottom:100*median/yMax+'%'}} />}
          {rows.map(row => <button key={row.player.id} type="button" tabIndex={-1}
            className="v5-point" data-selected={selected?.id === row.player.id} data-in-view={visibleIds.has(row.player.id)}
            style={{left:100*row.x/xMax+'%',bottom:100*row.y/yMax+'%'}}
            aria-label={row.player.name} title={row.player.name + ' · ' + format(row.x) + ' / ' + format(row.y)}
            onClick={() => update({player:row.player.id})} />)}
        </div>
        <div className="v5-x-caption">{x.label} · {x.unit}</div>
        <p className="v5-evidence">Dashed line: fixed-reference Y median ({format(median)} {y.unit}). {profiles.length-rows.length} omitted for missing axes. Smaller gray points are outside the candidate filters.</p>
        <div className="v5-inspector"><label>Inspect a player<select value={selected?.id ?? ''} onChange={event => update({player:Number(event.target.value) || null})}>
          <option value="">Choose a player</option>{profiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          {selected && <PlayerIdentity player={selected} href={profile(selected.id)} />}
        </div>
        <div aria-live="polite">{selected && <p className="v5-evidence">{selected.name} · {x.label}: {format(selected.values[x.key])} · {y.label}: {format(selected.values[y.key])}</p>}</div>
      </section>

      <section className="v5-surface">
        <div className="v5-section-head"><h2>Statistical leaders</h2><Link href={analyticsHref(studyPath + '/explorer',state)}>Player Explorer →</Link></div>
        <label>Leader metric<select value={state.metric} onChange={event => update({metric:event.target.value as HistoricalMetric})}>
          {metrics.map(m => <option key={m.key} value={m.key}>{m.label} · {m.unit}</option>)}</select></label>
        {leaders.length ? <ol className="v5-leaders">{leaders.map(p => <li key={p.id}>
          <PlayerIdentity player={p} href={profile(p.id)} /><strong>{format(p.values[metric.key])}</strong>
        </li>)}</ol> : <p>{visible.length
          ? `None of the ${visible.length} matching candidates have an observed value for ${metric.label.toLowerCase()}. Choose another leader metric or broaden the filters.`
          : <>No candidates match these filters. <Link href={analyticsHref(studyPath + '/explorer', state)}>Edit filters in Player Explorer</Link> or reset them above.</>}</p>}
      </section>
    </div>

    <section className="v5-surface v5-distribution" aria-label="Fixed reference distribution">
      <h2>{metric.label} distribution</h2><p className="v5-evidence">{metric.n} observed · {profiles.length-metric.n} unavailable · fixed reference</p>
      <div className="v5-bars" aria-hidden="true">{bins.map((bin,i) => <span key={i} style={{height:100*bin.players.length/maxBin+'%'}}><small>{bin.players.length}</small></span>)}</div>
      <div className="v5-bin-range"><span>{format(bins[0].low)}</span><span>{format(bins.at(-1)!.high)} · {metric.unit}</span></div>
      <details><summary>Distribution values</summary><ul>{bins.map((bin,i) => <li key={i}>{format(bin.low)} to {format(bin.high)} · {bin.players.length} players</li>)}</ul></details>
    </section>
    <p className="v5-evidence">Historical club affiliations describe recorded stints. Measurements pool season activity. “Wide forward” is a historical reference group. Modern performance and valuation are unavailable here.</p>
  </main>;
}
