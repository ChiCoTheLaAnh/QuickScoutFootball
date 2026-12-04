'use client';

import { analyticsHref, readAnalyticsState } from '@/src/lib/recruitment/analyticsState';
import Link from 'next/link';
import StudyAttribution from '../StudyAttribution';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { Player, Study } from '@/src/lib/recruitment/wyscout';
import { defaultCohortFilters, filterCohort, readCohortFilters, writeCohortFilters } from '@/src/lib/recruitment/cohort';
import { CohortFilterControls } from '../explorer/CohortFilters';
import { histogram, scatterRows, type MetricKey } from './analytics';

type Metric = Study['metrics'][number];
const label = (m: Metric) => m.label + (m.unit === '%' ? ' (%)' : ' /90');
const number = (n: number | null) => n === null ? 'Unavailable' : String(n);

function MetricSelect({title, metric, metrics, onChange}: {title:string, metric:Metric, metrics:Metric[], onChange:(v:string)=>void}) {
  return <label>{title}<select value={metric.key} onChange={e => onChange(e.target.value)}>
    {metrics.map(m => <option key={m.key} value={m.key}>{label(m)}</option>)}
  </select></label>;
}

function Scatter({data, players, x, y, selected, compare, inspect}: {
  data:Study, players:Player[], x:Metric, y:Metric, selected:number, compare:number, inspect:(p:Player)=>void
}) {
  const rows = scatterRows(players,x.key,y.key).sort((a,b) =>
    Number([selected,compare,data.targetId].includes(a.player.id)) - Number([selected,compare,data.targetId].includes(b.player.id)));
  const upper = (key: MetricKey) => Math.ceil(Math.max(...data.profiles.map(p => p.values[key] ?? 0)));
  const xMax = upper(x.key), yMax = upper(y.key);
  return <div className="lab-plot"><div className="lab-axis-y">{label(y)}</div>
    <div className="lab-grid">{[0,1,2,3,4].map(i => <div key={i} className="lab-grid-line" style={{bottom:i*25+'%'}}><span>{+(yMax*i/4).toFixed(2)}</span></div>)}
    {[0,1,2,3,4].map(i => <div key={i} className="lab-grid-v" style={{left:i*25+'%'}}><span>{+(xMax*i/4).toFixed(2)}</span></div>)}
    {rows.map(({player:p,x:px,y:py}) => <button key={p.id} className={'lab-point '+[(p.id===selected?'selected':''),(p.id===compare?'comparison':''),(p.id===data.targetId?'target':'')].join(' ')}
      style={{left:100*px/xMax+'%',bottom:100*py/yMax+'%'}} onClick={()=>inspect(p)} onFocus={()=>inspect(p)}
      title={p.name+' · '+number(px)+' / '+number(py)} aria-label={p.name+', '+label(x)+' '+px+', '+label(y)+' '+py}/>)}</div>
    <div className="lab-axis-x">{label(x)}</div></div>;
}

export default function LabWorkspace({data}:{data:Study}) {
  const search = useSearchParams();
  const params = new URLSearchParams(search.toString());
  const filters = readCohortFilters(params);
  const carriedSearch = readAnalyticsState(params).query;
  const players = filterCohort(data.profiles, filters);
  const sorted = [...data.profiles].sort((a,b)=>a.name.localeCompare(b.name));
  const selected = data.profiles.find(p=>String(p.id)===params.get('player')) ?? data.profiles.find(p=>p.ranks?.category===1)!;
  const compare = data.profiles.find(p=>String(p.id)===params.get('compare')) ?? data.profiles.find(p=>p.id===data.targetId)!;
  const metric = (param:string, fallback:MetricKey) => data.metrics.find(m=>m.key===params.get(param)) ?? data.metrics.find(m=>m.key===fallback)!;
  const x = metric('x','np_shots90');
  const requestedY = metric('y','npg90');
  const y = requestedY.key === x.key ? data.metrics.find(m=>m.key===(x.key==='npg90'?'np_shots90':'npg90'))! : requestedY;
  const measure = metric('metric','npg90');
  const activeFilters = (Object.keys(filters) as (keyof typeof filters)[]).filter(key=>filters[key]!==defaultCohortFilters[key]).length;
  const distribution = params.get('view')==='distribution';
  const bins = histogram(data.profiles,players,measure.key);
  const [inspection,setInspection] = useState<{id:number,search:string}|null>(null);
  const [binChoice,chooseBin] = useState<{index:number,search:string}|null>(null);
  const inspected = inspection?.search===search.toString() ? data.profiles.find(p=>p.id===inspection.id)! : selected;
  const binIndex = binChoice?.search===search.toString() ? binChoice.index : null;
  const inspect = (p:Player) => setInspection({id:p.id,search:search.toString()});
  const contributing = distribution ? bins.reduce((n,b)=>n+b.players.length,0) : scatterRows(players,x.key,y.key).length;
  const omitted = players.length-contributing;
  function navigate(next:URLSearchParams) {
    const query = next.toString();
    if (query !== window.location.search.slice(1)) window.history.replaceState(null,'',window.location.pathname+(query?'?'+query:''));
  }
  function update(key:string,value:string) {
    const next=new URLSearchParams(window.location.search);
    if (key==='x' && value===y.key) next.set('y',x.key);
    if (key==='y' && value===x.key) next.set('x',y.key);
    next.set(key,value);
    navigate(next);
  }
  function reportLink(p: Player) {
    return analyticsHref('/dashboard/recruitment',readAnalyticsState(params),{player:p.id});
  }
  const measurementKeys = distribution ? [measure] : x.key===y.key ? [x] : [x,y];
  const maxCount = Math.max(1,...bins.map(b=>b.players.length));
  return <main className="qs-lab"><header className="lab-heading"><div className="lab-kicker">Wyscout / Big Five · 2017/18</div>
    <h1>Data Lab</h1><p>Explore how players compare across the released Salah study cohort.</p></header>
    {carriedSearch && <p>Player and club search is carried back to Overview and Explorer. Data Lab uses the cohort controls below.</p>}
    <div className="lab-toolbar"><div className="lab-modes" aria-label="Chart type">{['Scatter','Distribution'].map((v,i)=>
      <button key={v} aria-pressed={distribution===Boolean(i)} onClick={()=>update('view',v.toLowerCase())}>{v}</button>)}</div>
    <details className="lab-filters"><summary>Cohort filters{activeFilters>0 ? ` (${activeFilters})` : ''}</summary><CohortFilterControls players={data.profiles} filters={filters} onChange={f=>{
      const next = new URLSearchParams(window.location.search);
      writeCohortFilters(next,f); navigate(next);
    }}/>
      {activeFilters > 0 && <button type="button" onClick={() => {
        const next = new URLSearchParams(window.location.search);
        navigate(writeCohortFilters(next, defaultCohortFilters));
      }}>Reset filters</button>}
    </details></div>
    <div className="lab-layout"><section className="lab-card lab-chart"><div className="lab-card-head">
      <h2>{distribution?'Metric distribution':'Player scatter'}</h2><p aria-live="polite">{contributing} contributing · {omitted} omitted · {players.length} filtered of {data.referenceSize} released</p></div>
      <div className="lab-axis-controls">{distribution ? <MetricSelect title="Distribution metric" metric={measure} metrics={data.metrics} onChange={v=>update('metric',v)}/> : <>
        <MetricSelect title="X-axis" metric={x} metrics={data.metrics} onChange={v=>update('x',v)}/>
        <MetricSelect title="Y-axis" metric={y} metrics={data.metrics} onChange={v=>update('y',v)}/></>}</div>
      {distribution ? <><div className="lab-hist-title">Players per bin</div><div className="lab-hist">{bins.map((b,i)=>{
        const hasSelected=b.players.some(p=>p.id===selected.id), hasCompare=b.players.some(p=>p.id===compare.id), hasTarget=b.players.some(p=>p.id===data.targetId);
        return <button key={i} aria-label={b.low+' to '+b.high+', '+b.players.length+' players'+(hasSelected?', includes selected player':'')+(hasCompare?', includes comparison player':'')+(hasTarget?', includes Salah':'')} aria-pressed={binIndex===i}
          onClick={()=>chooseBin({index:i,search:search.toString()})}>
          <span className={'lab-bar '+(hasSelected?'selected ':'')+(hasCompare?'comparison ':'')+(hasTarget?'target':'')} style={{height:(b.players.length/maxCount*77)+'%'}}><b>{b.players.length}</b></span>
          <span className="lab-bin-label">{b.low.toFixed(1)}</span></button>;
      })}</div><div className="lab-axis-x">{label(measure)} · bin lower bound</div>
      {binIndex!==null&&<div className="lab-bin-detail" aria-live="polite">Bin {binIndex+1} · {bins[binIndex].low} ≤ value {binIndex===9?'≤':'<'} {bins[binIndex].high} · {bins[binIndex].players.length} players</div>}</> :
      <Scatter data={data} players={players} x={x} y={y} selected={selected.id} compare={compare.id} inspect={inspect}/>}
      <div className="lab-legend"><span><i/>Cohort</span><span><i/>Selected · {selected.name}</span>{compare.id!==data.targetId&&<span className="lab-compare-key"><i/>Comparison · {compare.name}</span>}<span className="lab-target-key"><i/>Target · Mohamed Salah</span></div>
      {contributing===0&&<p className="lab-bin-detail">No profiles have the required measurements for these filters.</p>}
    </section>
    <aside className="lab-card lab-inspector"><h2>Player inspection</h2>
      {([[selected,'Selected player','player'],[compare,'Comparison player','compare']] as const).map(([p,title,key])=>
        <label key={String(key)}>{String(title)}<select value={p.id} onChange={e=>update(String(key),e.target.value)}>{sorted.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>)}
      <div className="lab-readout" aria-live="polite"><h3>{inspected.name}</h3><p>{inspected.clubs.map(c=>c.name).join(' / ')} · {inspected.minutes.toLocaleString('en-US')} min</p>
        {!players.some(v=>v.id===inspected.id)&&<p>Outside current filters</p>}
        <dl>{measurementKeys.map(m=><div key={m.key}><dt>{label(m)}</dt><dd>{number(inspected.values[m.key])}</dd></div>)}</dl>
        <Link href={reportLink(inspected)}>Open scouting report <span aria-hidden="true">↗</span></Link>
      </div></aside></div>
    <details className="lab-card lab-table"><summary>Player data table <span>{players.length} profiles</span></summary><div><table><thead><tr><th>Player</th>{measurementKeys.map(m=><th key={m.key}>{label(m)}</th>)}</tr></thead><tbody>
      {players.map(p=><tr key={p.id}><th><Link href={reportLink(p)}>{p.name}</Link></th>{measurementKeys.map(m=><td key={m.key}>{number(p.values[m.key])}</td>)}</tr>)}</tbody></table></div></details>
    <StudyAttribution/>
  </main>;
}
