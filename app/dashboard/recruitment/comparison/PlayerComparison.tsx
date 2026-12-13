'use client';

import Link from 'next/link';
import { useState } from 'react';
import { maxComparisonPlayers } from '@/src/lib/recruitment/analyticsState';
import { briefPath, comparisonPath, explorerPath, formatValue, profilePath, similarityPath, toggleComparison } from '@/src/lib/recruitment/playerAnalytics';
import type { Study } from '@/src/lib/recruitment/wyscout';
import { Measurement } from '../../../analytics/Measurements';
import { hasRadarEvidence, PercentileRadar, radarLimit } from '../../../analytics/PercentileRadar';
import { PlayerIdentity } from '../../../analytics/PlayerIdentity';
import { usePlayerAnalytics } from '../../../analytics/usePlayerAnalytics';
import StudyAttribution from '../StudyAttribution';
import '../../../analytics/playerAnalytics.css';

export function PlayerComparison({ study }: {study:Study}) {
  const { state, params, update, href } = usePlayerAnalytics(study.profiles);
  const focusReference = study.profiles.find(player => player.id === state.similarityReference);
  const focusCandidate = study.profiles.find(player => player.id === state.similarityCandidate);
  const pair = params.get('focus') === 'similarity' && focusReference && focusCandidate &&
    focusReference.id !== focusCandidate.id &&
    [focusReference, focusCandidate].every(player => study.metrics.every(({key}) => player.values[key] !== null))
    ? [focusReference, focusCandidate] : null;
  const selected = pair ?? state.players.map(id=>study.profiles.find(player=>player.id===id)!);
  const reference = pair?.[0] ?? selected.find(player=>player.id===state.reference);
  const available = study.profiles.filter(player=>!state.players.includes(player.id)).sort((a,b)=>a.name.localeCompare(b.name,'en'));
  const eligible = selected.filter(player=>hasRadarEvidence(player,study.metrics));
  const [radarChoice,setRadarChoice] = useState<{ selection:string; ids:number[] }>();
  const selection = (pair ? 'focused:' : 'saved:') + selected.map(player => player.id).join(',');
  const visible = radarChoice?.selection===selection
    ? eligible.filter(player=>radarChoice.ids.includes(player.id))
    : eligible.slice(0,radarLimit);

  return <main className="v5-overview pa-workspace">
    <header className="v5-overview-heading"><div><p className="v5-kicker">Wyscout · Big Five · 2017/18</p><h1>Player Comparison</h1>
      <p>Compare released season measurements against the fixed {study.referenceSize}-player reference.</p></div>
      {params.get('from') === 'brief' && <div>
        <Link href={briefPath}>Back to recruitment brief</Link>
        <p>Changes here apply to this comparison only.</p>
      </div>}
      {pair ? <div className="pa-actions">
        {/* This return must also work during browser history restoration. */}
        <a href={href(similarityPath,state)}>Back to Similarity Discovery</a>
        <Link href={href(comparisonPath,state)}>Restore previous comparison</Link>
      </div> : <Link href={href(explorerPath,state)}>Player Explorer</Link>}
      {study.profiles.some(player=>player.id===state.player) && <Link href={href(profilePath,state)}>Back to player profile</Link>}
    </header>
    <section className="v5-surface" aria-label="Comparison players">
      {pair ? <p role="status">Focused comparison · {pair[0].name} is the baseline</p> : <div className="pa-tools">
        <label>Add player<select value="" disabled={selected.length>=maxComparisonPlayers} onChange={event=>{
          const id = Number(event.target.value);
          if (id) update(current=>toggleComparison(current,id));
        }}><option value="">{selected.length>=maxComparisonPlayers?'Five players selected':'Choose a released player'}</option>
          {available.map(player=><option key={player.id} value={player.id}>{player.name}</option>)}</select></label>
        <label>Reference player<select value={reference?.id ?? ''} onChange={event=>update({reference:Number(event.target.value)||null})}>
          <option value="">No reference</option>{selected.map(player=><option key={player.id} value={player.id}>{player.name}</option>)}
        </select></label>
        <p role="status">{selected.length} of {maxComparisonPlayers} players selected</p>
      </div>}
      <ul className="pa-selected">{selected.map(player=><li key={player.id}>
        <PlayerIdentity player={player} compact href={href(profilePath,{...state,section:'overview'},{player:player.id})}/>
        <small>{formatValue(player.minutes)} minutes{reference?.id===player.id?' · Reference':''}</small>
        {!pair && <button type="button" aria-label={'Remove '+player.name} onClick={()=>update(current=>toggleComparison(current,player.id))}>Remove</button>}
      </li>)}</ul>
      {!selected.length && <p>Add up to five historical players here or from Explorer.</p>}
    </section>

    {selected.length>0 && <div className="pa-comparison-grid">
      <section className="v5-surface pa-comparison-section" aria-label="Percentile profile">
        <h2>Percentile profile</h2>
        <p>Up to three complete profiles. Axes use the published reference percentiles.</p>
        {eligible.length>0 && <fieldset className="pa-columns"><legend>Radar players</legend>
          {eligible.map(player=>{
            const checked = visible.some(item=>item.id===player.id);
            return <label key={player.id}><input type="checkbox" checked={checked} disabled={!checked&&visible.length>=radarLimit}
              onChange={()=>setRadarChoice({selection,ids:checked?visible.filter(item=>item.id!==player.id).map(item=>item.id):[...visible.map(item=>item.id),player.id]})}/>{player.name}</label>;
          })}
        </fieldset>}
        <PercentileRadar players={visible} metrics={study.metrics}/>
        {eligible.length<selected.length && <p>Profiles omitted from radar due to unavailable percentile axes: {selected.filter(player=>!eligible.includes(player)).map(player=>player.name).join(', ')}. Available measurements remain in the table.</p>}
      </section>
      <section className="v5-surface pa-comparison-section"><h2>Season measurements</h2>
        <p>{reference ? `Differences are each player minus ${reference.name}. Percentile differences are in points (pp).` : 'Raw values and percentiles from the historical reference.'}</p>
        <div className="pa-table pa-pair-table" tabIndex={0} role="region" aria-label="Comparison measurements">
          <table><thead><tr><th scope="col">Metric · unit</th>{selected.map(player=><th key={player.id} scope="col">{player.name}{player.id===reference?.id&&<small>Reference</small>}</th>)}</tr></thead>
            <tbody>{study.metrics.map(metric=><tr key={metric.key}><th scope="row">{metric.label} · {metric.unit}<small>Reference N = {metric.n}</small></th>
              {selected.map(player=><td key={player.id}><Measurement player={player} metric={metric} reference={player.id===reference?.id?undefined:reference}/></td>)}</tr>)}</tbody></table>
        </div>
      </section>
    </div>}
    <StudyAttribution state={state}/>
  </main>;
}
