import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { cpus, release } from 'node:os';
import { chromium, devices, expect } from '@playwright/test';

const origin = process.env.BASE_URL ?? 'http://127.0.0.1:3193';
if (new URL(origin).hostname !== '127.0.0.1') throw new Error('Use a loopback production build');
const output = '.tmp/analytics-performance';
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
    await expect(page).toHaveURL(/metricSort=/);
    const rows = playerRows(page);
    await expect(rows.first()).not.toHaveText(previous);
    await expect(rows).toHaveCount(152);
  }, page => playerRows(page).first().innerText()],
];

function playerRows(page) {
  return page.getByRole('region', {name:'Player statistics'}).locator('tbody tr');
}

const profiles = {
  desktop: {context:{viewport:{width:1440,height:900}}},
  mobile: {
    context:{...devices['Pixel 7'], viewport:{width:390,height:844}},
    network:{offline:false, latency:150, downloadThroughput:200000, uploadThroughput:93750},
    cpu:4,
  },
};

function observe() {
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
  try {
    await context.addInitScript(observe);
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
      await cdp.send('Network.emulateNetworkConditions', config.network);
      await cdp.send('Emulation.setCPUThrottlingRate', {rate:config.cpu});
    }
    await page.goto(origin + path, {waitUntil:'commit'});
    let elapsed;
    if (mode === 'cold') {
      const ready = page.getByRole('heading', {name:check, exact:true})
        .or(page.locator('[aria-label="' + check + '"]'));
      await expect(ready.first()).toBeVisible();
      await paint(page);
      elapsed = await page.evaluate(() => performance.now());
      await page.waitForLoadState('load');
      await paint(page);
    } else {
      await page.waitForLoadState('networkidle', {timeout:30000});
      const fixture = await prepare?.(page);
      const start = await page.evaluate(() => performance.timeOrigin + performance.now());
      await check(page, fixture);
      await paint(page);
      elapsed = await page.evaluate(() => performance.timeOrigin + performance.now()) - start;
    }
    const observed = await measurements(page);
    if (mode === 'cold' && observed.lcp === null) problems.push('No LCP observation');
    return {elapsed, ...observed, problems};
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
  return {median:at(.5), p95:at(.95), iqr:at(.75)-at(.25)};
}

await mkdir(output, {recursive:true});
const browser = await chromium.launch();
const reportPath = output + '/report.json';
const baseline = {commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  node:process.version, browser:browser.version(), os:release(), cpu:cpus()[0]?.model, profiles, samples};
const resume = process.env.QS_PERF_RESUME === '1';
try {
  const previous = resume ? JSON.parse(await readFile(reportPath,'utf8')) : null;
  if (previous && Object.entries(baseline).some(([key,value]) =>
    JSON.stringify(previous[key]) !== JSON.stringify(value))) {
    throw new Error('Resume requires the same commit, runtime and benchmark settings');
  }
  const results = previous?.results ?? [];
  const report = {...baseline, results};
  for (const profile of Object.keys(profiles)) {
    for (const [mode,scenarios] of [['cold',cold],['warm',warm]]) {
      for (const scenario of scenarios) {
        const name = scenario[0];
        const index = results.findIndex(result =>
          result.profile === profile && result.mode === mode && result.name === name);
        const prior = results[index];
        if (prior?.rows.length === samples && prior.summary.failures === 0) continue;
        const rows = [];
        for (let iteration=0; iteration<samples+(mode === 'warm' ? 3 : 0); iteration++) {
          const row = await run(browser, profile, scenario, mode, iteration === (mode === 'cold' ? 0 : 3));
          if (row.failure || mode === 'cold' || iteration >= 3) rows.push(row);
        }
        const summary = {
          elapsed:stats(rows.map(row => row.elapsed)),
          lcp:stats(rows.map(row => row.lcp)),
          jsTransfer:stats(rows.map(row => row.js?.transfer)),
          jsDecoded:stats(rows.map(row => row.js?.decoded)),
          failures:rows.filter(row => row.failure || row.problems.length).length,
        };
        const result = {profile,mode,name,summary,rows};
        if (index === -1) results.push(result);
        else results[index] = result;
        console.log(JSON.stringify({profile,mode,name,...summary}));
        await writeFile(reportPath, JSON.stringify(report,null,2)+'\n');
      }
    }
  }
  if (results.some(result => result.summary.failures)) process.exitCode = 1;
} finally {
  await browser.close();
}
