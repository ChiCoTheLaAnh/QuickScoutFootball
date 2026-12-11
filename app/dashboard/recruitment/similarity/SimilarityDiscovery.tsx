'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PlayerIdentity } from '@/app/analytics/PlayerIdentity';
import { usePlayerAnalytics } from '@/app/analytics/usePlayerAnalytics';
import { analyticsHref, hasCustomCandidateFilters, maxComparisonPlayers } from '@/src/lib/recruitment/analyticsState';
import { defaultCohortFilters, normalizeCandidateQuery } from '@/src/lib/recruitment/cohort';
import { briefPath, comparisonPath, formatValue, profilePath, toggleComparison } from '@/src/lib/recruitment/playerAnalytics';
import { createPublicSimilarity, distanceLabels, filterSimilarity, missingSimilarityMetrics } from '@/src/lib/recruitment/publicSimilarity';
import { historicalStudyHref } from '@/src/lib/recruitment/historicalStudyState';
import type { Player, Study } from '@/src/lib/recruitment/wyscout';
import { CohortFilterControls } from '../explorer/CohortFilters';
import StudyAttribution from '../StudyAttribution';
import { SimilarityEvidence } from './SimilarityEvidence';

const methodology = 'https://github.com/ChiCoTheLaAnh/QuickScoutFootball/blob/main/docs/data/V5_PUBLIC_SIMILARITY_VALIDATION.md';
const sensitivity = 'https://github.com/ChiCoTheLaAnh/QuickScoutFootball/blob/main/docs/data/V5_STATISTICAL_FOUNDATION.md#sensitivity-experiments';

function missingReason(study: Study, player: Player) {
  const missing = missingSimilarityMetrics(study.metrics, player);
  return missing.map(metric => metric.label).join(', ') + '. ' +
    (missing.some(metric => metric.key === 'npg90') ? 'Team-score reconciliation is unresolved.' : 'Required observations are unavailable.');
}

export function SimilarityDiscovery({ study }: { study:Study }) {
  const { state, params, update } = usePlayerAnalytics(study.profiles);
  const { similarityReference, similarityCandidate, filters, query } = state;
  const [referenceQuery, setReferenceQuery] = useState('');
  const inspector = useRef<HTMLElement>(null);
  const pendingFocus = useRef<number>(null);

  const fit = useMemo(() => createPublicSimilarity(study), [study]);
  const ranking = useMemo(() => similarityReference === null ? null : fit.rank(similarityReference),
    [fit, similarityReference]);
  const allRanked = ranking?.status === 'ok' ? ranking.candidates : null;
  const labels = useMemo(() => distanceLabels(allRanked ?? []), [allRanked]);
  const { ranked, unranked } = filterSimilarity(study, similarityReference ?? 0, allRanked ?? [], filters, query);
  const players = useMemo(() => new Map(study.profiles.map(player => [player.id, player])), [study]);
  const reference = players.get(similarityReference ?? 0);
  const candidate = players.get(similarityCandidate ?? 0);
  const selected = ranked.find(row => Number(row.playerId) === similarityCandidate);
  const hiddenSelection = !selected && allRanked?.some(row => Number(row.playerId) === similarityCandidate);
  const needle = normalizeCandidateQuery(referenceQuery).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const picker = study.profiles.filter(player => player.id === similarityReference ||
    player.name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().includes(needle))
    .sort((a,b) => a.name.localeCompare(b.name,'en') || a.id-b.id);
  const active = [
    query && 'Search “' + query + '”', filters.league, filters.club,
    filters.minMinutes !== defaultCohortFilters.minMinutes && `≥ ${formatValue(filters.minMinutes)} minutes`,
    filters.minWideShare !== defaultCohortFilters.minWideShare && `≥ ${formatValue(filters.minWideShare)}% wide share`,
    filters.completeOnly && 'Complete observations only',
  ].filter(Boolean);

  useEffect(() => {
    if (selected && pendingFocus.current === similarityCandidate) {
      pendingFocus.current = null;
      inspector.current?.focus();
    }
  }, [selected, similarityCandidate]);

  function pick(id: number | null) {
    setReferenceQuery('');
    update({ similarityReference:id, similarityCandidate:null });
  }

  function inspect(id: number) {
    if (similarityCandidate === id) inspector.current?.focus();
    else {
      pendingFocus.current = id;
      update({ similarityCandidate:id });
    }
  }

  const reset = () => update({ filters:defaultCohortFilters, query:'' });
  const profile = (id:number) => analyticsHref(profilePath, { ...state, section:'performance' }, { player:id });

  return <main className="v5-overview pa-workspace similarity">
    <header className="v5-overview-heading">
      <div><p className="v5-kicker">Wyscout · Big Five · 2017/18</p><h1>Similarity Discovery</h1>
        {params.get('from') === 'brief' && <Link href={briefPath}>Back to recruitment brief</Link>}
        <p>Measured similarity describes how closely two players align across seven historical performance metrics.</p></div>
      <Link href={historicalStudyHref(state)}>Historical Salah study</Link>
    </header>
    <section className="v5-surface similarity-picker" aria-label="Choose a reference">
      <h2>Choose a reference player</h2>
      <p>{fit.referenceSize} complete profiles from {study.referenceSize} released historical wide forwards.</p>
      <div className="pa-tools">
        <label>Search reference players<input type="search" value={referenceQuery} maxLength={100}
          onChange={event => setReferenceQuery(event.target.value)} /></label>
        <label>Reference player<select value={reference?.id ?? ''} onChange={event => pick(Number(event.target.value) || null)}>
          <option value="">Choose a player</option>{picker.map(player => {
            const missing = missingSimilarityMetrics(study.metrics,player);
            return <option key={player.id} value={player.id} disabled={missing.length > 0}>
              {player.name}{missing.length > 0 ? ' · Unavailable: ' + missing.map(metric => metric.label).join(', ') : ''}
            </option>;
          })}
        </select></label>
        {similarityReference !== study.targetId && <button type="button" onClick={() => pick(study.targetId)}>Explore the Salah example</button>}
      </div>
      {!picker.some(player => player.id !== similarityReference) && needle && <p>No other reference players match this search.</p>}
      {reference && <div className="similarity-reference"><PlayerIdentity player={reference} compact />
        <Link href={profile(reference.id)}>Open reference profile</Link></div>}
      {!allRanked && params.has('similarityReference') && <p role="status">
        {reference ? 'Similarity unavailable. ' + missingReason(study,reference) : 'This reference is unavailable in the released cohort.'}
      </p>}
    </section>

    {allRanked && reference && <>
      <section className="v5-surface similarity-filters" aria-label="Candidate constraints">
        <p role="status">{allRanked.length} total rankable · {ranked.length} matching ranked · {unranked.length} matching unranked</p>
        <details><summary>Candidate filters</summary>
          <form className="pa-tools" onSubmit={event => {
            event.preventDefault();
            update({ query:normalizeCandidateQuery(String(new FormData(event.currentTarget).get('query') ?? '')) });
          }}>
            <label>Search candidates<input type="search" name="query" key={query} defaultValue={query} maxLength={100} /></label>
            <button type="submit">Apply search</button>
          </form>
          <CohortFilterControls players={study.profiles} filters={filters} onChange={next => update({ filters:next })}/>
        </details>
        {hasCustomCandidateFilters(state) && <div className="v5-candidate-filters">
          <ul aria-label="Active candidate filters">{active.map(chip => <li key={String(chip)}>{chip}</li>)}</ul>
          <button type="button" onClick={reset}>Reset filters</button>
        </div>}
      </section>
      {hiddenSelection && <section className="v5-surface" aria-label="Candidate evidence unavailable">
        <h2>Candidate evidence unavailable</h2>
        <p>This candidate is hidden by the active filters.</p>
        <button type="button" onClick={reset}>Reset filters to show this player</button>
      </section>}
      <div className={selected ? 'similarity-results similarity-results-inspected' : 'similarity-results'}>
        <section className="v5-surface similarity-ranked">
          <h2>Ranked candidates</h2>
          {!ranked.length && <p>{unranked.length ? 'Matching profiles lack the measurements required for a rank.' : 'No candidates match these filters.'}</p>}
          {ranked.length > 0 && <div className="pa-table similarity-table" role="region" aria-label="Scrollable ranked candidates" tabIndex={0}>
            <table aria-label="Ranked candidates">
              <thead><tr><th scope="col">Overall rank</th><th scope="col">Player · historical club and league</th>
                <th scope="col">Minutes</th><th scope="col" aria-sort="ascending">Distance</th></tr></thead>
              <tbody>{ranked.map(row => {
                const player = players.get(Number(row.playerId))!;
                return <tr key={row.playerId} data-inspected={player.id === similarityCandidate}>
                  <td>{row.rank}</td><th scope="row">
                    <PlayerIdentity player={player} compact onSelect={() => inspect(player.id)} selected={player.id === similarityCandidate}/>
                  </th><td>{formatValue(player.minutes)}</td><td>{labels.get(row.distance)}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>}
        </section>
        {selected && candidate && <section className="v5-surface similarity-inspector" id="quick-inspector"
          tabIndex={-1} ref={inspector} aria-labelledby="similarity-evidence-heading">
          <h2 id="similarity-evidence-heading">Selected-candidate evidence</h2>
          <SimilarityEvidence reference={reference} candidate={candidate} ranked={selected} metrics={study.metrics}
            profileHref={profile(candidate.id)} focusHref={analyticsHref(comparisonPath,state) + '&focus=similarity'}
            add={() => update(toggleComparison(state,candidate.id))}
            comparisonState={state.players.includes(candidate.id) ? 'added' : state.players.length >= maxComparisonPlayers ? 'full' : 'available'}/>
          <a href={'#inspect-player-' + candidate.id}>Back to candidate in ranking</a>
        </section>}
      </div>
      <details className="v5-surface similarity-unranked">
        <summary>Unranked players — insufficient data ({unranked.length})</summary>
        {unranked.length ? <>
          <p>Missing observations prevent calculation. They carry no judgment about performance or similarity.</p>
          <ul>{unranked.map(player => <li key={player.id}><PlayerIdentity player={player} compact href={profile(player.id)}/>
            <p>Missing required measurements: {missingReason(study,player)}</p></li>)}</ul>
        </> : <p>No matching players have incomplete profiles.</p>}
      </details>
    </>}

    <section className="v5-surface similarity-method">
      <h2>What the distance measures</h2>
      <p>Smaller distances indicate closer measured profiles. These 2017/18 results describe statistical proximity. Player quality, tactical fit and recruitment suitability require separate evidence.</p>
      <details><summary>Methodology and sensitivity</summary>
        <p>We standardize the seven measurements using population means and standard deviations from the 151 complete profiles. Six categories have equal weight. Non-penalty shots and shots on target share the shooting weight. Distance is the square root of the sum of the weighted squared differences.</p>
        <p>Filters affect which ranks are shown. Published percentiles use the available observations for each metric. Rank order can be sensitive to weighting, especially near shortlist cutoffs.</p>
        <p><a href={methodology}>Validation and publication evidence</a> · <a href={sensitivity}>Sensitivity experiments</a></p>
      </details>
    </section>
    <StudyAttribution state={state} />
    <details className="v5-surface similarity-credits"><summary>Versioned source credits and changes</summary>
      <p>Event data collected by Wyscout. QuickScout reconstructed regulation minutes, aggregated season measurements,
        selected the historical wide-forward cohort, and standardized observations for these arbitrary-target rankings.</p>
      <ul>{study.attribution.sources.map(item => <li key={item.url}>
        <a href={item.url}>{item.item}, version {item.version}</a> · {item.authors.join(', ')}
      </li>)}</ul>
      <p><a href={'https://doi.org/' + study.attribution.doi}>{study.attribution.paper}</a> · <a href={study.attribution.licenseUrl}>{study.attribution.license}</a></p>
    </details>
  </main>;
}
