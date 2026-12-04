import { expect, test } from '@playwright/test';

for (const [name, width, height] of [['desktop',1440,1000],['mobile',390,844]] as const) {
  test(`historical Overview on ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');
    await expect(page.getByRole('heading',{name:'Performance overview'})).toBeVisible();
    await expect(page.getByText('152 wide forwards')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link',{name:'Skip to content'})).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#workspace-content')).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (process.env.QUICKSCOUT_EVIDENCE_DIR) {
      await page.evaluate(() => { (document.activeElement as HTMLElement)?.blur(); window.scrollTo(0,0); });
      await page.screenshot({ path: process.env.QUICKSCOUT_EVIDENCE_DIR + '/' + name + '-overview.png' });
    }
    const bins = page.getByRole('region',{name:'Fixed reference distribution'}).locator('.v5-bars small');
    const baseline = await bins.allTextContents();
    const median = await page.locator('.v5-median').getAttribute('style');
    await page.getByRole('combobox',{name:'Competition',exact:true}).selectOption('France');
    await page.getByRole('combobox',{name:'Minimum minutes',exact:true}).selectOption('1500');
    await expect(page.getByRole('status')).toHaveText('36 in view');
    expect(await bins.allTextContents()).toEqual(baseline);
    expect(await page.locator('.v5-median').getAttribute('style')).toEqual(median);
    await page.goBack();
    await expect(page.getByRole('combobox',{name:'Minimum minutes',exact:true})).toHaveValue('1200');
    await page.goForward();
    await expect(page.getByRole('combobox',{name:'Minimum minutes',exact:true})).toHaveValue('1500');
    await page.getByRole('combobox',{name:'Inspect a plotted player',exact:true}).selectOption({ label:'R. Sterling' });
    await expect(page.getByText('Non-penalty goals: Unavailable',{exact:false})).toBeVisible();
    await page.reload();
    await expect(page.getByRole('combobox',{name:'Competition',exact:true})).toHaveValue('France');
    await expect(page.getByRole('combobox',{name:'Inspect a plotted player',exact:true})).not.toHaveValue('');
    await page.getByRole('link',{name:'Player Explorer →'}).click();
    await expect(page).toHaveURL(/league=France/);
    await expect(page.getByRole('heading',{name:'Player Explorer'})).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('combobox',{name:'Minimum minutes',exact:true})).toHaveValue('1500');
    await page.goto('/');
    await expect(page.getByRole('combobox',{name:'Minimum minutes',exact:true})).toHaveValue('1500');
    await page.goto('/?av=1');
    await expect(page.getByRole('combobox',{name:'Competition',exact:true})).toHaveValue('');
    expect(errors).toEqual([]);
  });
}
