import { execFileSync } from 'node:child_process';
import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { cpus, release } from 'node:os';
import { chromium, devices, expect } from '@playwright/test';

const origin = process.env.BASE_URL ?? 'http://127.0.0.1:3193';
if (new URL(origin).hostname !== '127.0.0.1') throw new Error('Use a loopback production build');
const output = '.tmp/analytics-browser-timing';
const scenarioFilter = process.env.QS_PERF_SCENARIO;
const networkMode = process.env.QS_PERF_NETWORK ?? 'request-rule';
if (!['request-rule', 'legacy'].includes(networkMode)) throw new Error('Unknown network mode');
const samples = Number(process.env.QS_PERF_SAMPLES ?? 30);
if (!Number.isInteger(samples) || samples < 1) throw new Error('Expected a positive sample count');
const root = '/dashboard/recruitment';
const similarity = root + '/similarity';
const lab = root + '/lab';
const explorer = root + '/explorer';
const cold = [
  ['overview', '/', 'Performance overview'],
  ['explorer', explorer, 'Player statistics'],
  ['profile', root + '/profile?player=118&section=performance', 'Profile sections'],
  ['comparison', root + '/comparison?players=120353,3322,118,8278,19392', 'Comparison measurements'],
  ['lab', lab, 'Historical scatter plot'],
  ['similarity', similarity + '?similarityReference=120353', 'Ranked candidates'],
];

const warm = [
  ['navigation', '/', async page => {
    await page.getByRole('navigation', {name:'Analytics navigation'}).getByRole('link', {name:'Player Explorer'}).click();
    await expect(page.getByLabel('Analytical preset')).toBeVisible();
  }],
  ['reference', similarity + '?similarityReference=120353', async (page, previous) => {
    const first = page.getByRole('table', {name:'Ranked candidates'}).locator('tbody tr').first();
    await page.getByRole('combobox', {name:'Reference player', exact:true}).selectOption('118');
    await expect(first).not.toHaveText(previous);
    await expect(page).toHaveURL(/similarityReference=118/);
    await expect(page.getByRole('table', {name:'Ranked candidates'}).locator('tbody tr')).toHaveCount(150);
  }, page => page.getByRole('table', {name:'Ranked candidates'}).locator('tbody tr').first().innerText()],
  ['filter', similarity + '?similarityReference=120353', async page => {
    await page.getByRole('button', {name:'Apply search'}).click();
    await expect(page.getByRole('status')).toContainText(/\b0 matching ranked\b/);
    await expect(page.getByRole('table', {name:'Ranked candidates'})).toHaveCount(0);
  }, async page => {
    await page.getByText('Candidate filters', {exact:true}).click();
    await page.getByRole('searchbox', {name:'Search candidates'}).fill('not-a-player');
  }],
  ['scatter', lab, async page => {
    await page.getByRole('group', {name:'Historical scatter plot'}).locator('button[tabindex="0"]').press('Enter');
    await expect(page.getByRole('complementary', {name:'Player inspection'})).toBeFocused();
  }],
  ['table', lab, async page => {
    await page.getByText('Player data table').click();
    const table = page.getByRole('region', {name:'Scrollable player data'});
    await expect(table).toBeVisible();
    await expect(table.locator('tbody tr')).toHaveCount(152);
  }],
  ['sort', explorer, async (page, previous) => {
    const sort = page.getByLabel('Sort by');
    await sort.selectOption({index:1});
    // Keep table queries and assertion polling outside the input-to-paint interval.
    await page.waitForFunction(() => Number.isFinite(window.qsTiming?.elapsed));
    await expect(page).toHaveURL(/metricSort=/);
    const rows = playerRows(page);
    await expect(rows.first()).not.toHaveText(previous);
    await expect(rows).toHaveCount(152);
  }, page => playerRows(page).first().innerText()],
];

function playerRows(page) {
  return page.getByRole('region', {name:'Player statistics'}).locator('tbody tr');
}

const warmTriggers = {
  navigation: ['click', 'nav[aria-label="Analytics navigation"] a[href^="/dashboard/recruitment/explorer"]'],
  reference: ['change', '.similarity-picker select'],
  filter: ['click', '.similarity-filters button[type="submit"]'],
  scatter: ['keydown', '.lab-point'],
  table: ['click', '#lab-table-toggle'],
  sort: ['change', '.pa-tools select'],
};

const profiles = {
  desktop: {context:{viewport:{width:1440,height:900}}},
  mobile: {
    context:{...devices['Pixel 7'], viewport:{width:390,height:844}},
    network:{offline:false, latency:150, downloadThroughput:200000, uploadThroughput:93750},
    cpu:4,
  },
};

function observe({ mode, name, label, trigger }) {
  const mark = window.qsTiming = { elapsed: null };
  const byLabel = text => document.querySelector('[aria-label="' + text + '"]');
  const rows = text => byLabel(text)?.querySelectorAll('tbody tr') ?? [];
  const first = text => rows(text)[0]?.textContent;
  const visible = node => Boolean(node?.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');

  function watch(start, complete) {
    const observer = new MutationObserver(check);
    observer.observe(document, { childList:true, subtree:true, attributes:true, characterData:true });
    document.addEventListener('focusin', check);
    window.addEventListener('popstate', check);
    check();

    function check() {
      if (!complete()) return;
      observer.disconnect();
      document.removeEventListener('focusin', check);
      window.removeEventListener('popstate', check);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        mark.elapsed = performance.now() - start;
      }));
    }
  }

  if (mode === 'cold') {
    watch(0, () => visible(byLabel(label)) ||
      [...document.querySelectorAll('main h1, main h2')].some(node => node.textContent === label && visible(node)));
  } else {
    const [eventName, selector] = trigger;
    document.addEventListener(eventName, event => {
      if (!mark.armed || mark.started || !event.target.closest?.(selector) ||
          (name === 'scatter' && event.key !== 'Enter')) return;
      mark.started = true;
      const candidate = first('Ranked candidates');
      const player = first('Player statistics');
      const complete = {
        navigation: () => location.pathname.endsWith('/explorer') && visible(byLabel('Player statistics')),
        reference: () => new URLSearchParams(location.search).get('similarityReference') === '118' &&
          rows('Ranked candidates').length === 150 && first('Ranked candidates') !== candidate,
        filter: () => /\b0 matching ranked\b/.test(
          byLabel('Candidate constraints')?.querySelector('[role="status"]')?.textContent ?? '') &&
          !byLabel('Ranked candidates'),
        scatter: () => document.activeElement === byLabel('Player inspection'),
        table: () => rows('Scrollable player data').length === 152 && visible(byLabel('Scrollable player data')),
        sort: () => new URLSearchParams(location.search).has('metricSort') &&
          rows('Player statistics').length === 152 && first('Player statistics') !== player,
      };
      watch(event.timeStamp, complete[name]);
    }, true);
  }

  window.qsPerf = {};
  for (const type of ['largest-contentful-paint','longtask','event']) {
    if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
    new PerformanceObserver(list => {
      const entries = list.getEntries().map(({name,startTime,duration}) => ({name,startTime,duration}));
      (window.qsPerf[type] ??= []).push(...entries);
    }).observe({type, buffered:true, ...(type === 'event' ? {durationThreshold:16} : {})});
  }
}

async function paint(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function measurements(page) {
  return page.evaluate(() => {
    const scripts = new Map();
    for (const entry of performance.getEntriesByType('resource')) {
      if (entry.initiatorType !== 'script' && !/\.js(?:\?|$)/.test(entry.name)) continue;
      const prior = scripts.get(entry.name);
      if (!prior || entry.transferSize > prior.transfer) {
        scripts.set(entry.name, {transfer:entry.transferSize, decoded:entry.decodedBodySize});
      }
    }
    const js = [...scripts.values()].reduce((total, entry) => ({
      transfer:total.transfer + entry.transfer, decoded:total.decoded + entry.decoded,
    }), {transfer:0, decoded:0});
    return {lcp:window.qsPerf['largest-contentful-paint']?.at(-1)?.startTime ?? null,
      longTasks:window.qsPerf.longtask ?? [], events:window.qsPerf.event ?? [], js};
  });
}

async function run(browser, profile, scenario, mode, takeTrace) {
  const [name,path,check,prepare] = scenario;
  const config = profiles[profile];
  const context = await browser.newContext(config.context);
  const problems = [];
  let throttledRequests = 0;
  try {
    await context.addInitScript(observe, {mode, name, label:mode === 'cold' ? check : null, trigger:warmTriggers[name]});
    if (takeTrace) await context.tracing.start({snapshots:true, screenshots:true});
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', error => problems.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' || /hydrat|server.rendered|did not match/i.test(message.text())) problems.push(message.text());
    });
    page.on('response', response => {
      if (response.url().startsWith(origin + '/') && response.status() >= 400) {
        problems.push(response.status() + ' ' + response.url());
      }
    });
    page.on('requestfailed', request => {
      if (request.url().startsWith(origin + '/') && request.failure()?.errorText !== 'net::ERR_ABORTED') {
        problems.push(request.url() + ' ' + request.failure()?.errorText);
      }
    });
    if (config.cpu) {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      if (networkMode === 'legacy') {
        await cdp.send('Network.emulateNetworkConditions', config.network);
      } else {
        const { offline, ...conditions } = config.network;
        const { ruleIds } = await cdp.send('Network.emulateNetworkConditionsByRule', {
          offline, matchedNetworkConditions:[{urlPattern:'', ...conditions}],
        });
        cdp.on('Network.requestWillBeSentExtraInfo', event => {
          if (event.appliedNetworkConditionsId === ruleIds[0]) throttledRequests++;
        });
      }
      await cdp.send('Emulation.setCPUThrottlingRate', {rate:config.cpu});
    }
    const navigationStart = performance.now();
    await page.goto(origin + path, {waitUntil:'commit'});
    let wallElapsed;
    if (mode === 'cold') {
      const ready = page.getByRole('heading', {name:check, exact:true})
        .or(page.locator('[aria-label="' + check + '"]'));
      await expect(ready.first()).toBeVisible();
      await page.waitForFunction(() => Number.isFinite(window.qsTiming?.elapsed));
      wallElapsed = performance.now() - navigationStart;
      await page.waitForLoadState('load');
      await paint(page);
      // The first LCP entry may be delivered after the route-ready paint.
      await page.waitForFunction(() => window.qsPerf['largest-contentful-paint']?.length > 0);
    } else {
      await page.waitForLoadState('networkidle', {timeout:30000});
      const fixture = await prepare?.(page);
      await page.evaluate(() => { window.qsTiming.armed = true; });
      const start = performance.now();
      await check(page, fixture);
      await page.waitForFunction(() => Number.isFinite(window.qsTiming?.elapsed));
      wallElapsed = performance.now() - start;
    }
    const observed = await measurements(page);
    if (mode === 'cold' && observed.lcp === null) problems.push('No LCP observation');
    if (config.cpu && networkMode === 'request-rule' && !throttledRequests) {
      problems.push('No request confirmed the expected CDP throttle rule');
    }
    const elapsed = await page.evaluate(() => window.qsTiming.elapsed);
    return {elapsed, wallElapsed, ...observed, throttledRequests, problems};
  } catch (error) {
    return {failure:String(error), problems};
  } finally {
    if (takeTrace) await context.tracing.stop({path:output + '/'+profile+'-'+mode+'-'+name+'.zip'});
    await context.close();
  }
}

function stats(values) {
  const sorted = values.filter(Number.isFinite).sort((a,b) => a-b);
  if (!sorted.length) return null;
  const at = p => sorted[Math.ceil(p * sorted.length)-1];
  const mid = Math.floor(sorted.length / 2);
  return {median:sorted.length % 2 ? sorted[mid] : (sorted[mid-1] + sorted[mid]) / 2,
    p95:at(.95), min:sorted[0], max:sorted.at(-1), count:sorted.length};
}

await mkdir(output, {recursive:true});
const browser = await chromium.launch();
const reportPath = output + '/' + [scenarioFilter, networkMode, 'report.json'].filter(Boolean).join('-');
const trialLog = reportPath + '.' + Date.now() + '.ndjson';
const harness = 'browser-input-to-paint-v2';
const baseline = {commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  node:process.version, browser:browser.version(), os:release(), cpu:cpus()[0]?.model, profiles, samples, networkMode, harness};
const resume = process.env.QS_PERF_RESUME === '1';
try {
  const previous = resume ? JSON.parse(await readFile(reportPath,'utf8')) : null;
  if (previous && Object.entries(baseline).some(([key,value]) =>
    JSON.stringify(previous[key]) !== JSON.stringify(value))) {
    throw new Error('Resume requires the same commit, runtime and benchmark settings');
  }
  const results = previous?.results ?? [];
  const report = {...baseline, results, priorAttempts:previous?.priorAttempts ?? []};
  for (const profile of Object.keys(profiles)) {
    for (const [mode,scenarios] of [['cold',cold],['warm',warm]]) {
      for (const scenario of scenarios) {
        const name = scenario[0];
        if (scenarioFilter && ![name, profile+'-'+name].includes(scenarioFilter)) continue;
        const index = results.findIndex(result =>
          result.profile === profile && result.mode === mode && result.name === name);
        const prior = results[index];
        if (prior?.summary.attempts === samples && prior.summary.failures === 0 && prior.summary.warmupFailures === 0) continue;
        const rows = [];
        for (let iteration=0; iteration<samples+(mode === 'warm' ? 3 : 0); iteration++) {
          const row = await run(browser, profile, scenario, mode, iteration === (mode === 'cold' ? 0 : 3));
          rows.push({...row, warmup:mode === 'warm' && iteration < 3});
          // Incrementally preserve a scenario if the host or browser is interrupted.
          await appendFile(trialLog, JSON.stringify({profile,mode,name,iteration,row:rows.at(-1)})+'\n');
        }
        const invalid = row => row.failure || row.problems.length;
        const measured = rows.filter(row => !row.warmup);
        const valid = measured.filter(row => !invalid(row));
        const summary = {
          elapsed:stats(valid.map(row => row.elapsed)),
          wallElapsed:stats(valid.map(row => row.wallElapsed)),
          lcp:stats(valid.map(row => row.lcp)),
          jsTransfer:stats(valid.map(row => row.js?.transfer)),
          jsDecoded:stats(valid.map(row => row.js?.decoded)),
          attempts:measured.length,
          failures:measured.filter(invalid).length,
          warmupFailures:rows.filter(row => row.warmup && invalid(row)).length,
        };
        const result = {profile,mode,name,summary,rows};
        if (index === -1) results.push(result);
        else {
          (report.priorAttempts ??= []).push(prior);
          results[index] = result;
        }
        console.log(JSON.stringify({profile,mode,name,...summary}));
        await writeFile(reportPath + '.tmp', JSON.stringify(report,null,2)+'\n');
        await rename(reportPath + '.tmp', reportPath);
      }
    }
  }
  if (!results.length) throw new Error('No scenario matched QS_PERF_SCENARIO');
  if (results.some(result => result.summary.failures || result.summary.warmupFailures)) process.exitCode = 1;
} finally {
  await browser.close();
}
