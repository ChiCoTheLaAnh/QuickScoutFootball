'use client';

import { RecruitmentHandoff } from '@/app/analytics/RecruitmentHandoff';
import { hasCustomCandidateFilters, readAnalyticsState } from '@/src/lib/recruitment/analyticsState';

import { metricDefinitions as definitions } from '@/src/lib/recruitment/playerAnalytics';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useSearchParams} from 'next/navigation';
import type {Study,Player,Agreement} from '@/src/lib/recruitment/wyscout';

const methods={category:'Category-weighted distance',npg:'Non-penalty goals /90',attack:'Attacking-output distance',euclidean:'Standardized Euclidean',cosine:'Cosine distance'};
type Method=keyof typeof methods;
const tabs=['Overview','Statistical Profile','Comparison'] as const;
const fmt=(v:number|null|undefined,d=2)=> v==null?'Unavailable':v.toFixed(d);
const clubs=(p:Player)=>p.clubs.map(c=>c.name).join(' / ');
const methodName=(s:string)=>methods[s as Method]??(s==='pca'?'Exploratory PCA':s);
function Results({rows}:{rows:[string,Agreement][]}){
  return <div className="scroll" role="region" aria-label="Ranking comparisons" tabIndex={0}><table><thead><tr>{['Comparison','Common N','Spearman','Kendall','Shared top 5 / 10 / 20','Within common pool'].map(x=><th key={x}>{x}</th>)}</tr></thead>
    <tbody>{rows.map(([s,v])=><tr key={s}><th>{s.split(' vs ').map(methodName).join(' vs ')}</th><td>{v.common}</td><td>{fmt(v.spearman,3)}</td><td>{fmt(v.kendall,3)}</td><td>{[v.shared5,v.shared10,v.shared20].join(' / ')}</td><td>{[v.common_shared5,v.common_shared10,v.common_shared20].join(' / ')}</td></tr>)}</tbody></table></div>;
}
function Radar({data,p,target}:{data:Study,p:Player,target:Player}){
  const [overlay,setOverlay]=useState(true);
  const dims=[...new Set(data.metrics.map(m=>m.dimension))];
  const point=(i:number,r:number)=>[185+Math.cos(i*Math.PI/3-Math.PI/2)*r,124+Math.sin(i*Math.PI/3-Math.PI/2)*r];
  const percentiles = (player:Player) => dims.map(dim => {
    const values = data.metrics.filter(metric=>metric.dimension===dim).map(metric=>player.percentiles[metric.key]);
    return values.some(value=>value===null) ? null : values.reduce<number>((sum,value)=>sum+(value??0),0)/values.length;
  });
  const candidateAxes = percentiles(p);
  const targetAxes = percentiles(target);
  const polygon = (axes:(number|null)[]) => axes.includes(null) ? undefined
    : axes.map((radius,index)=>point(index,radius!).join(',')).join(' ');
  return <><label><input type="checkbox" checked={overlay} onChange={e=>setOverlay(e.target.checked)}/> Show {target.name} · dashed outline</label>
    <svg role="img" aria-label="Six dimensions, mean metric percentile by dimension" viewBox="0 0 370 254">
    {[25,50,75,100].map(r=><polygon key={r} points={dims.map((_,i)=>point(i,r)).join(' ')} fill="none" stroke="#43564c"/>)}
    {overlay&&<polygon points={polygon(targetAxes)} fill="none" stroke="#efac76" strokeDasharray="4 3"/>}
    {polygon(candidateAxes)&&<polygon points={polygon(candidateAxes)} stroke="#77dfa9" fill="#77dfa933"/>}
    {dims.map((dim,i)=><text key={dim} x={point(i,114)[0]} y={point(i,114)[1]} textAnchor="middle">{dim}</text>)}</svg>
    <p>Axes show mean reference percentiles. Shooting averages two measures. {polygon(candidateAxes)?'':'Candidate outline unavailable because scoring is missing.'}</p>
    <details><summary>Radar values</summary>
      <ul>{dims.map((dim,index)=><li key={dim}>
        {dim} · {p.name}: {candidateAxes[index] === null ? 'Unavailable' : fmt(candidateAxes[index],2) + ' percentile'}
        {overlay && <> · {target.name}: {targetAxes[index] === null ? 'Unavailable' : fmt(targetAxes[index],2) + ' percentile'}</>}
      </li>)}</ul>
    </details></>;
}
function Credits({data,hash}:{data:Study,hash:string}){
  const a=data.attribution;
  return <footer className="study-credits">Wyscout research release · <a href={a.licenseUrl}>{a.license}</a>
    <details><summary>Sources, limitations and reproduction</summary><p>{a.paper} · <a href={'https://doi.org/'+a.doi}>Research paper</a></p><p>{a.changes}</p>
    <ul>{a.sources.map(s=><li key={s.item}><a href={s.url}>{s.item} v{s.version}</a> · {s.authors.join(', ')}</li>)}</ul>
    <p>Artifact v{data.schemaVersion} · SHA-256 <code>{hash}</code></p>
    <p>From the project root run <code>python3 research/wyscout2017/pipeline.py</code>, then <code>python3 research/wyscout2017/profiling/analyze.py</code> and <code>python3 research/wyscout2017/release/build.py</code>.</p>
    <ul>{data.limitations.map(l=><li key={l}>{l}</li>)}</ul><p>Tactical suitability, recruitment accuracy and time savings remain unevaluated.</p></details></footer>;
}
export default function StudyWorkspace({data,hash}:{data:Study,hash:string}){
  const target=data.profiles.find(p=>p.id===data.targetId)!;
  const params=useSearchParams();
  const lookup=(key:string)=>data.profiles.find(player=>String(player.id)===params.get(key));
  const selected=lookup('player');
  const compared=lookup('compare');
  const invalid=(params.has('player')&&!selected)||(params.has('compare')&&!compared)||Boolean(selected&&compared?.id===selected.id);
  const p=(!invalid&&selected)||data.profiles.find(player=>player.ranks?.category===1)!;
  const opponent=(!invalid&&compared)||(p.id===target.id?data.profiles.find(player=>player.ranks?.category===1)!:target);
  const methodParam=params.get('method')??'';
  const method:Method=Object.hasOwn(methods,methodParam)?methodParam as Method:'category';
  const sortParam=params.get('sort')??'';
  const sort=['rank','name','minutes','starts','wideShare'].includes(sortParam)?sortParam:'rank';
  const reverse=params.get('reverse')==='1';
  const query=params.get('search')??'';
  const carriedFilters=hasCustomCandidateFilters(readAnalyticsState(new URLSearchParams(params)));
  const tab=invalid?'Overview':params.get('tab')==='comparison'?'Comparison':params.get('tab')==='statistics'?'Statistical Profile':'Overview';
  const showMethods=!invalid&&params.get('view')==='methods';
  const mobile=!invalid&&(Boolean(selected)||showMethods);
  const list=useRef<HTMLDivElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const lastRow=useRef<HTMLButtonElement|null>(null);
  const scroll=useRef(0);
  const pendingFocus=useRef<number | null>(null);
  const selectedId=selected?.id;

  useEffect(()=>{
    if (selectedId !== undefined && selectedId === pendingFocus.current) {
      pendingFocus.current=null;
      heading.current?.focus();
    }
  },[selectedId]);
  function urlWith(values:Record<string,string|null>){
    const url=new URL(window.location.href);
    Object.entries(values).forEach(([key,value])=>{if(value)url.searchParams.set(key,value);else url.searchParams.delete(key)});
    return url.pathname+url.search+url.hash;
  }
  function update(values:Record<string,string|null>,push=false){
    window.history[push?'pushState':'replaceState'](null,'',urlWith(values));
  }
  function setTab(next:typeof tabs[number]){
    update({player:String(p.id),tab:next==='Comparison'?'comparison':next==='Statistical Profile'?'statistics':null,view:null},!selected);
  }
  function openPlayer(player:Player,button:HTMLButtonElement){
    lastRow.current=button;
    scroll.current=list.current?.scrollTop??0;
    if (selectedId === player.id && !showMethods) heading.current?.focus();
    else pendingFocus.current=player.id;
    update({player:String(player.id),compare:null,tab:null,view:null},!selected||showMethods);
  }
  function restoreList(){
    requestAnimationFrame(()=>{
      if(list.current)list.current.scrollTop=scroll.current;
      (lastRow.current??list.current?.querySelector<HTMLButtonElement>('button'))?.focus({preventScroll:true});
    });
  }
  function backToList(){
    update({player:null,compare:null,tab:null,view:null});
    restoreList();
  }
  useEffect(()=>{
    function onBack(){
      const state=new URLSearchParams(window.location.search);
      if(!state.has('player')&&!state.has('view'))restoreList();
    }
    window.addEventListener('popstate',onBack);
    return ()=>window.removeEventListener('popstate',onBack);
  },[]);
  const listParams=new URLSearchParams(params);
  for(const key of ['player','compare','tab'])listParams.delete(key);
  listParams.set('view','methods');
  const ordered=data.profiles.filter(r=>r.id!==target.id && (r.name+' '+clubs(r)).toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>{
    if(!a.ranks||!b.ranks)return Number(!a.ranks)-Number(!b.ranks);
    const diff=sort==='rank'?a.ranks[method]-b.ranks[method]:sort==='name'?a.name.localeCompare(b.name):b[sort as 'minutes'|'starts'|'wideShare']-a[sort as 'minutes'|'starts'|'wideShare'];
    return (reverse?-diff:diff)||a.id-b.id;
  });
  const rankedCount=ordered.filter(player=>player.ranks).length;
  const gaps=p.squaredContributions;
  const byGap=gaps?[...data.metrics].sort((a,b)=>gaps[a.key]-gaps[b.key]):[];
  function evidence(m:Study['metrics'][number]){
    return <>{m.label}: <strong>{fmt(p.values[m.key])}</strong> against Salah’s {fmt(target.values[m.key])} {m.unit}.</>;
  }
  return <main className="vthree" data-mobile-report={mobile}>
    <header className="brief"><strong>Salah · Big Five 2017/18</strong><span>Retrospective similarity study · Wyscout</span><small><Link href={'?'+listParams.toString()} scroll={false}>Methods</Link> · <RecruitmentHandoff href="/dashboard/recruitment/v3">V3 simulation →</RecruitmentHandoff></small></header>
    {carriedFilters && <p>Overview and Explorer filters are carried in the link. This study uses the published Salah shortlist and its own search.</p>}
    <div className="layout"><aside className="study-controls"><h2>Shortlist</h2><label>Rank by <select value={method} onChange={e=>{update({method:e.target.value,sort:null,reverse:null})}}>{Object.entries(methods).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <p className="ranking-direction">{method==='npg'?'Higher scoring rates rank first.':'Lower distances indicate closer profiles.'}</p>
    <input type="search" aria-label="Search players or clubs" placeholder="Search player or club" value={query} onChange={e=>update({search:e.target.value})}/>
    <div className="sort"><label>Sort by <select value={sort} onChange={e=>{update({sort:e.target.value,reverse:null})}}>{Object.entries({rank:'Active ranking',minutes:'Minutes',starts:'Starts',wideShare:'Wide involvement',name:'Name'}).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><button onClick={()=>update({reverse:reverse?null:'1'})} aria-pressed={reverse}>Reverse order</button></div>
    <p className="shortlist-count">{rankedCount} ranked · {ordered.length-rankedCount} unranked</p>
    <div className="row labels study-row"><span>#</span><span>Player / club</span><span>{method==='npg'?'NPG/90':'Distance'}</span></div>
    <div className="list" ref={list}>{ordered.map(r=><button key={r.id} className="row study-row" aria-pressed={r.id===p.id} onClick={e=>openPlayer(r,e.currentTarget)}>
      <span>{r.ranks?.[method]??'—'}</span><span className="who"><b>{r.name}</b><small>{clubs(r)}</small></span><span>{r.scores?fmt(r.scores[method],3):'Unranked'}</span></button>)}{!ordered.length&&<p>No matching players.</p>}</div></aside>
    <article><button className={showMethods?'action':'back'} onClick={backToList}>← Back to shortlist</button>
    {showMethods?<><h1>Methods</h1><StudyMethods data={data}/></>:<><div className="identity"><p>{p.clubs.map(c=>c.league).join(' / ')} · 2017/18</p><h1 ref={heading} tabIndex={-1}>{p.name}</h1><p>{clubs(p)}</p>
    <dl className="exposure"><div><dt>Minutes</dt><dd>{p.minutes}</dd></div><div><dt>Starts</dt><dd>{p.starts}</dd></div><div><dt>Wide involvement</dt><dd title={p.wideActions+'/'+p.attackingHalfActions+' attacking-half actions'}>{fmt(100*p.wideShare,1)}%</dd></div></dl>
    <b>{p.ranks?'#'+p.ranks[method]+' of '+data.candidateCount+' · '+methods[method]+' · '+fmt(p.scores?.[method],3):p.id===target.id?'Study target':'Unranked · incomplete scoring profile'}</b></div>
    <div className="tabs study-tabs" role="tablist" aria-label="Player report">{tabs.map((t,i)=><button key={t} role="tab" id={'study-tab-'+i} aria-controls="study-panel" aria-selected={t===tab} tabIndex={t===tab?0:-1} onClick={()=>setTab(t)} onKeyDown={e=>{
      const next=({ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1} as Record<string,number>)[e.key];
      if(next!==undefined){e.preventDefault();setTab(tabs[next]);document.getElementById('study-tab-'+next)?.focus()}
    }}>{t}</button>)}</div>
    <div role="tabpanel" id="study-panel" aria-labelledby={'study-tab-'+tabs.indexOf(tab)}>
    {tab==='Overview'&&<section><h2>Profile against Salah</h2>{byGap.length?<><p className="finding">{evidence(byGap[0])}</p><p>This contributes least to the category-weighted gap. The largest contribution comes from {evidence(byGap[byGap.length-1])}</p></>:p.id===target.id?<p>Salah is the reference player for the five replacement rankings.</p>:<p>Sterling has six observed metrics. His non-penalty goals were withheld after a team-score discrepancy.</p>}
    {p.videoQuestion&&<div className="question"><b>Video question</b>{p.videoQuestion}</div>}<button className="action" onClick={()=>setTab('Comparison')}>Compare measurements →</button></section>}
    {tab==='Statistical Profile'&&<section><h2>Season measurements</h2><p>{data.eligibility} Percentiles use the {data.referenceSize}-player reference. Higher percentiles indicate higher observed values.</p>
    <table><thead><tr><th>Metric / definition</th><th>Measurement</th><th>Percentile</th><th>N</th></tr></thead><tbody>{data.metrics.map(m=><tr key={m.key}><th><details><summary>{m.label}</summary>{definitions[m.key]}</details></th><td>{fmt(p.values[m.key])} {p.values[m.key]!==null&&m.unit}</td><td>{p.percentiles[m.key]===null?'Unavailable':<>{fmt(p.percentiles[m.key],1)} <progress aria-label={m.label+' percentile'} value={p.percentiles[m.key]!} max={100}/></>}</td><td>{m.n}</td></tr>)}</tbody></table></section>}
    {tab==='Comparison'&&<Comparison data={data} player={p} opponent={opponent} onPair={(first,second)=>update({player:String(first),compare:String(second),tab:'comparison'})}/>}
    </div></>}<Credits data={data} hash={hash}/></article></div></main>;
}

function StudyMethods({data}:{data:Study}){
    return <><section><h2>Benchmark agreement</h2><p>150 complete candidates across all five methods. Each category has equal weight; non-penalty shots and shots on target share the shooting weight because both measure volume.</p>
    <details><summary>Five ranking methods</summary>{Object.entries(methods).map(([k,v])=><p key={k}><b>{v}</b> · {data.methods[k as Method]}</p>)}</details><Results rows={Object.entries(data.benchmark).filter(([key])=>!key.includes('pca'))}/></section>
    <section><h2>Ranking sensitivity</h2><p>Lowering the wide threshold to 50% retains {data.robustness['wide 0.5 minutes 1200'].shared10}/10. Raising the minutes floor to 1,800 retains {data.robustness['wide 0.6 minutes 1800'].shared10}/10.</p><details><summary>All 27 robustness comparisons</summary><Results rows={Object.entries(data.robustness)}/></details></section></>;
}

function Comparison({data,player,opponent,onPair}:{data:Study,player:Player,opponent:Player,onPair:(first:number,second:number)=>void}){
  const salahPair=player.id===data.targetId||opponent.id===data.targetId;
  const gaps=player.id===data.targetId?opponent.squaredContributions:player.squaredContributions;
  return <section><h2>{player.name} against {opponent.name}</h2>
    <div className="comparison-players">
      <label>First player <select value={player.id} onChange={e=>{
        const next=Number(e.target.value);
        onPair(next,next===opponent.id?player.id:opponent.id);
      }}>{data.profiles.map(other=><option value={other.id} key={other.id}>{other.name}</option>)}</select></label>
      <label>Compare with <select value={opponent.id} onChange={e=>{
        const next=Number(e.target.value);
        onPair(next===player.id?opponent.id:player.id,next);
      }}>{data.profiles.map(other=><option value={other.id} key={other.id}>{other.name}</option>)}</select></label>
    </div>
    <p>{player.name} · {player.minutes} minutes &nbsp; / &nbsp; {opponent.name} · {opponent.minutes} minutes</p>
    <div className="scroll"><table className="comparison-table"><caption>Season measurements · difference is {player.name} minus {opponent.name}</caption>
      <thead><tr><th>Measurement</th><th>{player.name}</th><th>{opponent.name}</th><th>Difference</th>{salahPair&&<th>Squared distance term</th>}</tr></thead>
      <tbody>{data.metrics.map(m=>{
        const left=player.values[m.key],right=opponent.values[m.key];
        const diff=left===null||right===null?null:left-right;
        return <tr key={m.key}><th>{m.label} ({m.unit})</th><td data-label={player.name}>{fmt(left)}</td><td data-label={opponent.name}>{fmt(right)}</td><td data-label="Difference">{diff!==null&&diff>0?'+':''}{fmt(diff)}</td>{salahPair&&<td data-label="Squared term">{fmt(gaps?.[m.key],4)}</td>}</tr>;
      })}</tbody></table></div>
    {salahPair&&<p>Available terms sum to the squared category-weighted distance for a complete profile.</p>}
    <h3>Percentile profile</h3><Radar data={data} p={player} target={opponent}/></section>;
}
