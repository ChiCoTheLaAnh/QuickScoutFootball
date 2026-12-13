'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { analyticsHref, analyticsVersion, displayModes, maxComparisonPlayers, presets, type AnalyticsState, type HistoricalMetric } from '@/src/lib/recruitment/analyticsState';
import { defaultCohortFilters, filterCohort } from '@/src/lib/recruitment/cohort';
import { activeMetrics, comparisonPath, formatValue, presetDetails, profilePath, similarityPath, sortPlayers, toggleComparison } from '@/src/lib/recruitment/playerAnalytics';
import type { Study } from '@/src/lib/recruitment/wyscout';
import { Measurement, MetricList } from '../../../analytics/Measurements';
import { PlayerIdentity } from '../../../analytics/PlayerIdentity';
import { usePlayerAnalytics } from '../../../analytics/usePlayerAnalytics';
import { CohortFilterControls } from './CohortFilters';
import StudyAttribution from '../StudyAttribution';
import '../../../analytics/playerAnalytics.css';

const displayLabels = { both:'Raw + Percentile', raw:'Raw Only', percentile:'Percentile Only' };

export default function Explorer({ study }: { study: Study }) {
  const { profiles, metrics } = study;
  const { state, params, update } = usePlayerAnalytics(profiles);
  const [expanded, setExpanded] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const inspector = useRef<HTMLElement>(null);
  const moveFocus = useRef(false);
  const { filters, preset } = state;
  const keys = activeMetrics(state);
  const sort = state.sort && keys.includes(state.sort.metric) ? state.sort : null;
  const selected = profiles.find(player => player.id === state.player);
  const results = sortPlayers(filterCohort(profiles, filters, state.query), sort);
  const query = !params.has('av') || params.get('av') === analyticsVersion ? params.get('q') ?? '' : '';
  const filterCount = (Object.keys(filters) as (keyof typeof filters)[]).filter(key => filters[key] !== defaultCohortFilters[key]).length;

  useEffect(() => {
    if (selected && moveFocus.current) {
      inspector.current?.focus();
      moveFocus.current = false;
    }
  }, [selected]);

  function closeInspector() {
    update({player:null});
    const trigger = document.getElementById('inspect-player-'+selected?.id);
    (trigger ?? searchInput.current)?.focus();
  }

  function selectPreset(value: AnalyticsState['preset']) {
    update({preset:value, sort:null, columns:value === 'custom' && !state.columns.length ? keys : state.columns});
  }

  function toggleColumn(metric: HistoricalMetric) {
    const columns = state.columns.includes(metric) ? state.columns.filter(key => key !== metric) : [...state.columns,metric];
    update({columns, sort: state.sort && columns.includes(state.sort.metric) ? state.sort : null});
  }

  function changeSearch(value: string) {
    const next = new URL(window.location.href);
    if (value) next.searchParams.set('q',value);
    else next.searchParams.delete('q');
    if (params.has('av') && params.get('av') !== analyticsVersion) update({query:value},true);
    else window.history.replaceState(null,'',next);
  }

  return <main className="v5-overview pa-workspace">
    <header className="v5-overview-heading">
      <div><p className="v5-kicker">Wyscout · Big Five · 2017/18</p><h1>Player Explorer</h1><p>Historical wide forwards · fixed reference of {study.referenceSize} released players</p></div>
      <Link href={analyticsHref(comparisonPath,state)}>Comparison ({state.players.length}/{maxComparisonPlayers})</Link>
    </header>
    <section className="v5-surface pa-tools" aria-label="Explorer filters">
      <label>Search players or clubs<input ref={searchInput} type="search" value={query} maxLength={100} onChange={event=>changeSearch(event.target.value)}/></label>
      <button type="button" aria-expanded={expanded} aria-controls="explorer-options" onClick={()=>setExpanded(!expanded)}>Filters ({filterCount} active)</button>
      <button type="button" onClick={()=>update({query:'',filters:defaultCohortFilters})}>Reset filters</button>
      <div id="explorer-options" hidden={!expanded}>
        <CohortFilterControls players={profiles} filters={filters} onChange={filters=>update({filters})}/>
      </div>
    </section>
    <section className="v5-surface pa-tools" aria-label="Metric settings">
      <label>Analytical preset<select value={preset} onChange={event=>selectPreset(event.target.value as AnalyticsState['preset'])}>
        {presets.map(value=><option key={value} value={value}>{presetDetails[value].label}</option>)}
      </select></label>
      <label>Display<select value={state.display} onChange={event=>update({display:event.target.value as AnalyticsState['display']})}>
        {displayModes.map(value=><option key={value} value={value}>{displayLabels[value]}</option>)}
      </select></label>
      <label>Sort by<select value={sort ? sort.metric + '.' + sort.mode : ''} onChange={event=>{
        const [metric,mode] = event.target.value.split('.');
        update({sort:metric ? {metric:metric as HistoricalMetric,mode:mode as 'raw'|'percentile',direction:sort?.direction ?? 'desc'} : null});
      }}><option value="">Player name</option>{keys.flatMap(key=>{
        const label = metrics.find(metric=>metric.key===key)!.label;
        return ['raw','percentile'].map(mode=><option key={key+'.'+mode} value={key+'.'+mode}>{label} · {mode}</option>);
      })}</select></label>
      {sort && <button type="button" onClick={()=>update({sort:{...sort,direction:sort.direction==='desc'?'asc':'desc'}})}>{sort.direction==='desc'?'Descending':'Ascending'}</button>}
      {presetDetails[preset].scope && <small className="pa-wide">{presetDetails[preset].scope}</small>}
      {preset==='custom' && <fieldset className="pa-wide pa-columns"><legend>Metric columns</legend>
        {metrics.map(metric=><label key={metric.key}><input type="checkbox" checked={keys.includes(metric.key)} onChange={()=>toggleColumn(metric.key)}/>{metric.label}</label>)}
      </fieldset>}
    </section>

    <div className="pa-explorer-layout" data-inspecting={Boolean(selected)}>
      <section aria-label="Player results" className="v5-surface pa-results">
        <h2 aria-live="polite">{results.length} of {profiles.length} players</h2>
        {!results.length ? <p>No players match these filters. Try a shorter search or reset the filters.</p> :
          <div className="pa-table" role="region" aria-label="Player statistics" tabIndex={0}><table>
            <thead><tr><th scope="col">Player · club stints</th><th scope="col">Minutes</th>{keys.map(key=>{
              const metric = metrics.find(item=>item.key===key)!;
              return <th key={key} scope="col" aria-sort={sort?.metric===key ? sort.direction==='asc'?'ascending':'descending' : undefined}
                title={`Fixed reference N = ${metric.n}`}>{metric.label}<small>{state.display==='percentile'?'Percentile':metric.unit}</small></th>;
            })}<th scope="col">Actions</th></tr></thead>
            <tbody>{results.map(player=>{
              const picked = state.players.includes(player.id);
              return <tr key={player.id} data-inspected={player.id===selected?.id}><th scope="row">
                <PlayerIdentity player={player} compact selected={player.id===selected?.id} onSelect={()=>{
                  if (player.id===selected?.id) { inspector.current?.focus(); return; }
                  moveFocus.current = true;
                  update({player:player.id});
                }}/>{player.id===study.targetId && <small>Study target</small>}
              </th><td>{formatValue(player.minutes)}</td>{keys.map(key=><td key={key}><Measurement player={player} metric={metrics.find(metric=>metric.key===key)!} display={state.display}/></td>)}
              <td><div className="pa-actions"><Link prefetch={false} href={analyticsHref(profilePath,{...state,section:'overview'},{player:player.id})}>Report</Link>
                <button type="button" aria-label={(picked?'Remove ':'Add ')+player.name+(picked?' from comparison':' to comparison')} disabled={!picked && state.players.length>=maxComparisonPlayers}
                  onClick={()=>update(current=>toggleComparison(current,player.id))}>{picked?'Remove':'Add'}</button></div></td></tr>;
            })}</tbody>
          </table></div>}
      </section>
      {selected && <aside id="quick-inspector" aria-label="Quick Inspector" className="v5-surface pa-inspector" tabIndex={-1} ref={inspector}
        onKeyDown={event=>{if(event.key==='Escape') closeInspector();}}>
        <div className="v5-section-head"><h2>Quick Inspector</h2><button type="button" onClick={closeInspector}>Back to results</button></div>
        <PlayerIdentity player={selected}/>
        <p>{formatValue(selected.minutes)} minutes · {Object.values(selected.values).filter(value=>value!==null).length}/{metrics.length} measurements observed</p>
        {!results.some(player=>player.id===selected.id) && <small>This player is outside the active candidate filters.</small>}
        {keys.length ? <MetricList player={selected} metrics={metrics} keys={keys}/> : <p>Choose custom columns to see their measurements here.</p>}
        <div className="pa-actions">
          <Link href={analyticsHref(profilePath,{...state,section:'overview'},{player:selected.id})}>Open full profile</Link>
          <button type="button" disabled={!state.players.includes(selected.id) && state.players.length>=maxComparisonPlayers}
            onClick={()=>update(current=>toggleComparison(current,selected.id))}>{state.players.includes(selected.id)?'Remove from comparison':'Add to comparison'}</button>
          {Object.values(selected.values).every(value => value !== null) && <Link href={analyticsHref(similarityPath, {
            ...state, similarityReference:selected.id, similarityCandidate:null,
          })}>Find Similar Players</Link>}
        </div>
      </aside>}
    </div>
    <StudyAttribution state={state}/>
  </main>;
}
