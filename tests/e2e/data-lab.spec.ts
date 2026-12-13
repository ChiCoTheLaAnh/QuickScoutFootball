import { expect, test } from './browser-checks';

const lab = '/dashboard/recruitment/lab';

test('retains the reference scatter and exposes missing observations', async ({ page }) => {
  await page.goto(lab);
  await expect(page.getByLabel('Analytical purpose')).toHaveValue('scoring');
  await expect(page.getByRole('status')).toHaveText(/152 matching · 151 plotted · 1 unplottable/);
  const points = page.locator('.lab-point');
  await expect(points).toHaveCount(151);
  await expect(page.locator('.lab-point[aria-pressed="true"]')).toHaveCount(0);
  const geometry = await points.evaluateAll(nodes => nodes.map(node => node.getAttribute('style')));
  const medians = await page.locator('.lab-median').evaluateAll(nodes => nodes.map(node => node.getAttribute('style')));
  expect(medians).toHaveLength(2);
  await page.getByText('Player data table').click();
  await expect(page.getByRole('row', { name: /R\. Sterling.*Unavailable/ }).getByRole('link')).toHaveAttribute('href', /\/profile\?/);
  await page.getByText('Candidate filters', { exact: true }).click();
  await page.getByRole('searchbox').fill('zzzz');
  await page.getByRole('button', { name: 'Apply search' }).click();
  await expect(page.getByRole('status')).toHaveText(/0 matching · 0 plotted · 0 unplottable/);
  await expect(page.getByText('No candidates match these filters.')).toBeVisible();
  expect(await points.evaluateAll(nodes => nodes.map(node => node.getAttribute('style')))).toEqual(geometry);
  expect(await page.locator('.lab-median').evaluateAll(nodes => nodes.map(node => node.getAttribute('style')))).toEqual(medians);
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.getByRole('status')).toContainText('152 matching');
});

test('carries Explorer constraints through presets, views and player handoffs', async ({ page }) => {
  await page.goto('/dashboard/recruitment/explorer?av=1&league=France&minMinutes=1500&players=120353');
  await page.getByRole('link', { name: 'Data Lab', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('36 matching · 36 plotted · 0 unplottable');
  await expect(page.getByRole('list', { name: 'Active candidate filters' })).toContainText('France');
  const inspector = page.getByRole('complementary', { name: 'Player inspection' });
  const depay = page.getByRole('button', { name: /^M\. Depay ·/ });
  await depay.focus();
  await page.keyboard.press('Enter');
  await expect(inspector.getByRole('heading', { name: 'M. Depay' })).toBeVisible();
  await expect(inspector.locator('.pa-percentile')).toHaveCount(2);
  await expect(inspector.locator('.pa-bar').first()).toHaveCSS('height', '4px');
  const percentiles = await inspector.locator('.pa-percentile').allTextContents();

  await page.getByRole('button', { name: 'Distribution', exact: true }).click();
  const histogram = page.getByRole('group', { name: 'Fixed reference histogram' });
  await expect(histogram.locator('.lab-bar')).toHaveCount(10);
  const referenceBars = await histogram.locator('.lab-bar').evaluateAll(nodes => nodes.map(node => [node.getAttribute('style'), node.textContent]));
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.getByRole('status')).toContainText('152 matching');
  expect(await histogram.locator('.lab-bar').evaluateAll(nodes => nodes.map(node => [node.getAttribute('style'), node.textContent]))).toEqual(referenceBars);
  await page.goBack();
  await expect(page.getByRole('status')).toContainText('36 matching');
  await page.reload();
  await expect(histogram).toBeVisible();
  await expect(inspector.getByRole('heading', { name: 'M. Depay' })).toBeVisible();
  await page.getByRole('button', { name: 'Scatter', exact: true }).click();
  expect(await inspector.locator('.pa-percentile').allTextContents()).toEqual(percentiles);

  const purpose = page.getByLabel('Analytical purpose');
  for (const [id, x, y] of [
    ['creative-scoring', 'key_passes90', 'npg90'],
    ['progression-creation', 'progressive90', 'key_passes90'],
    ['progression-retention', 'progressive90', 'completion_pct'],
    ['two-way', 'key_passes90', 'interceptions90'],
    ['scoring', 'np_shots90', 'npg90'],
  ]) {
    await purpose.selectOption(id);
    await expect(page.getByLabel('X-axis')).toHaveValue(x);
    await expect(page.getByLabel('Y-axis')).toHaveValue(y);
    await expect(page.getByRole('status')).toContainText('36 matching');
  }
  await page.getByLabel('Y-axis').selectOption('sot90');
  await expect(purpose).toHaveValue('custom');

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]] as const) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (process.env.QUICKSCOUT_EVIDENCE_DIR) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: process.env.QUICKSCOUT_EVIDENCE_DIR + '/' + name + '-data-lab.png', fullPage: true });
    }
  }
  await inspector.getByRole('link', { name: 'Open Player Profile' }).click();
  await expect(page).toHaveURL(/\/profile\?/);
  await page.goBack();
  await expect(inspector.getByRole('heading', { name: 'M. Depay' })).toBeVisible();
  await inspector.getByRole('button', { name: 'Add to Comparison' }).click();
  await inspector.getByRole('link', { name: 'Open Comparison (2)' }).click();
  await expect(page).toHaveURL(/\/comparison\?/);
  await expect(page.getByRole('columnheader', { name: 'Mohamed Salah' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'M. Depay' })).toBeVisible();
});
