'use client';

import Link from 'next/link';
import { analyticsHref, maxComparisonPlayers, profileSections } from '@/src/lib/recruitment/analyticsState';
import { briefPath, comparisonPath, explorerPath, formatValue, presetDetails, profilePath, similarityPath, toggleComparison } from '@/src/lib/recruitment/playerAnalytics';
import { historicalStudyHref } from '@/src/lib/recruitment/historicalStudyState';
import type { Study } from '@/src/lib/recruitment/wyscout';
import { MetricList } from '../../../analytics/Measurements';
import { PlayerIdentity } from '../../../analytics/PlayerIdentity';
import { usePlayerAnalytics } from '../../../analytics/usePlayerAnalytics';
import StudyAttribution from '../StudyAttribution';
import '../../../analytics/playerAnalytics.css';

const labels = { overview:'Overview', performance:'Performance', similar:'Similar Players', comparison:'Comparison' };

export function PlayerProfile({ study }: { study: Study }) {
  const { state, params, update } = usePlayerAnalytics(study.profiles);
  const player = study.profiles.find(item=>item.id===state.player);
  const explorer = analyticsHref(explorerPath,state);
  if (!player) return <main className="v5-overview"><h1>Player Profile</h1><p>Choose a released player in <Link href={explorer}>Player Explorer</Link>.</p></main>;

  const observed = study.metrics.filter(metric=>player.values[metric.key]!==null);
  const missing = study.metrics.filter(metric=>player.values[metric.key]===null);
  const discovery = analyticsHref(similarityPath,{
    ...state, similarityReference:player.id, similarityCandidate:null,
  });
  const sorted = observed.filter(metric=>player.percentiles[metric.key]!==null)
    .sort((left,right)=>player.percentiles[right.key]!-player.percentiles[left.key]!);
  const highest = sorted[0], lowest = sorted.at(-1);
  const selected = state.players.includes(player.id);
  const comparisonState = selected || state.players.length>=maxComparisonPlayers ? state : toggleComparison(state,player.id);

  return <main className="v5-overview pa-workspace">
    <header className="v5-surface pa-profile-head">
      <Link href={explorer}>← Player Explorer</Link>
      {params.get('from') === 'brief' && <Link href={briefPath}>Back to recruitment brief</Link>}
      <PlayerIdentity player={player} heading/>
      <Link prefetch={false} href={briefPath + '?target=' + player.id}>Start brief with this player</Link>
      {state.section !== 'similar' && !missing.length && <Link href={discovery}>Find Similar Players</Link>}
      <p>{formatValue(player.minutes)} minutes · {player.starts} starts · {observed.length}/{study.metrics.length} measurements observed</p>
    </header>
    <nav className="v5-surface pa-tabs" aria-label="Profile sections">
      {profileSections.map(section=><Link key={section} href={analyticsHref(profilePath,{...state,section})}
        aria-current={state.section===section?'page':undefined} scroll={false}>{labels[section]}</Link>)}
    </nav>
    <section className="v5-surface pa-profile-content" aria-label={labels[state.section]}>
      {state.section==='overview' && <>
        <h2>Season overview</h2>
        <div className="pa-profile-summary">
          <MetricList player={player} metrics={study.metrics} keys={presetDetails.overview.metrics}/>
          <div><h3>Percentile summary</h3>
            {highest && lowest ? <p>Highest measured percentile: <strong>{highest.label} ({formatValue(player.percentiles[highest.key],1)})</strong>.
              Lowest: <strong>{lowest.label} ({formatValue(player.percentiles[lowest.key],1)})</strong>.</p> : <p>Percentile summary unavailable.</p>}
            <p>Percentiles use the published historical reference. Club affiliations describe recorded stints, with measurements pooled over the season.</p>
          </div>
        </div>
      </>}
      {state.section==='performance' && <>
        <h2>Season measurements</h2>
        <p>{observed.length} of {study.metrics.length} supported measurements observed. Each percentile uses the displayed reference denominator.</p>
        {observed.length<study.metrics.length && <p>Unavailable measurements are shown explicitly. {player.name==='R. Sterling' && 'Sterling’s non-penalty goals were withheld after a team-score discrepancy.'}</p>}
        <MetricList player={player} metrics={study.metrics} keys={study.metrics.map(metric=>metric.key)} definitions/>
      </>}
      {state.section==='similar' && <>
        <h2>Published similarity</h2>
        {player.id===study.targetId ? <>
          <p>Category-weighted distance · lower values indicate closer measured profiles.</p>
          <ol className="pa-similar">{study.profiles.filter(item=>item.ranks).sort((a,b)=>a.ranks!.category-b.ranks!.category).slice(0,5).map(item=>
            <li key={item.id}><PlayerIdentity player={item} compact href={analyticsHref(profilePath,{...state,section:'overview'},{player:item.id})}/>
              <strong>{formatValue(item.scores?.category ?? null,3)}</strong></li>)}</ol>
          <Link href={historicalStudyHref(state)}>Open the full Salah study</Link>
        </> : <p><Link href={analyticsHref(profilePath,state,{player:study.targetId})}>View Mohamed Salah’s published results</Link>.</p>}
        {missing.length ? <p>Similarity is unavailable for this reference. Missing required measurements: {missing.map(metric=>metric.label).join(', ')}.</p>
          : <p><Link href={discovery}>Find Similar Players</Link> across the historical wide-forward cohort.</p>}
      </>}
      {state.section==='comparison' && <>
        <h2>Compare measurements</h2>
        <p>{state.players.length} of {maxComparisonPlayers} comparison slots selected. {selected ? `${player.name} is selected.` : state.players.length===maxComparisonPlayers ? 'Remove a player to add this profile.' : ''}</p>
        <div className="pa-actions"><Link href={analyticsHref(comparisonPath,comparisonState)}>Open comparison</Link>
          <button type="button" disabled={!selected&&state.players.length>=maxComparisonPlayers}
            onClick={()=>update(toggleComparison(state,player.id))}>{selected?'Remove from comparison':'Add to comparison'}</button></div>
      </>}
    </section>
    <StudyAttribution state={state}/>
  </main>;
}
