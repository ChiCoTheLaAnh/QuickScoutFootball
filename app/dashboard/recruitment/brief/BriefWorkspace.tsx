'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { PlayerIdentity } from '@/app/analytics/PlayerIdentity';
import { analyticsHref, maxComparisonPlayers, readAnalyticsState, type HistoricalMetric } from '@/src/lib/recruitment/analyticsState';
import { briefSessionKey, evaluateBrief, newBrief, restoreBrief, type Brief, type BriefCriteria } from '@/src/lib/recruitment/brief';
import { briefPath, comparisonPath, formatValue, metricDefinitions, profilePath, similarityPath, sortPlayers } from '@/src/lib/recruitment/playerAnalytics';
import { createPublicSimilarity, distanceLabels, type SimilarityCandidate } from '@/src/lib/recruitment/publicSimilarity';
import type { Player, Study } from '@/src/lib/recruitment/wyscout';
import StudyAttribution from '../StudyAttribution';
import '@/app/analytics/playerAnalytics.css';
import './brief.css';

type Candidate = ReturnType<typeof evaluateBrief>[number];

export function BriefWorkspace({study, evidence}: {study: Study; evidence: string}) {
  const params = useSearchParams();
  const requested = Number(params.get('target'));
  const target = study.profiles.find(player => player.id === requested);
  const [draft, setDraft] = useState<Brief | null>(null);
  const [error, setError] = useState('');
  const [showAll, setShowAll] = useState(false);
  const analytics = readAnalyticsState(new URLSearchParams());

  useEffect(() => {
    // Browser storage is read after hydration so the server and first client render agree.
    const handle = window.setTimeout(() => {
      let stored: string | null;
      try {
        stored = sessionStorage.getItem(briefSessionKey);
      } catch {
        setDraft(newBrief(evidence, target?.id ?? null));
        setError('Browser session storage is unavailable. Keep this page open to retain your work.');
        return;
      }
      try {
        const initial = stored === null ? newBrief(evidence, target?.id ?? null)
          : restoreBrief(JSON.parse(stored), evidence, study.profiles);
        setDraft(initial);
        setError('');
      } catch {
        setDraft(null);
        setError('The saved brief cannot be opened. Start a new brief to replace it.');
      }
    }, 0);
    return () => window.clearTimeout(handle);
  }, [evidence, study, target?.id]);

  const similarity = useMemo(() => createPublicSimilarity(study), [study]);
  const criteria = draft?.criteria;
  const selected = draft?.comparison ?? [];
  const reference = criteria?.mode === 'replacement' ? criteria.reference : null;
  const ranked = useMemo(() => reference === null ? null : similarity.rank(reference), [similarity, reference]);
  const ranking = useMemo<Map<number, SimilarityCandidate>>(() => ranked?.status === 'ok'
    ? new Map(ranked.candidates.map(candidate => [Number(candidate.playerId), candidate])) : new Map(), [ranked]);
  const labels = useMemo<Map<number, string>>(() => ranked?.status === 'ok' ? distanceLabels(ranked.candidates) : new Map(), [ranked]);
  const comparisons = useMemo(() => criteria ? evaluateBrief(study.profiles, criteria) : [], [criteria, study.profiles]);
  const byId = new Map(comparisons.map(candidate => [candidate.player.id, candidate]));
  const ready = Boolean(criteria?.objective.trim() && (criteria.mode === 'role-first' || criteria.reference !== null));
  const performanceOrder = criteria ? sortPlayers(comparisons.map(({player}) => player), {
    metric: criteria.sortMetric, mode: 'raw', direction: 'desc',
  }) : [];
  const ordered = ranked?.status === 'ok' ? [
    ...ranked.candidates.flatMap(({playerId}) => {
      const row = byId.get(Number(playerId));
      return row ? [row.player] : [];
    }),
    ...performanceOrder.filter(player => !ranking.has(player.id)),
  ] : performanceOrder;
  const eligible = ordered.filter(player => byId.get(player.id)?.status === 'eligible');
  const rankedEligible = eligible.filter(player => ranking.has(player.id));
  const performanceEligible = eligible.filter(player => !ranking.has(player.id));
  const unresolved = ordered.filter(player => byId.get(player.id)?.status === 'unresolved');
  const clubNames = [...new Set(study.profiles.flatMap(player => player.clubs
    .filter(club => !criteria?.league || club.league === criteria.league).map(club => club.name)))].sort();

  function save(value: Brief) {
    setDraft(value);
    try {
      sessionStorage.setItem(briefSessionKey, JSON.stringify(value));
      setError('');
    } catch {
      setError('This browser could not save the brief. Keep this page open to retain your changes.');
    }
  }

  function update(patch: Partial<BriefCriteria>) {
    if (draft) save({...draft, criteria: {...draft.criteria, ...patch}});
  }

  function reset() {
    setShowAll(false);
    save(newBrief(evidence, target?.id ?? null));
  }

  function shortlist(player: Player) {
    if (!draft || draft.shortlist.some(entry => entry.id === player.id)) return;
    save({...draft, shortlist: [...draft.shortlist, {
      id: player.id, savedCriteria: draft.criteria, rationale: '', notes: '', videoQuestion: '',
    }]});
  }

  function toggleSelection(id: number) {
    if (!draft) return;
    if (selected.includes(id)) {
      save({...draft, comparison: selected.filter(item => item !== id)});
    } else if (selected.length < maxComparisonPlayers) {
      save({...draft, comparison: [...selected, id]});
    }
  }

  function candidateCard(player: Player) {
    const rank = ranking.get(player.id);
    const evaluation = byId.get(player.id);
    const saved = draft?.shortlist.some(entry => entry.id === player.id);
    const checked = selected.includes(player.id);
    return <li className="v5-surface brief-card" key={player.id}>
      <PlayerIdentity player={player} compact />
      <p>{player.minutes.toLocaleString('en')} historical minutes</p>
      <details><summary>Performance evidence</summary>
        <dl>{study.metrics.map(metric => <div key={metric.key}>
          <dt>{metric.label} · {metric.unit} · Reference N = {metric.n}</dt>
          <dd>{formatValue(player.values[metric.key], 6)} · Percentile {formatValue(player.percentiles[metric.key])}</dd>
        </div>)}</dl>
        {evaluation?.checks.map((check,index) => <p key={index}>
          {study.metrics.find(metric => metric.key === check.metric)?.label} · {check.required ? 'Required' : 'Preferred'} · {check.outcome}
        </p>)}
      </details>
      {criteria?.mode === 'replacement' && <p>Similarity · {rank
        ? <>Overall rank {rank.rank} · Distance {labels.get(rank.distance)} · <Link href={analyticsHref(similarityPath, {
          ...analytics, similarityReference: criteria.reference, similarityCandidate: player.id,
        }) + '&from=brief'}>Feature contributions for {player.name}</Link></>
        : 'Unavailable for this reference or candidate'}</p>}
      <p>Feasibility · Unavailable{criteria?.mandatoryFeasibility ? ' · Required evidence unresolved' : ''}</p>
      <div className="brief-actions">
        <Link href={analyticsHref(profilePath, {...analytics, section: 'performance'}, {player: player.id}) + '&from=brief'}>Profile for {player.name}</Link>
        <label><input type="checkbox" checked={checked} disabled={!checked && selected.length >= maxComparisonPlayers}
          onChange={() => toggleSelection(player.id)}/>
          Compare {player.name}</label>
        <button type="button" aria-label={saved ? 'Shortlisted ' + player.name : 'Shortlist ' + player.name}
          disabled={saved || evaluation?.status !== 'eligible'} onClick={() => shortlist(player)}>{saved ? 'Shortlisted' : 'Shortlist'}</button>
      </div>
    </li>;
  }

  return <main className="v5-overview pa-workspace brief-workspace">
    <header className="v5-surface brief-panel">
      <h1>Recruitment brief</h1>
      {params.has('target') && <Link href={briefPath}>Open saved brief</Link>}
      <p>Historical Wyscout 2017/18 · 152 published wide forwards · 151 complete similarity profiles</p>
      <p>Briefs, shortlist entries and notes are saved in this browser tab for the session.</p>
      {draft && <nav aria-label="Recruitment brief sections">
        <a href="#brief-candidates">Candidate discovery</a>{' · '}<a href="#brief-shortlist">Shortlist</a>
      </nav>}
    </header>
    {error && <p role="alert">{error}</p>}
    {!draft && (error ? <button type="button" onClick={reset}>Start a new brief</button> : <p role="status">Loading brief…</p>)}
    {draft && criteria && <>
      <details className="v5-surface brief-panel">
        <summary>Replace this brief</summary>
        <p>Starting a new brief clears the current session brief, shortlist and notes.</p>
        <button type="button" onClick={reset}>Clear and start a new brief</button>
      </details>
      <section className="v5-surface brief-panel" aria-labelledby="brief-objective">
        <h2 id="brief-objective">Objective and eligibility</h2>
        <div className="brief-fields">
          <label>Recruitment objective <textarea required value={criteria.objective} onChange={e => update({objective:e.target.value})}/></label>
          <label>Position and player profile <textarea value={criteria.profile} onChange={e => update({profile:e.target.value})}/></label>
          <label>Discovery mode <select value={criteria.mode} onChange={e => update({mode:e.target.value === 'replacement' ? 'replacement' : 'role-first'})}>
            <option value="role-first">Role-first</option><option value="replacement">Replacement</option>
          </select></label>
          {criteria.mode === 'replacement' && <label>Reference player <select value={criteria.reference ?? ''} onChange={e => update({reference:Number(e.target.value) || null})}>
            <option value="">Choose a released player</option>
            {sortPlayers(study.profiles, null).map(player => <option key={player.id} value={player.id}>{player.name}</option>)}
          </select></label>}
          {target && target.id !== criteria.reference && <button type="button" onClick={() => update({mode:'replacement',reference:target.id})}>
            Use {target.name} as reference
          </button>}
          <label>Historical competition <select value={criteria.league} onChange={e => update({league:e.target.value, club:''})}>
            <option value="">All competitions</option>
            {Object.keys(study.competitionFixtures).map(league => <option key={league}>{league}</option>)}
          </select></label>
          <label>Historical club <select value={criteria.club} onChange={e => update({club:e.target.value})}>
            <option value="">All clubs</option>{clubNames.map(club => <option key={club}>{club}</option>)}
          </select></label>
          <label>Minimum minutes <input type="number" min={1200} step={1} value={criteria.minMinutes}
            onChange={e => { if (e.target.validity.valid) update({minMinutes: e.target.valueAsNumber || 1200}); }}/></label>
          <label>{ranked?.status === 'ok' ? 'Sort candidates without similarity' : 'Performance sort'} <select value={criteria.sortMetric} onChange={e => update({sortMetric:e.target.value as HistoricalMetric})}>
            {study.metrics.map(metric => <option key={metric.key} value={metric.key}>{metric.label}</option>)}
          </select></label>
        </div>
        <p>Club and competition match historical stints. Minutes and performance pool eligible season activity.</p>
      </section>
      <section className="v5-surface brief-panel" aria-labelledby="brief-criteria">
        <h2 id="brief-criteria">Performance criteria</h2>
        <form className="brief-fields" onSubmit={event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const metric = study.metrics.find(item => item.key === fields.get('metric'));
          if (metric) update({metrics:[...criteria.metrics, {metric:metric.key, minimum:Number(fields.get('minimum')), required:fields.get('required') === 'on'}]});
        }}>
          <label>Measure <select name="metric">{study.metrics.map(metric => <option key={metric.key} value={metric.key}>{metric.label} · {metric.unit}</option>)}</select></label>
          <label>Minimum observed value <input name="minimum" type="number" min={0} step="any" required/></label>
          <label><input name="required" type="checkbox" defaultChecked/> Required for eligibility</label>
          <button type="submit">Add criterion</button>
        </form>
        <ul>{criteria.metrics.map((criterion,index) => {
          const metric = study.metrics.find(metric => metric.key === criterion.metric)!;
          return <li key={index}>{metric.label} ≥ {criterion.minimum} {metric.unit} · {criterion.required ? 'Required' : 'Preferred'}.
            {' '}{metricDefinitions[metric.key]}{' '}
            <button type="button" aria-label={'Remove criterion ' + (index + 1)} onClick={() => update({metrics:criteria.metrics.filter((_,i) => i !== index)})}>Remove</button>
          </li>;
        })}</ul>
        <h3>Feasibility</h3>
        <p>Fee, market value, contract terms, current availability and age eligibility are unavailable in this release.</p>
        <label>Feasibility requirements <textarea value={criteria.feasibility} onChange={e => update({feasibility:e.target.value})}/></label>
        <label><input type="checkbox" checked={criteria.mandatoryFeasibility} onChange={e => update({mandatoryFeasibility:e.target.checked})}/> Require verification before eligibility</label>
      </section>
      <section className="brief-panel" id="brief-candidates" aria-labelledby="brief-discovery">
        <h2 id="brief-discovery">Candidate discovery</h2>
        {!ready && <p>Enter an objective{criteria.mode === 'replacement' ? ' and choose a reference player' : ''} to see candidates.</p>}
        <section className="v5-surface brief-panel" aria-labelledby="brief-comparison">
          <h3 id="brief-comparison">Saved comparison selection</h3>
          <p>{selected.length} of {maxComparisonPlayers} selected for comparison.</p>
          {selected.length > 0 && <ul className="brief-selection">
            {selected.map(id => {
              const player = study.profiles.find(item => item.id === id)!;
              return <li key={id}>
                <Link href={analyticsHref(profilePath, {...analytics, section: 'performance'}, {player: id}) + '&from=brief'}>{player.name}</Link>
                <span>{byId.get(id)?.status ?? (reference === id ? 'Current reference' : 'Outside current filters')}</span>
                <button type="button" aria-label={'Remove ' + player.name + ' from brief comparison'} onClick={() => toggleSelection(id)}>Remove</button>
              </li>;
            })}
          </ul>}
          {selected.length >= 2 && <>
            <Link href={analyticsHref(comparisonPath, {...analytics, players:selected, reference:selected[0]}) + '&from=brief'}>Open selected comparison</Link>
            <p>Edits in Comparison stay with that view. Your saved selection stays here.</p>
          </>}
        </section>
        {ready && <>
          <p role="status">{eligible.length} eligible · {unresolved.length} unresolved · {comparisons.length - eligible.length - unresolved.length} excluded by required measures · {comparisons.length} in scope</p>
          {!comparisons.length && <p>No released profiles match these filters.</p>}
          {criteria.mode === 'replacement' && ranked?.status !== 'ok' && <p>Similarity is unavailable for this reference. Choose a complete reference or switch to role-first discovery.</p>}
          {ranked?.status === 'ok' && comparisons.length > 0 && !comparisons.some(({player,status}) => status !== 'excluded' && ranking.has(player.id)) &&
            <p>No matching candidates have available similarity evidence.</p>}
          {rankedEligible.length > 0 && <section aria-labelledby="brief-ranked">
            <h3 id="brief-ranked">Similarity-ranked eligible candidates</h3>
            <ul className="brief-list">{(showAll ? rankedEligible : rankedEligible.slice(0,12)).map(candidateCard)}</ul>
          </section>}
          {performanceEligible.length > 0 && <section aria-labelledby="brief-performance">
            <h3 id="brief-performance">{criteria.mode === 'replacement' ? 'Performance evidence only' : 'Performance-ranked eligible candidates'}</h3>
            {criteria.mode === 'replacement' && <p>These eligible candidates have no similarity distance. Their order follows the selected performance measure.</p>}
            <ul className="brief-list">{(showAll ? performanceEligible : performanceEligible.slice(0,12)).map(candidateCard)}</ul>
          </section>}
          {Math.max(rankedEligible.length, performanceEligible.length) > 12 &&
            <button type="button" onClick={() => setShowAll(all => !all)}>{showAll ? 'Show fewer candidates' : 'Show all eligible candidates'}</button>}
          {unresolved.length > 0 && <details><summary>Unresolved candidates ({unresolved.length})</summary>
            <ul className="brief-list">{unresolved.map(candidateCard)}</ul></details>}
        </>}
      </section>
      <section className="v5-surface brief-panel" id="brief-shortlist" aria-labelledby="brief-video">
        <h2 id="brief-video">Shortlist for video review</h2>
        {!draft.shortlist.length && <p>Add eligible candidates to prepare video review.</p>}
        <ul className="brief-list">{draft.shortlist.map(entry => {
          const player = study.profiles.find(player => player.id === entry.id)!;
          function edit(patch: Partial<Pick<typeof entry, 'rationale' | 'notes' | 'videoQuestion'>>) {
            if (draft) save({...draft, shortlist:draft.shortlist.map(item => item.id === entry.id ? {...item,...patch} : item)});
          }
          return <li className="brief-card" key={entry.id}>
            <PlayerIdentity player={player} compact/>
            <p>Current eligibility · {byId.get(entry.id)?.status ?? 'outside scope'}</p>
            <details><summary>Saved brief context</summary>
              <p>{entry.savedCriteria.objective} · {entry.savedCriteria.mode} · Wyscout 2017/18</p>
              <p>{entry.savedCriteria.profile}</p>
              <p>{entry.savedCriteria.league || 'All competitions'} · {entry.savedCriteria.club || 'All clubs'} · {entry.savedCriteria.minMinutes} minimum minutes</p>
              {entry.savedCriteria.reference !== null && <p>Reference · {study.profiles.find(player => player.id === entry.savedCriteria.reference)?.name ?? 'Unavailable in this release'}</p>}
              {entry.savedCriteria.metrics.map((item,index) => <p key={index}>{study.metrics.find(metric => metric.key === item.metric)?.label} ≥ {item.minimum} · {item.required ? 'Required' : 'Preferred'}</p>)}
              <p>{entry.savedCriteria.feasibility}</p><p>Evidence SHA-256 · <code>{draft.evidence}</code></p>
            </details>
            <label>Rationale for {player.name} <textarea value={entry.rationale} onChange={e => edit({rationale:e.target.value})}/></label>
            <label>Notes for {player.name} <textarea value={entry.notes} onChange={e => edit({notes:e.target.value})}/></label>
            <label>Video question for {player.name} <textarea value={entry.videoQuestion} onChange={e => edit({videoQuestion:e.target.value})}/></label>
            <button type="button" onClick={() => save({...draft,shortlist:draft.shortlist.filter(item => item.id !== entry.id)})}>Remove {player.name}</button>
          </li>;
        })}</ul>
      </section>
    </>}
    <StudyAttribution state={analytics}/>
  </main>;
}
