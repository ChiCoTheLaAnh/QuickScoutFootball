const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');

const base = process.env.QUICKSCOUT_UX_URL || 'http://127.0.0.1:8765/research/recruitment-ux/';
const evidence = 'docs/product/evidence/v5-recruitment-ux';
const devices = { desktop: { width: 1440, height: 1000 }, mobile: { width: 390, height: 844 } };

async function inspect(browser, theme, device, viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: device === 'mobile', hasTouch: device === 'mobile' });
  try {
    const page = await context.newPage();
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && !response.url().endsWith('/favicon.ico')) failures.push(response.url());
    });
    const route = async heading => {
      await page.getByRole('heading', { name: heading, level: 1 }).waitFor();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Page-level horizontal overflow');
    };
    const take = screen => page.screenshot({ path: evidence + '/' + theme + '-' + device + '-' + screen + '.png' });
    await page.goto(base + '?theme=' + theme + '#brief');
    await route('From brief to shortlist.');
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').textContent(), 'Skip to content');
    await page.getByRole('textbox', { name: 'Brief name' }).fill('Salah replacement · video review');
    await page.getByLabel('Historical league').selectOption('France');
    await page.getByRole('button', { name: 'Discover players' }).click();
    await route('Discover eligible players');
    assert.equal(await page.locator(':focus').textContent(), 'Discover eligible players');
    const count = await page.locator('tbody tr').count();
    assert(count > 2 && count < 152);
    await page.getByText('152 in fixed percentile cohort').waitFor();
    assert((await page.locator('tbody tr').first().boundingBox()).y < viewport.height, 'First candidate must be discoverable in the initial viewport');
    await take('discovery');
    const filterToggle = page.getByText('Candidate filters', { exact: true });
    if (device === 'mobile') await filterToggle.click();
    await page.getByLabel('Historical league').selectOption('All leagues');
    await page.getByRole('button', { name: 'Apply filters' }).click();
    assert(await page.locator('tbody tr').count() > count);
    await page.getByText('152 in fixed percentile cohort').waitFor();
    if (device === 'mobile') await filterToggle.click();
    await page.getByLabel('Historical league').selectOption('France');
    await page.getByRole('button', { name: 'Apply filters' }).click();
    assert.equal(await page.locator('tbody tr').count(), count);
    await page.getByRole('link', { name: 'M. Depay', exact: true }).click();
    await route('M. Depay');
    await page.getByRole('cell', { name: '151 / 152', exact: true }).waitFor();
    await page.getByRole('link', { name: 'Compare with Salah' }).click();
    await route('M. Depay / Salah');
    await page.getByRole('columnheader', { name: 'Share of squared distance' }).waitFor();
    if (device === 'desktop') await take('comparison');
    await page.getByRole('button', { name: 'Shortlist M. Depay' }).click();
    await page.getByRole('link', { name: 'Data Lab', exact: true }).click();
    await route('Test a scouting question');
    await page.getByLabel('Scouting preset').selectOption('creation');
    if (device === 'desktop') await take('lab');
    await page.getByRole('region', { name: 'Scatter plot observations' }).getByRole('link', { name: /K. Mbappé/ }).click();
    await route('K. Mbappé');
    await page.getByRole('button', { name: 'Shortlist K. Mbappé' }).click();
    await page.getByRole('link', { name: /^Shortlist/ }).click();
    await route('Prepare for video review');
    assert.equal(await page.locator('article').count(), 2);
    await page.getByRole('textbox', { name: 'Video notes' }).first().fill('Review receiving angles against a settled block.');
    await page.reload();
    assert.equal(await page.getByRole('textbox', { name: 'Video notes' }).first().inputValue(), 'Review receiving angles against a settled block.');
    await take('shortlist');
    await page.getByRole('link', { name: 'Source & coverage' }).click();
    await route('Know what the data supports');
    await page.getByText('each row shows', { exact: false }).waitFor();
    await page.getByRole('link', { name: 'Brief', exact: true }).click();
    await route('From brief to shortlist.');
    await page.getByLabel('Recruitment mode').selectOption('role');
    await page.getByRole('button', { name: 'Discover players' }).click();
    await route('Discover eligible players');
    assert.equal(await page.getByRole('columnheader', { name: 'Salah distance' }).count(), 0);
    await page.getByRole('link', { name: 'M. Depay', exact: true }).click();
    await route('M. Depay');
    assert.equal(await page.getByRole('link', { name: 'Compare with Salah' }).count(), 0);
    assert.deepEqual(failures, []);
    return { theme, device, filteredCount: count, shortlistCount: 2 };
  } finally {
    await context.close();
  }
}

(async () => {
  await mkdir(evidence, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const theme of ['dark', 'light']) {
      for (const [device, viewport] of Object.entries(devices)) {
        console.log(JSON.stringify(await inspect(browser, theme, device, viewport)));
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
