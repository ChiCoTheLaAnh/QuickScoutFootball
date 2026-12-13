import { expect, test } from './browser-checks';
import { formatValue } from '../../src/lib/recruitment/playerAnalytics';
import study from '../../research/wyscout2017/release/wyscout-salah-2017-18.v1.json';

for (const width of [390, 768, 1440]) {
  test(`inspect scatter and distribution evidence at ${width}px`, async ({page}) => {
    await page.setViewportSize({width, height: 900});
    await page.goto('/dashboard/recruitment/lab');
    await expect(page.getByRole('navigation',{name:'Analytics navigation'}).getByRole('link',{name:'Data Lab'}))
      .toHaveAttribute('aria-current','page');
    const xAxis = page.getByRole('combobox', {name:'X-axis', exact:true});
    const yAxis = page.getByRole('combobox', {name:'Y-axis', exact:true});
    await xAxis.selectOption('npg90');
    await expect(page).toHaveURL(/x=npg90/);
    await expect(xAxis).toHaveValue('npg90');
    await yAxis.selectOption('sot90');
    await expect(page).toHaveURL(/y=sot90/);
    await expect(yAxis).toHaveValue('sot90');
    const selected = study.profiles.find(p => p.name === 'Cristiano Ronaldo')!;
    await page.getByRole('button', {name:/^Cristiano Ronaldo ·/}).press('Enter');
    await expect(page.getByRole('heading',{name:selected.name})).toBeVisible();
    await page.locator('summary').filter({hasText:'Player data table'}).click();
    const table = page.getByRole('table');
    const selectedRow = table.getByRole('row').filter({hasText: selected.name});
    await expect(selectedRow).toContainText(formatValue(selected.values.npg90));
    await expect(selectedRow).toContainText(formatValue(selected.values.sot90));
    await expect(table.getByRole('row').filter({hasText:'R. Sterling'})).toContainText(/unavailable|missing/i);
    await page.getByRole('button', {name:'Distribution',exact:true}).click();
    await expect(page.getByRole('combobox',{name:'Distribution metric'})).toHaveValue('npg90');
    await expect(page.getByRole('status')).toHaveText('152 matching · 151 observed · 1 unavailable');
    const bins = page.getByRole('group', {name:'Fixed reference histogram'}).getByRole('button');
    await expect(bins).toHaveCount(10);
    await bins.first().press('Enter');
    await expect(bins.first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText(/≤ value/)).toBeVisible();
    await expect(page.getByRole('heading',{name:selected.name})).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
