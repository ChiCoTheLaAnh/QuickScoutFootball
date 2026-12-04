const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const release = require('../wyscout2017/release/wyscout-salah-2017-18.v1.json');

const base = process.env.QUICKSCOUT_UX_URL || 'http://127.0.0.1:8766/research/recruitment-ux/';
const evidence = 'docs/product/evidence/v5-recruitment-ux/final-review';
const devices = { desktop: { width: 1440, height: 1000 }, mobile: { width: 390, height: 844 } };

async function inspect(browser, device, viewport, task, dark = false) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: device === 'mobile', hasTouch: device === 'mobile' });
  try {
    const page = await context.newPage();
    const failures = [];
    const requests = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && !response.url().endsWith('/favicon.ico')) failures.push(response.url());
    });
    page.on('request', request => {
      if (request.resourceType() === 'fetch') requests.push(new URL(request.url()).pathname);
    });
    const route = async heading => {
      await page.getByRole('heading', { name: heading, level: 1, exact: true }).waitFor();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), heading + ' has page overflow');
    };
    const capture = async screen => {
      await page.evaluate(() => window.scrollTo(0, 0));
      if (dark || !['overview','lab','similarity','similarity-empty'].includes(screen)) return;
      const path = evidence + '/' + device + '-' + screen + '.png';
      if (device === 'mobile' && ['overview','lab'].includes(screen)) {
        await page.locator('.scatter').screenshot({ path });
      } else await page.screenshot({ path });
    };
    const checkPlot = async () => {
      for (const axis of ['x','y']) {
        const ticks = page.locator('.ticks-' + axis + ' span');
        const values = (await ticks.allTextContents()).map(tick => Number(tick.replaceAll(',', '')));
        assert.equal(values.length, 5);
        assert.equal(values[0], 0);
        assert(values.every((value,index) => Number.isFinite(value) && (!index || value > values[index-1])));
        const boxes = await Promise.all((await ticks.all()).map(tick => tick.boundingBox()));
        assert(boxes.every(Boolean));
        assert(boxes.every((box,index) => !index || (axis === 'x'
          ? boxes[index-1].x + boxes[index-1].width <= box.x
          : box.y + box.height <= boxes[index-1].y)), 'Numeric ticks overlap');
      }
      assert.match(await page.locator('.axis-x').textContent(), / · (per 90|%)/);
      assert.match(await page.locator('.axis-y').textContent(), / · (per 90|%)/);
      await page.getByText(/fixed-reference Y median/).waitFor();
      await page.getByText(/missing one or both axes/).waitFor();
    };
    const browse = name => page.getByRole('navigation', { name: 'Section navigation' }).getByRole('link', { name, exact: true });
    const save = name => page.getByRole('button', { name: 'Shortlist ' + name, exact: true });
    const open = name => page.getByRole('link', { name, exact: true }).first();
    await page.goto(base + (dark ? '?theme=dark' : ''));
    await route('Performance overview');
    assert.equal(await page.locator('html').getAttribute('data-theme'), dark ? 'dark' : 'light');
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').textContent(), 'Skip to content');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'workspace');
    await page.locator('main').evaluate(main => main.blur());
    if (task === 'analytics') {
      await checkPlot();
      await capture('overview');
      await page.getByLabel('Leader metric').selectOption('key_passes90');
      const leader = page.locator('.leaders a').first();
      const name = await leader.textContent();
      const historicalLeader = [...release.profiles].sort((a,b) => b.values.key_passes90-a.values.key_passes90 || a.id-b.id)[0];
      assert.equal(name, historicalLeader.name);
      await leader.click();
      await route(name);
      assert.equal(await page.locator(':focus').textContent(), name);
      await capture('profile');
      await page.getByRole('button', { name: 'Select for comparison ' + name }).click();
      await open('Open player comparison').click();
      await route('Player comparison');
      await page.getByLabel('Add player').selectOption(String(release.targetId));
      await page.getByRole('columnheader', { name: 'Spread' }).waitFor();
      assert.equal(await page.locator('.series').count(), 2);
      await capture('comparison');
      await page.goBack();
      await route(name);
      await page.goForward();
      await route('Player comparison');
      assert.equal(await page.locator('.series').count(), 2);
      await browse('Player Explorer').click();
      await route('Player Explorer');
      await capture('explorer');
      await page.getByLabel('Sort order').selectOption('ascending');
      assert.equal(await page.locator('[aria-sort]').getAttribute('aria-sort'), 'ascending');
      await page.getByLabel('Player or club').fill('Sterling');
      await page.getByRole('button', { name: 'Apply filters' }).click();
      await page.getByLabel('Explorer metric').selectOption('npg90');
      await page.getByRole('cell', { name:'Unavailable', exact:true }).first().waitFor();
      await open('R. Sterling').click();
      await route('R. Sterling');
      await page.goBack();
      await route('Player Explorer');
      assert.equal(await page.getByLabel('Player or club').inputValue(),'Sterling');
      await browse('Similarity').click();
      await route('Similarity Discovery');
      await page.getByLabel('Published reference').selectOption(String(historicalLeader.id));
      await page.getByRole('status').getByText('Similarity is unavailable', {exact:false}).waitFor();
      await page.getByLabel('Published reference').selectOption(String(release.targetId));
      const result = page.locator('#similarity-result');
      await page.getByRole('heading', { name: 'No comparable candidates in this view' }).waitFor();
      await page.getByLabel('Active candidate filters').getByText('Search · Sterling').waitFor();
      assert.match(await result.textContent(), /0 comparable candidates.*151 complete profiles/);
      await capture('similarity-empty');
      await page.getByRole('button', { name: 'Reset candidate filters' }).click();
      await page.getByLabel('Active candidate filters').getByText('Any player or club').waitFor();
      assert.match(await result.textContent(), /150 comparable candidates.*151 complete profiles/);
      assert.equal(await page.locator(':focus').getAttribute('id'), 'similarity-result');
      const distance = await page.getByRole('row', { name: /M. Depay/ }).getByRole('cell').nth(1).textContent();
      await open('Edit in Explorer').click();
      await route('Player Explorer');
      await page.getByLabel('Competition').selectOption('France');
      await page.getByLabel('Minimum minutes').fill('1500');
      await page.getByRole('button', { name: 'Apply filters' }).click();
      await browse('Similarity').click();
      await route('Similarity Discovery');
      await page.getByLabel('Active candidate filters').getByText('France', {exact:true}).waitFor();
      await page.getByLabel('Active candidate filters').getByText('≥1,500 minutes', {exact:true}).waitFor();
      assert.match(await result.textContent(), /151 complete profiles/);
      assert.equal(await page.getByRole('row', { name: /M. Depay/ }).getByRole('cell').nth(1).textContent(), distance);
      await capture('similarity');
      await page.getByRole('button', { name: 'Reset candidate filters' }).click();
      assert.match(await result.textContent(), /150 comparable candidates.*151 complete profiles/);
      await browse('Data Lab').click();
      await route('Data Lab');
      await page.getByLabel('X metric').selectOption('progressive90');
      await page.getByLabel('Y metric').selectOption('key_passes90');
      await page.getByRole('button', { name: 'Highlight K. Mbappé' }).click();
      await page.locator('#point-inspector').getByRole('link', { name: 'K. Mbappé' }).waitFor();
      await checkPlot();
      await capture('lab');
      await page.locator('#point-inspector').getByRole('link', { name: 'K. Mbappé' }).click();
      await route('K. Mbappé');
      await save('K. Mbappé').click();
      await page.goBack();
      await route('Data Lab');
      assert.equal(await page.getByLabel('X metric').inputValue(), 'progressive90');
      assert.equal(await page.getByLabel('Y metric').inputValue(), 'key_passes90');
      await page.getByRole('navigation', { name: 'Product areas' }).getByRole('link', { name: 'Analytics' }).click();
      await route('Performance overview');
      await page.getByRole('link', { name: 'Saved shortlist (1) →' }).click();
      await route('Prepare for video review');
      await page.getByText('Independent analytics', {exact:true}).waitFor();
      assert.equal(await page.locator('article').count(), 1);
    } else {
      await page.getByRole('navigation', { name:'Product areas' }).getByRole('link', { name:'Recruitment', exact:true }).click();
      await route('From brief to shortlist.');
      await page.getByRole('textbox', { name:'Brief name' }).fill('Salah replacement · video review');
      await page.getByLabel('Historical league').selectOption('France');
      await capture('brief');
      await page.getByRole('button', { name: 'Discover players' }).click();
      await route('Discover eligible players');
      assert.equal(await page.locator('tbody tr').count(), 36);
      await page.getByText('152 in fixed percentile cohort').waitFor();
      await capture('candidates');
      await open('M. Depay').click();
      await route('M. Depay');
      await page.getByRole('cell', { name: '151 / 152', exact:true }).waitFor();
      await open('Compare with Salah').click();
      await route('M. Depay / Salah');
      await page.getByRole('columnheader', { name: 'Share of squared distance' }).waitFor();
      await capture('similarity-explanation');
      await save('M. Depay').click();
      await browse('Candidates').click();
      await route('Discover eligible players');
      assert.equal(await page.locator('tbody tr').count(), 36);
      await open('K. Mbappé').click();
      await route('K. Mbappé');
      await save('K. Mbappé').click();
      await browse('Shortlist').click();
      await route('Prepare for video review');
      const notes = page.getByRole('textbox', { name: 'Video notes' }).first();
      await notes.fill('How often does he receive between lines against a settled block?');
      await page.reload();
      await route('Prepare for video review');
      assert.match(await notes.inputValue(), /receive between lines/);
      assert.equal(await page.locator('article').count(), 2);
      await capture('shortlist');
      await page.getByRole('navigation', { name:'Product areas' }).getByRole('link', {name:'Resources'}).click();
      await route('Know what the data supports');
      await page.getByText('Each row shows', {exact:false}).waitFor();
      await capture('coverage');
      await browse('Research cases').click();
      await route('Research case studies');
      await capture('research-cases');
      await page.goBack();
      await route('Know what the data supports');
      await page.goBack();
      await route('Prepare for video review');
      await page.getByRole('navigation', { name:'Product areas' }).getByRole('link', {name:/Recruitment/}).click();
      await route('From brief to shortlist.');
      await page.getByLabel('Recruitment mode').selectOption('role');
      await page.getByRole('button', { name: 'Discover players' }).click();
      await route('Discover eligible players');
      assert.equal(await page.getByRole('columnheader', {name:'Salah distance'}).count(), 0);
    }
    assert.deepEqual([...new Set(requests)], ['/research/wyscout2017/release/wyscout-salah-2017-18.v1.json']);
    assert.deepEqual(failures, []);
    console.log(JSON.stringify({ device, task, theme: dark ? 'dark' : 'light', result: 'pass' }));
  } finally {
    await context.close();
  }
}

(async () => {
  await mkdir(evidence, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const [device, viewport] of Object.entries(devices)) {
      await inspect(browser, device, viewport, 'analytics');
      await inspect(browser, device, viewport, 'recruitment');
    }
    await inspect(browser, 'desktop', devices.desktop, 'analytics', true);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
