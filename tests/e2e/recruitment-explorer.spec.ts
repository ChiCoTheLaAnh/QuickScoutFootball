import { expect, test } from './browser-checks';

for (const width of [390, 768, 1440]) {
  test(`explorer preserves filters across reports at ${width}px`, async ({page}) => {
    await page.setViewportSize({width, height: 900});
    await page.goto('/dashboard/recruitment/explorer');
    const search = page.getByRole('searchbox', {name: 'Search players or clubs'});
    const rows = page.locator('tbody tr');
    await search.fill('Sterling');
    const sterling = rows.filter({hasText: 'R. Sterling'});
    await expect(sterling).toHaveCount(1);
    const complete = page.getByRole('checkbox', {name: 'Complete metrics only'});
    const toggle = page.getByRole('button', {name: /^Filters \(/});
    if (await toggle.isVisible()) await toggle.click();
    await complete.click();
    await expect(complete).toBeChecked();
    await expect(sterling).toHaveCount(0);
    await complete.click();
    await expect(complete).not.toBeChecked();
    await sterling.getByRole('link', {name: 'Report', exact:true}).click();
    await expect(page.getByRole('heading', {name: 'R. Sterling', exact:true})).toBeVisible();
    await page.goBack();
    await expect(search).toHaveValue('Sterling');
    await expect(sterling).toBeVisible();
    await page.getByRole('button', {name:'Reset filters'}).click();
    await expect(search).toHaveValue('');
    await expect(rows.filter({hasText:'Cristiano Ronaldo'})).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
