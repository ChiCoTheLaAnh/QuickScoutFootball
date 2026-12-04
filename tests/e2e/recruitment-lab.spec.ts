import { expect, test } from './browser-checks';
import study from '../../research/wyscout2017/release/wyscout-salah-2017-18.v1.json';

for (const width of [390, 768, 1440]) {
  test(`inspect scatter and distribution evidence at ${width}px`, async ({page}) => {
    await page.setViewportSize({width, height: 900});
    await page.goto('/dashboard/recruitment/lab');
    await page.getByRole('combobox', {name:'X-axis', exact:true}).selectOption('npg90');
    await page.getByRole('combobox', {name:'Y-axis', exact:true}).selectOption('sot90');
    const selected = study.profiles.find(p => p.name === 'Cristiano Ronaldo')!;
    await page.getByRole('combobox', {name:'Selected player', exact:true}).selectOption(String(selected.id));
    await page.getByRole('combobox', {name:'Comparison player', exact:true}).selectOption('11066');
    await page.locator('summary').filter({hasText:'Player data table'}).click();
    const table = page.getByRole('table');
    const selectedRow = table.getByRole('row').filter({hasText: selected.name});
    await expect(selectedRow).toContainText(String(selected.values.npg90));
    await expect(selectedRow).toContainText(String(selected.values.sot90));
    await expect(table.getByRole('row').filter({hasText:'R. Sterling'})).toContainText(/unavailable|missing/i);
    await page.getByRole('button', {name:'Distribution',exact:true}).click();
    await expect(page.getByRole('combobox',{name:'Distribution metric'})).toHaveValue('npg90');
    await expect(page.getByText(/151 contributing · 1 omitted/)).toBeVisible();
    const bins = page.getByRole('button', {name:/to .+, [0-9]+ players/});
    await expect(bins).toHaveCount(10);
    await bins.first().press('Enter');
    await expect(page.getByText(/Bin 1 ·/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
