
const root = document.querySelector('main');
const theme = new URLSearchParams(location.search).get('theme') === 'light' ? 'light' : 'dark';
document.documentElement.dataset.theme = theme;
let study;
let selectedPreset = 'scoring';
const defaults = {
  title: 'Wide forward · video shortlist', mode: 'replacement', minutes: 1500, league: 'All leagues',
  sort: 'similarity', query: '', shortlist: [], notes: {},
};
let state;
try {
  state = { ...defaults, ...JSON.parse(sessionStorage.getItem('quickscout-ux-8-2b') ?? '{}') };
} catch {
  state = { ...defaults };
}
const save = () => sessionStorage.setItem('quickscout-ux-8-2b', JSON.stringify(state));
const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const fmt = (number, digits = 2) => number == null ? 'Unavailable' : number.toLocaleString('en', {maximumFractionDigits: digits, minimumFractionDigits: digits});
const opt = (value, label, current) => `<option value="${esc(value)}" ${value === current ? 'selected' : ''}>${esc(label)}</option>`;
const profileLink = (p, label = p.name) => `<a href="#player/${p.id}">${esc(label)}</a>`;
const affiliation = p => p.clubs.map(c => c.name + ' · ' + c.league).join(' / ');
const datum = key => study.metrics.find(metric => metric.key === key);
const supported = metric => metric.n >= 75 && metric.n / study.referenceSize >= 0.95;
const player = id => study.profiles.find(p => p.id === Number(id));
const target = () => player(study.targetId);
const replacing = () => state.mode === 'replacement';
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
  return hero('Player profile', esc(p.name), esc(affiliation(p)),
    context([['Regulation minutes',fmt(p.minutes,0)],['Reference','Wide forwards · ' + refSize()],['Published distance',replacing() ? fmt(p.scores?.category) : 'Role-first brief']])) +
    `<div class="layout"><section class="panel"><h2>Role-cohort percentiles</h2><p class="muted">Historical observations relative to the fixed wide-forward reference.</p>
    <div class="table-scroll" role="region" aria-label="Historical metric measurements" tabindex="0"><table class="metrics"><thead><tr><th scope="col">Measure</th><th scope="col">Observed</th><th scope="col">Percentile</th><th scope="col">Reference n</th></tr></thead><tbody>
    ${study.metrics.map(m => {
      const n = supported(m) ? p.percentiles[m.key] : null;
      return `<tr><td>${esc(m.label)}</td><td class="metric-value">${fmt(p.values[m.key])} <small>${p.values[m.key] == null ? "" : esc(m.unit)}</small></td><td>${n == null ? 'Unavailable' : `<span class="metric-value">${fmt(n,0)}</span><span class="meter" aria-hidden="true"><span style="width:${n}%"></span></span>`}</td><td>${m.n} / ${refSize()}</td></tr>`;
    }).join('')}</tbody></table></div>${footnote()}</section>
    <aside class="panel stack"><h2>Video review</h2><p>${esc(p.videoQuestion ?? 'Review receiving position and next action against a settled defensive block.')}</p><div class="actions">${candidate(p)}
    ${replacing() && p.id !== study.targetId ? `<a class="button" href="#compare/${p.id}">Compare with Salah</a>` : ''}</div><a href="#discover">Back to candidates</a></aside></div>`;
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
function lab() {
  const [, x, y, hint] = presets[selectedPreset];
  const points = study.profiles.filter(p => p.values[x] != null && p.values[y] != null);
  const maxX = Math.max(...points.map(p => p.values[x]));
  const maxY = Math.max(...points.map(p => p.values[y]));
  const xLabel = datum(x).label, yLabel = datum(y).label;
  return hero('Guided Data Lab', 'Test a scouting question', hint,
    context([['Plotted observations',points.length + ' / ' + refSize()],['Dataset','Big Five · 2017/18']])) +
    `<div class="layout"><section class="panel stack"><label>Scouting preset<select id="lab-preset">${Object.entries(presets).map(([id,[label]]) => opt(id,label,selectedPreset)).join('')}</select></label>
    <div><p class="axis-y table-label">${esc(yLabel)} / 90 <span class="axis-scale">0–${fmt(maxY,1)}</span></p><div class="chart" role="img" aria-label="Scatter plot, ${esc(xLabel)} and ${esc(yLabel)}. All points have a text alternative in the observations list.">
    ${points.map(p => `<span aria-hidden="true" class="dot${replacing() && p.id === study.targetId ? ' target' : ''}" style="left:${5 + p.values[x]/maxX*90}%;bottom:${5 + p.values[y]/maxY*90}%"></span>`).join('')}</div><p class="axis-x table-label">${esc(xLabel)} / 90 <span class="axis-scale">0–${fmt(maxX,1)}</span></p></div>
    <p class="notice">${refSize()-points.length} omitted for missing axes.${replacing() ? ' Square marker indicates Salah.' : ''} Candidate filters leave the plotted historical reference fixed.</p></section>
    <aside class="panel"><h2>Observations</h2><p class="muted">${esc(xLabel)} / ${esc(yLabel)} · per 90</p><div class="points" role="region" aria-label="Scatter plot observations" tabindex="0">${points.slice().sort((a,b) => b.values[y] - a.values[y]).map(p => `<a href="#player/${p.id}"><span>${esc(p.name)}</span><span>${fmt(p.values[x])} / ${fmt(p.values[y])}</span></a>`).join('')}</div></aside></div>`;
}
function shortlist() {
  const selected = state.shortlist.map(player).filter(Boolean);
  return hero('Shortlist & evidence report', 'Prepare for video review', esc(state.title),
    context([['Shortlisted players',selected.length],['Brief mode',replacing() ? 'Replacement · M. Salah' : 'Role-first'],['Valuation','Unavailable']])) +
    (selected.length ? `<div class="report">${selected.map(p => `<article class="panel stack">
    <div class="actions" style="justify-content:space-between"><h2>${profileLink(p)}</h2>${candidate(p)}</div>
    <p class="meta">${esc(affiliation(p))} · ${fmt(p.minutes,0)} minutes</p>
    <div class="meta"><span class="tag">NPG / 90 · ${fmt(p.values.npg90)}</span><span class="tag">Key passes / 90 · ${fmt(p.values.key_passes90)}</span>
    ${replacing() ? `<span class="tag">Salah distance · ${fmt(p.scores?.category)}</span>` : ''}</div>
    <p><strong>Video question</strong> · ${esc(p.videoQuestion ?? 'How does the player receive and create space against a settled block?')}</p>
    <label>Video notes<textarea data-note="${p.id}" placeholder="Record a question or evidence limitation">${esc(state.notes[p.id] ?? '')}</textarea></label></article>`).join('')}${footnote()}<a href="#discover">Return to candidates</a></div>` :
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
function drawMode() {
  const select = document.querySelector('#brief-form select[name="mode"]');
  if (select) document.querySelector('#mode-context').textContent = select.value === 'replacement'
    ? 'Reference player: Mohamed Salah. This public release includes a frozen Salah comparison only.'
    : 'No reference player. Discover by observed performance within the historical wide-forward cohort.';
}
function render(moveFocus = false) {
  if (!study) return;
  const [page, id] = (location.hash.slice(1) || 'brief').split('/');
  const p = player(id);
  const route = { brief, discover, lab, shortlist, methods,
    player: () => p ? profile(p) : discover(),
    compare: () => p && replacing() ? compare(p) : discover(),
  };
  root.innerHTML = (Object.hasOwn(route, page) ? route[page] : brief)();
  const active = ['player', 'compare'].includes(page) ? 'discover' : page;
  document.querySelectorAll('.rail nav a,.coverage-link').forEach(link => {
    if (link.hash === '#' + active) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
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
  if (!['brief-form','filters'].includes(form.id)) return;
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form));
  state = { ...state, ...values, minutes: Number(values.minutes) };
  if (form.id === 'brief-form') {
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
  if (event.target.id === 'lab-preset') {
    selectedPreset = event.target.value;
    render();
    document.querySelector('#lab-preset').focus();
  }
  if (event.target.name === 'mode') drawMode();
});
root.addEventListener('input', event => {
  if (!event.target.dataset.note) return;
  state.notes[event.target.dataset.note] = event.target.value;
  save();
});
root.addEventListener('click', event => {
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
