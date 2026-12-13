'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Measurement, type Metric } from '@/app/analytics/Measurements';
import { usePlayerAnalytics } from '@/app/analytics/usePlayerAnalytics';
import { analyticsHref, hasCustomCandidateFilters, maxComparisonPlayers, type HistoricalMetric } from '@/src/lib/recruitment/analyticsState';
import { defaultCohortFilters, filterCohort } from '@/src/lib/recruitment/cohort';
import { comparisonPath, formatValue, profilePath, toggleComparison } from '@/src/lib/recruitment/playerAnalytics';
import type { Study } from '@/src/lib/recruitment/wyscout';
import StudyAttribution from '../StudyAttribution';
import { CohortFilterControls } from '../explorer/CohortFilters';
import { LabDistribution, LabScatter, metricLabel } from './LabCharts';
import { labPurposes } from './purposes';

function MetricSelect({ title, metric, metrics, onChange }: {
  title: string; metric: Metric; metrics: Metric[]; onChange: (key: HistoricalMetric) => void;
}) {
  return <label>{title}
    <select value={metric.key} onChange={event => onChange(event.target.value as HistoricalMetric)}>
      {metrics.map(item => <option key={item.key} value={item.key}>{metricLabel(item)}</option>)}
    </select>
  </label>;
}

export default function LabWorkspace({ data }: { data: Study }) {
  const { state, update } = usePlayerAnalytics(data.profiles);
  const inspector = useRef<HTMLElement>(null);
  const pendingInspection = useRef<number | null>(null);
  const [inspectionTrigger, setInspectionTrigger] = useState<{ player:number; id:string } | null>(null);

  useEffect(() => {
    if (pendingInspection.current !== null && pendingInspection.current === state.player) {
      pendingInspection.current = null;
      inspector.current?.focus();
    }
  }, [state.player]);

  function inspect(player:number, trigger:string) {
    setInspectionTrigger({player,id:trigger});
    if (state.player === player) inspector.current?.focus();
    else {
      pendingInspection.current = player;
      update({player});
    }
  }
  const { filters, query } = state;
  const distribution = state.labView === 'distribution';
  const filtered = hasCustomCandidateFilters(state);
  const players = filterCohort(data.profiles, filters, query);
  const matching = new Set(players.map(player => player.id));
  const selected = data.profiles.find(player => player.id === state.player);
  const inComparison = selected !== undefined && state.players.includes(selected.id);
  const comparisonFull = state.players.length >= maxComparisonPlayers;

  const getMetric = (key: HistoricalMetric) => data.metrics.find(metric => metric.key === key)!;
  const x = getMetric(state.x);
  const y = getMetric(state.y);
  const measure = getMetric(state.metric);
  const axisMetrics = [x, y];
  const viewMetrics = distribution ? [measure] : axisMetrics;
  const observed = players.filter(player => viewMetrics.every(metric => player.values[metric.key] !== null)).length;
  const purpose = state.labCustom ? undefined : labPurposes.find(item => item.x === x.key && item.y === y.key);
  const activeFilters = [
    query && 'Search “' + query + '”',
    filters.league,
    filters.club,
    filters.minMinutes !== defaultCohortFilters.minMinutes && '≥ ' + formatValue(filters.minMinutes) + ' minutes',
    filters.minWideShare !== defaultCohortFilters.minWideShare && '≥ ' + formatValue(filters.minWideShare) + '% wide share',
    filters.completeOnly && 'Complete observations only',
  ].filter(Boolean);
  const profile = (player: number) => analyticsHref(profilePath, { ...state, section: 'performance' }, { player });

  function changePurpose(id: string) {
    const choice = labPurposes.find(item => item.id === id);
    update(choice ? { x: choice.x, y: choice.y, labCustom: false } : { labCustom: true });
  }

  function changeAxis(axis: 'x' | 'y', key: HistoricalMetric) {
    update(current => axis === 'x'
      ? { x: key, y: key === current.y ? current.x : current.y, labCustom: true }
      : { x: key === current.x ? current.y : current.x, y: key, labCustom: true });
  }

  return <main className="qs-lab">
    <header className="lab-heading">
      <p className="v5-kicker">Wyscout · Big Five · 2017/18</p>
      <h1>Data Lab</h1>
      <p>{data.referenceSize} historical wide forwards in the fixed reference cohort</p>
    </header>

    <div className="lab-toolbar">
      <div className="lab-modes" role="group" aria-label="Analytical view">
        <button type="button" aria-pressed={!distribution} onClick={() => update({ labView: 'scatter' })}>Scatter</button>
        <button type="button" aria-pressed={distribution} onClick={() => update({ labView: 'distribution' })}>Distribution</button>
      </div>
      <details className="lab-filters">
        <summary>Candidate filters</summary>
        <form className="lab-search" onSubmit={event => {
          event.preventDefault();
          update({ query: String(new FormData(event.currentTarget).get('query') ?? '').trim().replace(/\s+/g, ' ') });
        }}>
          <label>Search players or clubs<input key={query} name="query" type="search" defaultValue={query} maxLength={100} /></label>
          <button type="submit">Apply search</button>
        </form>
        <CohortFilterControls players={data.profiles} filters={filters} onChange={next => update({ filters: next })} />
      </details>
      {filtered && <div className="v5-candidate-filters">
        <ul aria-label="Active candidate filters">{activeFilters.map(filter => <li key={String(filter)}>{filter}</li>)}</ul>
        <button type="button" onClick={() => update({ filters: defaultCohortFilters, query: '' })}>Reset filters</button>
      </div>}
    </div>

    <div className="lab-layout">
      <section className="v5-surface lab-chart" aria-label={distribution ? 'Metric distribution' : 'Player scatter'}>
        {distribution ? <h2>Metric distribution</h2> : <>
          <label>Analytical purpose<select value={purpose?.id ?? 'custom'} onChange={event => changePurpose(event.target.value)}>
            {labPurposes.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            <option value="custom">Custom</option>
          </select></label>
          <h2>{purpose?.question ?? 'How do these two measurements vary across the cohort?'}</h2>
          {purpose && <p>{purpose.interpretation}</p>}
        </>}
        <div className="lab-axis-controls">
          {distribution ? <MetricSelect title="Distribution metric" metric={measure} metrics={data.metrics}
            onChange={key => update({ metric: key })} /> : <>
            <MetricSelect title="X-axis" metric={x} metrics={data.metrics} onChange={key => changeAxis('x', key)} />
            <MetricSelect title="Y-axis" metric={y} metrics={data.metrics} onChange={key => changeAxis('y', key)} />
          </>}
        </div>
        <p role="status">{players.length} matching · {observed} {distribution ? 'observed' : 'plotted'} · {players.length - observed} {distribution ? 'unavailable' : 'unplottable'}</p>
        {players.length === 0 && <p>No candidates match these filters.</p>}
        {distribution ? <LabDistribution key={measure.key} metric={measure} reference={data.profiles} matching={matching} filtered={filtered} />
          : <LabScatter reference={data.profiles} x={x} y={y} matching={matching} filtered={filtered}
            selected={selected?.id ?? null} inspect={inspect} />}
      </section>

      <aside ref={inspector} id="lab-inspector" tabIndex={-1} className="v5-surface lab-inspector" aria-label="Player inspection">
        <h2>Player inspection</h2>
        {selected ? <div className="lab-readout">
          <h3>{selected.name}</h3>
          {inspectionTrigger?.player === selected.id && <button type="button" className="lab-return"
            onClick={() => {
              const trigger = document.getElementById(inspectionTrigger.id);
              trigger?.focus();
              if (!trigger || document.activeElement !== trigger) document.getElementById('lab-table-toggle')?.focus();
            }}>
            Return to inspection control
          </button>}
          <p>{selected.clubs.map(club => club.name + ' · ' + club.league).join(' / ')}</p>
          <p>{formatValue(selected.minutes)} minutes{matching.has(selected.id) ? '' : ' · Outside candidate filters'}</p>
          <dl>{viewMetrics.map(metric => <div key={metric.key}>
            <dt>{metricLabel(metric)} <small>Reference N = {metric.n}</small></dt>
            <dd><Measurement player={selected} metric={metric} /></dd>
          </div>)}</dl>
          <div className="lab-actions">
            <Link href={profile(selected.id)}>Open Player Profile</Link>
            <button type="button" disabled={inComparison || comparisonFull}
              onClick={() => update(current=>toggleComparison(current, selected.id))}>
              {inComparison ? 'Added to comparison' : 'Add to Comparison'}
            </button>
            {comparisonFull && !inComparison && <p>All {maxComparisonPlayers} comparison slots are in use.</p>}
            {state.players.length > 0 && <Link href={analyticsHref(comparisonPath, state)}>Open Comparison ({state.players.length})</Link>}
          </div>
        </div> : <p>{distribution ? 'Choose a player from the observation table.' : 'Choose a point to inspect a player.'}</p>}
      </aside>
    </div>

    <details className="v5-surface lab-table">
      <summary id="lab-table-toggle">Player data table <span>{players.length} matching</span></summary>
      <div role="region" aria-label="Scrollable player data" tabIndex={0}><table>
        <thead><tr><th scope="col">Player</th>{viewMetrics.map(metric => <th scope="col" key={metric.key}>{metricLabel(metric)}</th>)}</tr></thead>
        <tbody>{players.map(player => <tr key={player.id}>
          <th scope="row"><Link href={profile(player.id)}>{player.name}</Link>
            <button type="button" className="lab-inspect" id={'lab-table-player-' + player.id} aria-label={'Inspect ' + player.name}
              onClick={event => inspect(player.id,event.currentTarget.id)}>Inspect</button></th>
          {viewMetrics.map(metric => <td key={metric.key}>{formatValue(player.values[metric.key])}</td>)}
        </tr>)}</tbody>
      </table></div>
    </details>
    <StudyAttribution state={state} />
  </main>;
}
