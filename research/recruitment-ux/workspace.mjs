
const root = document.querySelector('main');
const theme = new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light';
document.documentElement.dataset.theme = theme;
let study;
let currentArea = 'analytics';
const defaults = {
  title: 'Wide forward · video shortlist', mode: 'replacement', minutes: 1500, league: 'All leagues',
  sort: 'similarity', query: '', shortlist: [], notes: {}, briefSaved: false,
};
let state;
try {
  state = { ...defaults, ...JSON.parse(sessionStorage.getItem('quickscout-ux-8-2b') ?? '{}') };
} catch {
  state = { ...defaults };
}
const analyticsDefaults = {
  league: 'All leagues', minutes: 1200, query: '', metric: 'npg90', direction: 'descending',
  preset: 'scoring', x: 'np_shots90', y: 'npg90', highlighted: null, reference: null,
  recentlyViewed: [], comparison: [],
};
state.analytics = { ...analyticsDefaults, ...state.analytics };
const analysis = state.analytics;
const save = () => sessionStorage.setItem('quickscout-ux-8-2b', JSON.stringify(state));
const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const fmt = (number, digits = 2) => number == null ? 'Unavailable' : number.toLocaleString('en', {maximumFractionDigits: digits, minimumFractionDigits: digits});
const opt = (value, label, current) => `<option value="${esc(value)}" ${value === current ? 'selected' : ''}>${esc(label)}</option>`;
const profileLink = (p, label = p.name) => `<a href="#player/${p.id}${currentArea === 'recruitment' ? '/recruitment' : ''}">${esc(label)}</a>`;
const affiliation = p => p.clubs.map(c => c.name + ' · ' + c.league).join(' / ');
const datum = key => study.metrics.find(metric => metric.key === key);
const supported = metric => metric.n >= 75 && metric.n / study.referenceSize >= 0.95;
const player = id => study.profiles.find(p => p.id === Number(id));
const target = () => player(study.targetId);
const replacing = () => state.mode === 'replacement';
const recruitmentReference = () => currentArea === 'recruitment' && state.briefSaved && replacing();
const refSize = () => study.referenceSize;
const leagues = () => ['All leagues', ...new Set(study.profiles.flatMap(p => p.clubs.map(c => c.league)).sort())];
const candidate = (p, id = 'save') => `<button type="button" data-save="${p.id}" aria-label="${state.shortlist.includes(p.id) ? 'Remove' : 'Shortlist'} ${esc(p.name)}">${state.shortlist.includes(p.id) ? '✓ Saved' : id === 'save' ? '+ Shortlist' : '+ Save'}</button>`;
const footnote = () => `<p class="notice">Historical 2017/18 evidence. Club filters select historical affiliations; metrics pool season activity across all stints. <a href="#methods">Coverage and definitions</a></p>`;

function hero(label, title, summary, detail = '') {
  return `<section class="hero"><div><p class="eyebrow">${label}</p><h1>${title}</h1><p class="muted">${summary}</p></div>${detail ? `<div class="hero-aside">${detail}</div>` : ''}</section>`;
}
function context(stats) {
  return `<dl>${stats.map(([label, value]) => `<dt>${label}</dt><dd>${value}</dd>`).join('')}</dl>`;
}
function minuteField() {
  return `<label>Minimum minutes<input type="number" name="minutes" min="1200" max="4000" step="100" value="${esc(state.minutes)}"></label>`;
}
function leagueField() {
  return `<label>Historical league<select name="league">${leagues().map(item => opt(item, item, state.league)).join('')}</select></label>`;
}
function brief() {
  return hero('Recruitment brief', 'From brief to shortlist.', 'Set the search scope and find evidence for the next video review.',
    context([['Dataset','Big Five · 2017/18'],['Public reference',refSize() + ' profiles'],['Valuation','Unavailable']])) +
    `<div class="layout"><form class="panel stack" id="brief-form">
       <h2>Define your brief</h2>
       ${analysis.highlighted ? `<p class="muted">Analytical context · ${esc(player(analysis.highlighted)?.name ?? 'Unavailable')}</p>` : ''}
       <label>Brief name<input name="title" value="${esc(state.title)}" maxlength="90" required></label>
       <div class="field-grid"><label>Recruitment mode<select name="mode">${opt('replacement','Reference-player replacement',state.mode)}${opt('role','Role-first · no reference',state.mode)}</select></label>
       <div><strong>Historical population</strong><br><span class="muted">Wide-forward reference cohort</span></div>
       ${minuteField()}${leagueField()}</div>
       <p class="notice" id="mode-context"></p>
       <div class="actions"><button class="primary" type="submit">Discover players <span aria-hidden="true">&nbsp;→</span></button><a href="#methods">Review data coverage</a></div>
     </form><aside class="panel"><h2>Screening scope</h2><p>Use non-penalty scoring, chance creation and forward passing to shape a video shortlist.</p><p class="muted">“Wide forward” describes observed attacking origins in this historical release. Tactical role suitability needs video review.</p></aside></div>`;
}
function matches(p) {
  return p.minutes >= state.minutes && (!replacing() || p.id !== study.targetId) &&
    (state.league === 'All leagues' || p.clubs.some(c => c.league === state.league)) &&
    (p.name + ' ' + affiliation(p)).toLowerCase().includes(state.query.toLowerCase());
}
function compareValues(left, right, desc) {
  if (left == null) return right == null ? 0 : 1;
  if (right == null) return -1;
  return (desc ? -1 : 1) * (left - right);
}
function discover() {
  if (!state.briefSaved) {
    return hero('Recruitment', 'Candidate discovery', 'Set a recruitment brief to define eligible candidates.') +
      '<div class="actions"><a class="button primary" href="#brief">Create a brief</a><a href="#explorer">Explore players independently</a></div>';
  }
  const mode = replacing() ? 'Replacement · M. Salah' : 'Role-first · no reference';
  const sorting = [
    ...(replacing() ? [['similarity','Salah distance']] : []),
    ['minutes','Minutes'], ['npg90','Non-penalty goals / 90'], ['key_passes90','Key passes / 90'],
  ];
  const rows = study.profiles.filter(matches).sort((a,b) => {
    const pick = p => state.sort === 'similarity' && replacing() ? p.scores?.category :
      state.sort === 'minutes' || state.sort === 'similarity' ? p.minutes : p.values[state.sort];
    return compareValues(pick(a), pick(b), !replacing() || state.sort !== 'similarity') || a.id - b.id;
  });
  return hero('Candidate discovery', 'Discover eligible players', esc(state.title),
    context([['Brief mode',mode],['Reference population',refSize() + ' fixed'],['Matching candidates',rows.length]])) +
    `<div class="layout"><section class="panel"><div class="actions" style="justify-content:space-between"><h2>Candidate evidence</h2><a href="#brief">Edit brief</a></div>
      <details class="candidate-filter" ${innerWidth > 630 ? "open" : ""}><summary>Candidate filters</summary><form id="filters" class="filters"><label>Player or club<input name="query" type="search" value="${esc(state.query)}" placeholder="Search by name"></label>
      ${leagueField()}${minuteField()}<label>Sort by<select name="sort">${sorting.map(([key,label]) => opt(key,label,state.sort)).join('')}</select></label><button type="submit">Apply filters</button></form></details>
      <p class="meta"><span>${rows.length} candidates</span><span class="tag">${refSize()} in fixed percentile cohort</span><a href="#methods">Coverage</a></p>
      <p class="mobile-table-hint muted">Scroll the table for more columns.</p><div class="table-scroll" role="region" aria-label="Candidate results table" tabindex="0"><table class="candidates"><thead><tr><th scope="col">Player / historical club</th><th scope="col">Minutes</th><th scope="col">NPG / 90</th><th scope="col">Key passes / 90</th>${replacing() ? '<th scope="col">Salah distance</th>' : ''}<th scope="col">Shortlist</th></tr></thead>
      <tbody>${rows.map(p => `<tr><td>${profileLink(p)}<br><small>${esc(affiliation(p))}</small></td><td>${fmt(p.minutes,0)}</td><td>${fmt(p.values.npg90)}</td><td>${fmt(p.values.key_passes90)}</td>${replacing() ? `<td>${fmt(p.scores?.category)}</td>` : ''}<td>${candidate(p,'compact')}</td></tr>`).join('')}</tbody></table></div>
      ${rows.length ? '' : '<p role="status">No candidates match the filters. Try another league or lower the search minutes.</p>'}</section>
      <aside class="stack"><section class="panel"><p class="eyebrow">Fixed reference</p><h2>Wide forwards</h2><p>Published historical cohort across five leagues. Candidate filters leave percentile denominators fixed.</p><p class="muted">${replacing() ? 'A smaller distance means closer measured style to Salah. It does not grade performance.' : 'Role-first mode uses sortable measurements without a reference distance.'}</p><a href="#methods">See metric coverage →</a></section>
      <section class="panel"><h2>Next decision</h2><p class="muted">Open a profile to inspect what the numbers support, then save players for video review.</p><a href="#lab">Open guided Data Lab →</a></section></aside></div>`;
}
function profile(p) {
  const available = study.metrics.filter(m => supported(m) && p.percentiles[m.key] != null)
    .sort((a,b) => p.percentiles[b.key] - p.percentiles[a.key]);
  return hero('Player profile', esc(p.name), esc(affiliation(p)),
    context([['Regulation minutes',fmt(p.minutes,0)],['Reference','Wide forwards · ' + refSize()],['Season','2017/18']])) +
    `<div class="layout"><section class="panel"><h2>Historical performance</h2><p class="muted">Observed measurements and percentiles against the fixed wide-forward reference.</p>
    ${available.length > 1 ? `<p class="meta"><span>Highest · ${esc(available[0].label)} (P${fmt(p.percentiles[available[0].key],0)})</span><span>Lowest · ${esc(available.at(-1).label)} (P${fmt(p.percentiles[available.at(-1).key],0)})</span></p>` : ''}
    <div class="table-scroll" role="region" aria-label="Historical metric measurements" tabindex="0"><table class="metrics"><thead><tr><th scope="col">Measure</th><th scope="col">Observed</th><th scope="col">Percentile</th><th scope="col">Reference n</th></tr></thead><tbody>
    ${study.metrics.map(m => {
      const n = supported(m) ? p.percentiles[m.key] : null;
      return `<tr><td>${esc(m.label)}</td><td class="metric-value">${fmt(p.values[m.key])} <small>${p.values[m.key] == null ? "" : esc(m.unit)}</small></td><td>${n == null ? 'Unavailable' : `<span class="metric-value">${fmt(n,0)}</span><span class="meter" aria-hidden="true"><span style="width:${n}%"></span></span>`}</td><td>${m.n} / ${refSize()}</td></tr>`;
    }).join('')}</tbody></table></div>${footnote()}</section>
    <aside class="panel stack"><h2>Video review</h2><p>${esc(p.videoQuestion ?? 'Review receiving position and next action against a settled defensive block.')}</p><div class="actions">${candidate(p)}
    ${comparePick(p)}
    ${recruitmentReference() && p.id !== study.targetId ? `<a class="button" href="#compare/${p.id}/recruitment">Compare with Salah</a>` : ''}</div>
    <p><a href="#comparison">Open player comparison</a></p><p><a href="#similarity/${p.id}">Check published similarity</a></p><p><a href="#brief/${p.id}">Open recruitment brief with player context</a></p>
    ${currentArea === 'recruitment' ? '<a href="#discover">Back to candidates</a>' : '<a href="#explorer">Back to Player Explorer</a>'}</aside></div>`;
}
function compare(p) {
  const ref = target();
  const available = p.id !== ref.id && p.squaredContributions;
  const total = available ? Object.values(p.squaredContributions).reduce((a,b) => a + b, 0) : 0;
  return hero('Player comparison', esc(p.name) + ' / Salah', 'Published historical reference-player comparison.',
    context([['Category distance',available ? fmt(p.scores.category) : 'Unavailable'],['Fitted complete reference','151 profiles'],['Valuation','Unavailable']])) +
    `<section class="panel"><h2>Where the profiles differ</h2>
    <p class="notice">Distance measures differences in this seven-feature statistical profile. It is separate from performance and recruitment suitability.</p>
    ${available ? '' : '<p role="status">Comparable distance is unavailable for this profile. Observed measures remain visible.</p>'}
    <div class="table-scroll" role="region" aria-label="Candidate and Salah evidence table" tabindex="0"><table class="metrics"><thead><tr><th scope="col">Measure</th><th scope="col">${esc(p.name)}</th><th scope="col">Salah</th><th scope="col">Share of squared distance</th></tr></thead><tbody>
    ${study.metrics.map(m => `<tr><td>${esc(m.label)}</td><td>${fmt(p.values[m.key])}</td><td>${fmt(ref.values[m.key])}</td><td>${available && total > 0 ? fmt(100 * p.squaredContributions[m.key] / total,1) + '%' : 'Unavailable'}</td></tr>`).join('')}</tbody></table></div>
    <div class="actions" style="margin-top:15px">${candidate(p)} ${profileLink(p,'Back to player profile')}</div></section>`;
}
const presets = {
  scoring: ['Shooting and scoring', 'np_shots90', 'npg90', 'Find high-volume shooters and check whether goals followed.'],
  creation: ['Creation and progression', 'progressive90', 'key_passes90', 'Compare forward passing activity with created chances.'],
};
function shortlist() {
  const selected = state.shortlist.map(player).filter(Boolean);
  return hero('Shortlist & evidence report', 'Prepare for video review', state.briefSaved ? esc(state.title) : 'Players saved from analytics',
    context([['Shortlisted players',selected.length],['Brief mode',state.briefSaved ? (replacing() ? 'Replacement · M. Salah' : 'Role-first') : 'Independent analytics'],['Valuation','Unavailable']])) +
    (selected.length ? `<div class="report">${selected.map(p => `<article class="panel stack">
    <div class="actions" style="justify-content:space-between"><h2>${profileLink(p)}</h2>${candidate(p)}</div>
    <p class="meta">${esc(affiliation(p))} · ${fmt(p.minutes,0)} minutes</p>
    <div class="meta"><span class="tag">NPG / 90 · ${fmt(p.values.npg90)}</span><span class="tag">Key passes / 90 · ${fmt(p.values.key_passes90)}</span>
    ${recruitmentReference() ? `<span class="tag">Salah distance · ${fmt(p.scores?.category)}</span>` : ''}</div>
    <p><strong>Video question</strong> · ${esc(p.videoQuestion ?? 'How does the player receive and create space against a settled block?')}</p>
    <label>Video notes<textarea data-note="${p.id}" placeholder="Record a question or evidence limitation">${esc(state.notes[p.id] ?? '')}</textarea></label></article>`).join('')}${footnote()}<a href="${state.briefSaved ? '#discover' : '#explorer'}">Return to player discovery</a></div>` :
    '<section class="panel"><h2>Your shortlist is empty</h2><p>Save candidates from discovery, profiles or comparison.</p><a class="button primary" href="#discover">Discover players</a></section>');
}
function methods() {
  return hero('Coverage & methodology', 'Know what the data supports', 'Public historical release · Wyscout Big Five · 2017/18',
    context([['Percentile cohort',refSize() + ' players'],['Similarity reference','151 complete profiles'],['Valuation','Unavailable']])) +
    `<section class="panel"><h2>Evidence policies</h2>
    <details open><summary>Percentile eligibility</summary><p>${esc(study.eligibility)}. This prototype displays metrics only at ≥75 observations and ≥95% coverage within this historical reference. Each row shows its fixed denominator. Coverage and thresholds require fresh validation for new data.</p></details>
    <details><summary>Similarity and unknown values</summary><p>${esc(study.methods.category)} Similarity uses only the frozen Salah reference and is separate from quality. Missing measures remain unavailable. Valuation has no published evidence here.</p></details>
    <details><summary>Club affiliation and role</summary><p>Club membership filters operate on historical affiliations. Metrics pool season activity across stints. Publisher Forward and the release’s wide-forward cohort are broad observed populations. They do not validate tactical roles or off-ball contribution.</p></details>
    <details><summary>Source, rights and separate historical study</summary><p>Wyscout · ${esc(study.attribution.paper)} · ${esc(study.attribution.changes)}. <a href="${esc(study.attribution.licenseUrl)}">CC BY 4.0</a>.</p><ul>${study.attribution.sources.map(s => `<li><a href="${esc(s.url)}">${esc(s.item)}</a> · ${esc(s.authors.join(', '))}</li>`).join('')}</ul><p>The unchanged Salah research case remains in the application at <code>/dashboard/recruitment</code>.</p></details>
    </section>`;
}
function metricOptions(current) {
  return study.metrics.map(m => opt(m.key, m.label + ' · ' + m.unit, current)).join('');
}
function analysisRows() {
  return study.profiles.filter(p => p.minutes >= analysis.minutes &&
    (analysis.league === 'All leagues' || p.clubs.some(c => c.league === analysis.league)) &&
    (p.name + ' ' + affiliation(p)).toLowerCase().includes(analysis.query.toLowerCase()));
}
function comparePick(p) {
  const picked = analysis.comparison.includes(p.id);
  return `<button type="button" data-compare="${p.id}" aria-pressed="${picked}" aria-label="${picked ? 'Remove from comparison' : 'Select for comparison'} ${esc(p.name)}" ${!picked && analysis.comparison.length === 3 ? 'disabled' : ''}>${picked ? '✓ Compare' : '+ Compare'}</button>`;
}
function controls(full = false) {
  return `<form id="analytics-filters" class="filters">
    <label>Dataset<select><option>Wyscout public</option></select></label>
    <label>Season<select><option>2017/18</option></select></label>
    <label>Competition<select name="league">${leagues().map(item => opt(item,item,analysis.league)).join('')}</select></label>
    <label>Position population<select><option>Wide forwards</option></select></label>
    ${full ? `<label>Player or club<input name="query" type="search" value="${esc(analysis.query)}"></label>
    <label>Minimum minutes<input name="minutes" type="number" min="1200" max="4000" step="100" value="${analysis.minutes}"></label>` : ''}
    <button type="submit">Apply filters</button></form>`;
}
function distribution(key) {
  const metric = datum(key);
  const values = study.profiles.map(p => p.values[key]).filter(value => value != null);
  if (!values.length) return '<p>Distribution unavailable.</p>';
  const max = Math.max(...values) || 1;
  const bins = Array(8).fill(0);
  values.forEach(value => bins[Math.min(7, Math.floor(value / max * 8))]++);
  const peak = Math.max(...bins);
  const ordered = [...values].sort((a,b) => a-b);
  const middle = (ordered[Math.floor((ordered.length-1)/2)] + ordered[Math.floor(ordered.length/2)]) / 2;
  return `<section class="panel distribution"><div class="section-head"><div><h2>${esc(metric.label)} distribution</h2>
    <p class="muted">Fixed reference · ${values.length} observed · ${refSize()-values.length} unavailable</p></div><span class="tag">Median ${fmt(middle)} ${esc(metric.unit)}</span></div>
    <div class="histogram" aria-hidden="true">${bins.map(count => `<span style="--bar:${count / peak * 100}%"><b>${count}</b></span>`).join('')}</div>
    <div class="axis-range"><span>0</span><span>${fmt(max,1)} ${esc(metric.unit)}</span></div>
    <details><summary>Distribution values</summary><ol>${bins.map((count,i) => `<li>${fmt(i*max/8)} to ${fmt((i+1)*max/8)} · ${count} players</li>`).join('')}</ol><p>The last bin includes its upper endpoint.</p></details></section>`;
}
function axisScale(values) {
  const peak = Math.max(...values);
  const step = (peak || 1) / 4;
  const power = 10 ** Math.floor(Math.log10(step));
  const multiple = [1, 2, 2.5, 5, 10].find(value => value * power >= step);
  const interval = multiple * power;
  const digits = Math.max(0, -Math.floor(Math.log10(interval)) + (multiple === 2.5 ? 1 : 0));
  return {
    max: interval * 4,
    ticks: Array.from({ length: 5 }, (_, index) => Number((interval * index).toFixed(digits)).toLocaleString('en', { maximumFractionDigits: digits })),
  };
}
function ticks(scale, axis) {
  return `<div class="numeric-axis ticks-${axis}" aria-label="${axis.toUpperCase()} axis tick values">${scale.ticks.map((value,index) =>
    `<span style="--at:${index*25}%">${value}</span>`).join('')}</div>`;
}
function scatter(x, y, { compact = false } = {}) {
  const points = study.profiles.filter(p => p.values[x] != null && p.values[y] != null);
  if (!points.length) return '<p>Scatter plot unavailable for this metric pair.</p>';
  const shown = new Set(analysisRows().map(p => p.id));
  const xScale = axisScale(points.map(p => p.values[x]));
  const yScale = axisScale(points.map(p => p.values[y]));
  const xLabel = datum(x).label + ' · ' + datum(x).unit;
  const yLabel = datum(y).label + ' · ' + datum(y).unit;
  const yValues = points.map(p => p.values[y]).sort((a,b) => a-b);
  const median = (yValues[Math.floor((yValues.length-1)/2)] + yValues[Math.floor(yValues.length/2)]) / 2;
  const focus = player(analysis.highlighted);
  return `<div class="scatter${compact ? ' compact' : ''}">
    <p class="axis-y table-label">${esc(yLabel)}</p>
    <div class="plot-frame"><div class="chart" aria-label="Interactive historical scatter plot. Use the observations list to select players with the keyboard.">
    <span class="reference-line" aria-hidden="true" style="bottom:${median/yScale.max*100}%"></span>
    ${points.map(p => `<button type="button" tabindex="-1" data-point="${p.id}" aria-label="${esc(p.name)}" class="dot${p.id === focus?.id ? ' target' : ''}${shown.has(p.id) ? '' : ' outside'}" style="left:${p.values[x]/xScale.max*100}%;bottom:${p.values[y]/yScale.max*100}%"></button>`).join('')}
    ${ticks(yScale,'y')}${ticks(xScale,'x')}</div></div><p class="axis-x table-label">${esc(xLabel)}</p>
    <p class="meta"><span>Dashed line · fixed-reference Y median (${fmt(median)} ${esc(datum(y).unit)})</span><span>${refSize()-points.length} omitted · missing one or both axes</span></p>
    <div id="point-inspector" class="point-inspector">${focus ? `<strong>${profileLink(focus)}</strong><span>${fmt(focus.values[x])} / ${fmt(focus.values[y])}</span>${comparePick(focus)}` : '<span>Select a point to inspect its profile.</span>'}</div>
    ${compact ? `<details><summary>Plot observations</summary>${observations(points,x,y)}</details>` : ''}</div>`;
}
function observations(points,x,y) {
  return `<div class="points" role="region" aria-label="Scatter plot observations" tabindex="0">${[...points].sort((a,b) => b.values[y]-a.values[y]).map(p =>
    `<div class="point-row">${profileLink(p)}<span>${fmt(p.values[x])} / ${fmt(p.values[y])}</span><button type="button" data-point="${p.id}" aria-label="Highlight ${esc(p.name)}">Focus</button></div>`).join('')}</div>`;
}
function overview() {
  const m = datum(analysis.metric);
  const rows = analysisRows();
  const ranked = rows.filter(p => p.values[m.key] != null).sort((a,b) => b.values[m.key]-a.values[m.key] || a.id-b.id).slice(0,6);
  return hero('Football intelligence', 'Performance overview', 'Discover players. Understand performance. Make evidence-backed recruitment decisions.',
    context([['Scope','Public historical release'],['Season','2017/18 · Big Five'],['Reference','152 wide forwards']])) +
    `<section class="overview-controls panel">${controls()}<div class="meta"><span>${rows.length} in view</span><span class="tag">151–152 observations per metric</span><a href="#methods">Coverage &amp; definitions</a></div></section>
    <div class="overview-grid"><section class="panel"><div class="section-head"><h2>Performance landscape</h2><a href="#lab">Open Data Lab →</a></div>${scatter(analysis.x, analysis.y, {compact:true})}</section>
    <section class="panel"><div class="section-head"><h2>Statistical leaders</h2><a href="#explorer">Explorer →</a></div>
    <label>Leader metric<select id="leader-metric">${metricOptions(m.key)}</select></label>
    <ol class="leaders">${ranked.map(p => `<li><div>${profileLink(p)}<small>${esc(affiliation(p))}</small></div><strong>${fmt(p.values[m.key])}</strong></li>`).join('')}</ol>
    ${ranked.length ? '' : '<p>No eligible players have this metric.</p>'}</section></div>
    ${distribution(m.key)}
    <div class="jump-links" aria-label="Continue analysis"><a href="#explorer">Player Explorer →</a><a href="#similarity">Similarity Discovery →</a><a href="#brief">Create recruitment brief →</a><a href="#shortlist">Saved shortlist (${state.shortlist.length}) →</a></div>
    ${analysis.recentlyViewed.length ? `<section class="panel"><h2>Recently viewed</h2><div class="actions">${analysis.recentlyViewed.map(player).filter(Boolean).map(p => profileLink(p)).join('')}</div></section>` : ''}`;
}
function explorer() {
  const m = datum(analysis.metric);
  const rows = analysisRows().sort((a,b) => compareValues(a.values[m.key], b.values[m.key], analysis.direction === 'descending') || a.id-b.id);
  return hero('Analytics', 'Player Explorer', 'Filter historical players and inspect raw measurements alongside fixed-reference percentiles.') +
    `<section class="panel">${controls(true)}<div class="section-head"><p class="meta">${rows.length} in view · 152 fixed reference</p><a href="#comparison">Compare selected (${analysis.comparison.length})</a></div>
    <div class="filters"><label>Explorer metric<select id="leader-metric">${metricOptions(m.key)}</select></label><label>Sort order<select id="metric-order">${opt('descending','Highest first',analysis.direction)}${opt('ascending','Lowest first',analysis.direction)}</select></label></div>
    <div class="table-scroll" role="region" aria-label="Player Explorer results" tabindex="0"><table class="candidates"><thead><tr><th scope="col">Player / historical club</th><th scope="col">Minutes</th><th scope="col" aria-sort="${analysis.direction}">${esc(m.label)} <small>${esc(m.unit)}</small></th><th scope="col">Percentile · n=${m.n}</th><th scope="col">Actions</th></tr></thead><tbody>
    ${rows.map(p => `<tr><td>${profileLink(p)}<small class="club-line">${esc(affiliation(p))}</small></td><td>${fmt(p.minutes,0)}</td><td>${fmt(p.values[m.key])}</td><td>${supported(m) ? fmt(p.percentiles[m.key],0) : 'Unavailable'}</td><td><div class="actions compact-actions">${comparePick(p)}${candidate(p,'compact')}</div></td></tr>`).join('')}</tbody></table></div>
    ${rows.length ? '' : '<p role="status">No players match the current filters.</p>'}${footnote()}</section>`;
}
const palette = theme === 'dark' ? ['#82aaff','#d8a7ff','#ffb48a'] : ['#2563EB','#7e22ce','#9a3412'];
function comparison() {
  const selected = analysis.comparison.map(player).filter(Boolean);
  const sorted = [...study.profiles].sort((a,b) => a.name.localeCompare(b.name));
  const usable = selected.filter(p => study.metrics.every(m => supported(m) && p.percentiles[m.key] != null));
  return hero('Analytics', 'Player comparison', 'Compare up to three public profiles against the same historical reference.') +
    `<section class="panel compare-controls"><label class="metric-selector">Add player<select id="comparison-player" ${selected.length === 3 ? 'disabled' : ''}><option value="">Choose a player</option>${sorted.filter(p => !analysis.comparison.includes(p.id)).map(p => opt(String(p.id),p.name,'')).join('')}</select></label>
    <div class="actions">${selected.map((p,i) => `<span class="series" style="--series:${palette[i]}">${profileLink(p)} ${comparePick(p)}</span>`).join('')}</div></section>` +
    (selected.length ? `<div class="layout compare-grid"><section class="panel"><h2>Percentile shape</h2><canvas id="radar" width="620" height="420" role="img" aria-label="Overlay of complete historical percentile profiles. The table gives exact values."></canvas>
    <p class="muted">Fixed cohort percentile scale 0–100. ${selected.length-usable.length} incomplete profiles omitted from the shape and retained in the table.</p></section>
    <section class="panel"><h2>Side by side</h2><p class="muted">Raw value · percentile. Spread is highest minus lowest observed percentile.</p><div class="table-scroll" role="region" aria-label="Player comparison measurements" tabindex="0"><table class="metrics"><thead><tr><th scope="col">Measure</th>${selected.map(p => `<th scope="col">${esc(p.name)}</th>`).join('')}<th scope="col">Spread</th></tr></thead><tbody>
    ${study.metrics.map(m => {
      const range = selected.map(p => p.percentiles[m.key]).filter(n => n != null);
      return `<tr><td>${esc(m.label)}<small class="club-line">${esc(m.unit)} · n=${m.n}</small></td>${selected.map(p=>`<td>${fmt(p.values[m.key])} · ${supported(m) ? fmt(p.percentiles[m.key],0) : 'Unavailable'}</td>`).join('')}<td class="metric-value">${supported(m) && range.length > 1 ? fmt(Math.max(...range)-Math.min(...range),0) + ' pts' : 'Unavailable'}</td></tr>`;
    }).join('')}</tbody></table></div></section></div>` :
    '<section class="panel"><p>Select players here or from Explorer to begin.</p><a href="#explorer">Open Player Explorer</a></section>');
}
function drawRadar() {
  const canvas = document.querySelector('#radar');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const styles = getComputedStyle(document.documentElement);
  const axes = study.metrics.map((m,i) => ({m, angle: i * Math.PI * 2 / study.metrics.length - Math.PI/2}));
  const pt = (angle,r) => [310+Math.cos(angle)*r,205+Math.sin(angle)*r];
  const outline = coords => {
    ctx.beginPath();
    coords.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath();
    ctx.stroke();
  };
  ctx.strokeStyle = styles.getPropertyValue('--line');
  for (const r of [30,60,90,120]) outline(axes.map(axis => pt(axis.angle,r)));
  ctx.fillStyle = styles.getPropertyValue('--muted');
  ctx.font = '14px system-ui';
  for (const {m, angle} of axes) {
    const [x,y] = pt(angle,145);
    ctx.textAlign = Math.cos(angle) < -0.1 ? 'right' : Math.cos(angle) > 0.1 ? 'left' : 'center';
    ctx.fillText(m.label, x, y);
  }
  analysis.comparison.map(player).filter(Boolean).forEach((p,i) => {
    if (!study.metrics.every(m => supported(m) && p.percentiles[m.key] != null)) return;
    ctx.strokeStyle = palette[i];
    ctx.lineWidth = 3;
    ctx.setLineDash(i === 0 ? [] : i === 1 ? [8,4] : [3,4]);
    outline(axes.map(({m,angle}) => pt(angle,p.percentiles[m.key]*1.2)));
  });
}
function similarity(id) {
  const ref = player(id ?? analysis.reference ?? study.targetId) ?? target();
  const available = ref.id === study.targetId;
  const scoped = analysisRows();
  const ranked = scoped.filter(p => p.scores?.category != null)
    .sort((a,b) => a.scores.category-b.scores.category || a.id-b.id);
  return hero('Analytics', 'Similarity Discovery', 'Inspect published statistical distances and the measurements driving them.') +
    `<section class="panel"><div class="section-head"><h2>Reference player</h2><a href="#methods">Method and coverage</a></div>
    <label class="metric-selector">Published reference<select id="similarity-reference">${study.profiles.map(p => opt(String(p.id),p.name,String(ref.id))).join('')}</select></label>
    <p class="notice">The public release includes published Salah rankings only. The category-weighted fit uses <strong>151 complete profiles</strong>. Distance describes measured style, separate from player quality.</p>
    <div class="filter-context" aria-label="Active candidate filters">
      <h3>Candidate filters</h3><span class="tag">${esc(analysis.league)}</span><span class="tag">≥${fmt(analysis.minutes,0)} minutes</span>
      <span class="tag">${analysis.query ? 'Search · ' + esc(analysis.query) : 'Any player or club'}</span>
      <a href="#explorer">Edit in Explorer</a><button type="button" data-reset-candidates>Reset candidate filters</button>
    </div>
    ${available ? `<p class="meta" role="status" tabindex="-1" id="similarity-result">${ranked.length} comparable candidates. Reference fit remains fixed at 151 complete profiles.</p>
    ${ranked.length ? `<div class="table-scroll" role="region" aria-label="Salah similarity results" tabindex="0"><table><thead><tr><th scope="col">Player</th><th scope="col">Category distance</th><th scope="col">Evidence</th></tr></thead><tbody>${ranked.map(p => `<tr><td>${profileLink(p)}</td><td>${fmt(p.scores.category)}</td><td><a href="#compare/${p.id}">Explain distance for ${esc(p.name)}</a></td></tr>`).join('')}</tbody></table></div>` :
      `<div class="empty-evidence"><h3>No comparable candidates in this view</h3><p>${scoped.length ? 'Matching profiles have no published Salah distance. The reference player and profiles with incomplete measurements have no distance.' : 'No public profiles match the selected competition, minutes and search filters.'} Reset the candidate filters or adjust them in Explorer.</p></div>`}` :
    '<p role="status">Similarity is unavailable for this reference in the public release. Choose Salah or open a raw player comparison.</p><a href="#comparison">Open player comparison</a>'}</section>`;
}
function lab() {
  const {x,y,preset} = analysis;
  const plotted = study.profiles.filter(p => p.values[x] != null && p.values[y] != null);
  return hero('Analytics', 'Data Lab', 'Test a scouting question with two historical measures.') +
    `<div class="layout lab-grid"><section class="panel stack"><div class="filters"><label>Scouting preset<select id="lab-preset">${Object.entries(presets).map(([id,[label]]) => opt(id,label,preset)).join('')}${opt('custom','Custom metrics',preset)}</select></label>
    <label>X metric<select id="axis-x">${metricOptions(x)}</select></label><label>Y metric<select id="axis-y">${metricOptions(y)}</select></label></div>
    ${scatter(x,y)}<p class="muted">Faded marks fall outside the current Explorer scope. The plotted reference and median stay fixed. <a href="#explorer">Edit Explorer scope</a></p></section>
    <aside class="panel"><h2>Observations</h2><p class="muted">X / Y in the selected units</p>${observations(plotted,x,y)}</aside></div>${distribution(y)}`;
}
function cases() {
  return hero('Resources', 'Research case studies', 'Published evidence and reproducible methods.') +
    '<section class="panel"><h2>Mohamed Salah similarity study</h2><p>2017/18 · Wyscout Big Five. The application keeps this historical research case at <code>/dashboard/recruitment</code>.</p><div class="actions"><a href="#similarity/120353">Explore its published distances</a><a href="#methods">Read the data policy</a></div></section>';
}
function drawMode() {
  const select = document.querySelector('#brief-form select[name="mode"]');
  if (select) document.querySelector('#mode-context').textContent = select.value === 'replacement'
    ? 'Reference player: Mohamed Salah. This public release includes a frozen Salah comparison only.'
    : 'No reference player. Discover by observed performance within the historical wide-forward cohort.';
}
function render(moveFocus = false) {
  if (!study) return;
  const [page, id, origin] = (location.hash.slice(1) || 'overview').split('/');
  currentArea = ['brief', 'discover', 'shortlist'].includes(page) || origin === 'recruitment' ? 'recruitment' :
    ['methods', 'cases'].includes(page) ? 'resources' : 'analytics';
  const p = player(id);
  if (page === 'brief' && p) {
    analysis.highlighted = p.id;
    save();
  }

  const route = { overview, explorer, comparison, similarity: () => similarity(id), brief, discover, lab, shortlist, methods, cases,
    player: () => p ? profile(p) : explorer(),
    compare: () => p ? compare(p) : similarity(),
  };
  if (page === 'player' && p) {
    analysis.recentlyViewed = [p.id, ...analysis.recentlyViewed.filter(value => value !== p.id)].slice(0, 5);
    save();
  }
  root.innerHTML = (Object.hasOwn(route, page) ? route[page] : overview)();
  const active = page === 'player' ? (currentArea === 'recruitment' ? 'discover' : 'explorer') :
    page === 'compare' ? (currentArea === 'recruitment' ? 'discover' : 'similarity') : page;
  const links = {
    analytics: [['overview','Overview'], ['explorer','Player Explorer'], ['comparison','Comparison'], ['similarity','Similarity'], ['lab','Data Lab']],
    recruitment: [['brief','Brief'], ['discover','Candidates'], ['shortlist','Shortlist']],
    resources: [['methods','Coverage & methodology'], ['cases','Research cases']],
  };
  document.querySelector('.subbar nav').innerHTML = links[currentArea].map(([key,label]) =>
    `<a href="#${key}" ${key === active ? 'aria-current="page"' : ''}>${label}</a>`).join('');
  document.querySelectorAll('[data-area]').forEach(link => {
    if (link.dataset.area === currentArea) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  drawRadar();
  const count = document.querySelector('#shortlist-count');
  count.textContent = state.shortlist.length;
  count.hidden = !state.shortlist.length;
  document.querySelector('.theme').innerHTML = ['dark', 'light'].map(mode =>
    `<a href="?theme=${mode}${location.hash}" ${mode === theme ? 'aria-current="true"' : ''}>${mode === 'dark' ? 'Dark' : 'Light'}</a>`).join('');
  drawMode();
  if (moveFocus) {
    const heading = root.querySelector('h1');
    heading.setAttribute('tabindex','-1');
    heading.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
root.addEventListener('submit', event => {
  const form = event.target;
  if (form.id === 'analytics-filters') {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    Object.assign(analysis, values, { minutes: Number(values.minutes ?? analysis.minutes) });
    save();
    render();
    root.querySelector('#analytics-filters button').focus({preventScroll:true});
    return;
  }
  if (!['brief-form','filters'].includes(form.id)) return;
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form));
  state = { ...state, ...values, minutes: Number(values.minutes) };
  if (form.id === 'brief-form') {
    state.briefSaved = true;
    state.query = '';
    state.sort = replacing() ? 'similarity' : 'key_passes90';
    save();
    location.hash = 'discover';
  } else {
    save();
    render();
    root.querySelector('table').closest('[tabindex]').focus({preventScroll:true});
  }
});
root.addEventListener('change', event => {
  const select = event.target;
  if (['lab-preset','axis-x','axis-y','leader-metric','metric-order','comparison-player','similarity-reference'].includes(select.id)) {
    if (select.id === 'lab-preset' && select.value !== 'custom') {
      const [, x, y] = presets[select.value];
      Object.assign(analysis, { preset: select.value, x, y });
    } else if (select.id.startsWith('axis-')) {
      analysis[select.id.slice(-1)] = select.value;
      analysis.preset = 'custom';
    } else if (select.id === 'leader-metric') analysis.metric = select.value;
    else if (select.id === 'metric-order') analysis.direction = select.value;
    else if (select.id === 'lab-preset') analysis.preset = 'custom';
    else if (select.id === 'comparison-player' && select.value && analysis.comparison.length < 3) analysis.comparison.push(Number(select.value));
    else if (select.id === 'similarity-reference') {
      analysis.reference = Number(select.value);
      if (location.hash.startsWith('#similarity/')) location.hash = 'similarity';
    }
    save();
    render();
    document.getElementById(select.id)?.focus({preventScroll:true});
  }
  if (event.target.name === 'mode') drawMode();
});
root.addEventListener('input', event => {
  if (!event.target.dataset.note) return;
  state.notes[event.target.dataset.note] = event.target.value;
  save();
});
root.addEventListener('click', event => {
  if (event.target.closest('[data-reset-candidates]')) {
    const { league, minutes, query } = analyticsDefaults;
    Object.assign(analysis, { league, minutes, query });
    save();
    render();
    (root.querySelector('#similarity-result') ?? root.querySelector('[data-reset-candidates]')).focus({preventScroll:true});
    return;
  }
  const control = event.target.closest('[data-compare], [data-point]');
  if (control?.dataset.compare) {
    const id = Number(control.dataset.compare);
    if (analysis.comparison.includes(id)) analysis.comparison = analysis.comparison.filter(value => value !== id);
    else if (analysis.comparison.length < 3) analysis.comparison.push(id);
    save();
    render();
    root.querySelector('[data-compare="' + id + '"]')?.focus({preventScroll:true});
    return;
  }
  if (control?.dataset.point) {
    analysis.highlighted = Number(control.dataset.point);
    save();
    render();
    root.querySelector('#point-inspector a')?.focus({preventScroll:true});
    return;
  }
  const button = event.target.closest('[data-save]');
  if (!button) return;
  const id = Number(button.dataset.save);
  state.shortlist = state.shortlist.includes(id) ? state.shortlist.filter(item => item !== id) : [...state.shortlist,id];
  save();
  const scroll = root.querySelector('.table-scroll')?.scrollLeft;
  render();
  if (scroll) root.querySelector('.table-scroll').scrollLeft = scroll;
  (root.querySelector('[data-save="' + id + '"]') ?? root.querySelector('h1')).focus({preventScroll:true});
});
window.addEventListener('hashchange', () => {
  if (location.hash !== '#workspace') render(true);
});
try {
  const response = await fetch('../wyscout2017/release/wyscout-salah-2017-18.v1.json');
  if (!response.ok) throw new Error('Historical source unavailable');
  study = await response.json();
  render();
} catch {
  root.innerHTML = '<h1>Historical release unavailable</h1><p>Serve the repository through a local HTTP server to open the prototype.</p>';
}
