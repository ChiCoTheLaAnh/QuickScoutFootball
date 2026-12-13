import { expect, test } from './browser-checks';
import release from '../../research/wyscout2017/release/wyscout-salah-2017-18.v1.json';

const analytics = '/dashboard/recruitment';
const id = (name: string) => release.profiles.find(player=>player.name===name)!.id;

for (const width of [1440,390]) {
  test(`Explorer preset, inspector and profile at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:900});
    const evidence = process.env.QUICKSCOUT_PHASE_83B_EVIDENCE;
    if (evidence) {
      await page.goto(analytics+'/explorer');
      await expect(page.getByRole('heading',{name:'152 of 152 players'})).toBeVisible();
      await page.screenshot({path:evidence+`/explorer-table-${width}.png`});
    }
    await page.goto(analytics+'/explorer?q=sterling');
    const table = page.getByRole('region',{name:'Player statistics'});
    const preset = page.getByLabel('Analytical preset');
    const display = page.getByRole('combobox',{name:'Display',exact:true});
    await preset.selectOption('defending');
    await expect(table.getByRole('columnheader',{name:/interceptions/i})).toBeVisible();
    await expect(table.getByRole('columnheader',{name:/non-penalty goals/i})).toHaveCount(0);
    await preset.selectOption('scoring');
    await expect(table.getByRole('row').last()).toContainText('Unavailable');
    await expect(table.locator('.pa-percentile')).toHaveCount(2);
    await display.selectOption('raw');
    await expect(table.locator('.pa-percentile')).toHaveCount(0);
    await display.selectOption('percentile');
    await expect(table.locator('.pa-raw')).toHaveCount(0);
    await display.selectOption('both');
    await preset.selectOption('custom');
    const completion = page.getByRole('checkbox',{name:'Completion',exact:false});
    await completion.click();
    await expect(completion).toBeChecked();
    await expect(table.getByRole('columnheader',{name:/completion/i})).toBeVisible();
    await page.getByLabel('Sort by').selectOption('completion_pct.percentile');
    await page.getByRole('button',{name:'Descending'}).click();
    await page.reload();
    await expect(preset).toHaveValue('custom');
    await expect(page.getByRole('button',{name:'Ascending'})).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('button',{name:'Descending'})).toBeVisible();
    await page.goForward();
    await expect(page.getByRole('button',{name:'Ascending'})).toBeVisible();
    const row = table.getByRole('row').last();
    const percentile = await row.locator('.pa-percentile').allTextContents();
    await page.getByRole('button',{name:/^Filters/}).click();
    await page.getByRole('combobox',{name:'League',exact:true}).selectOption('England');
    expect(await row.locator('.pa-percentile').allTextContents()).toEqual(percentile);
    await page.getByRole('button',{name:/^Filters/}).click();

    const player = table.getByRole('button',{name:'R. Sterling',exact:true});
    await player.press('Enter');
    const inspector = page.getByRole('complementary',{name:'Quick Inspector'});
    await expect(inspector).toBeFocused();
    await expect(inspector).toContainText('6/7 measurements observed');
    await expect(inspector).toContainText('Pass completion');
    await inspector.getByRole('button',{name:'Add to comparison'}).click();
    await expect(page.getByRole('link',{name:'Comparison (1/5)'})).toBeVisible();
    await inspector.press('Escape');
    await expect(inspector).toHaveCount(0);
    await expect(player).toBeFocused();
    await player.press('Enter');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (evidence) await page.screenshot({path:evidence+`/explorer-${width}.png`,fullPage:width===1440});
    await inspector.getByRole('link',{name:'Open full profile'}).click();
    await expect(page.getByRole('heading',{name:'R. Sterling',exact:true})).toBeVisible();
    await expect(page.locator('.pa-profile-head').getByText('R. Sterling',{exact:true})).toHaveCount(1);
    await page.getByRole('link',{name:'Performance',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Season measurements'})).toBeVisible();
    await expect(page.getByText('Reference N = 151')).toBeVisible();
    await expect(page.getByText('Reference N = 152')).toHaveCount(6);
    await expect(page.getByText(/team-score discrepancy/)).toBeVisible();
    const progression = page.locator('details').filter({hasText:'Forward-progress passes'});
    await progression.locator('summary').click();
    await expect(progression.getByText(/completed open-play passes moving at least 10 points/i)).toBeVisible();
    await progression.locator('summary').click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (evidence) await page.screenshot({path:evidence+`/profile-${width}.png`,fullPage:true});
    await page.getByRole('link',{name:'Similar Players'}).click();
    await expect(page.getByText(/similarity is unavailable for this reference/i)).toBeVisible();
    await page.getByRole('link',{name:/Mohamed Salah’s published results/}).click();
    await expect(page.getByRole('link',{name:'Open the full Salah study'})).toBeVisible();
  });
}

for (const width of [1440,390]) {
  test(`Comparison supports five players and optional reference at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:900});
    await page.goto(analytics+`/comparison?av=1&player=${id('Mohamed Salah')}&compare=${id('R. Sterling')}`);
    const table = page.getByRole('region',{name:'Comparison measurements'});
    const add = page.getByLabel('Add player');
    const reference = page.getByLabel('Reference player');
    await expect(page.getByRole('status')).toHaveText('2 of 5 players selected');
    for (const label of ['Cristiano Ronaldo','Neymar','K. Mbappé']) await add.selectOption({label});
    await expect(add).toBeDisabled();
    await expect(table.getByRole('columnheader')).toHaveCount(6);
    await expect(page.locator('[data-series]')).toHaveCount(3);
    await expect(page.locator('[data-series="R. Sterling"]')).toHaveCount(0);
    const goals = table.getByRole('row',{name:/Non-penalty goals/i});
    await expect(goals.getByRole('rowheader')).toContainText('Reference N = 151');
    await expect(table.getByText('Reference N = 152')).toHaveCount(6);
    await expect(goals.getByRole('cell').nth(1)).toContainText('Unavailable');
    await reference.selectOption({label:'Mohamed Salah'});
    await expect(goals.getByRole('cell').nth(1)).toContainText('Δ unavailable');
    await expect(goals.getByRole('cell').nth(1)).toContainText('Δ percentile unavailable');
    await expect(goals.getByRole('cell').nth(2)).toContainText('Δ -0.05 per 90');
    const sterlingCompletion = table.getByRole('row',{name:/Pass completion/i}).getByRole('cell').nth(1);
    await expect(sterlingCompletion).toContainText('Δ +7.38 percentage pts');
    await expect(sterlingCompletion).toContainText('Δ +33.6 pp');
    await page.reload();
    await expect(reference).toHaveValue(String(id('Mohamed Salah')));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const evidence = process.env.QUICKSCOUT_PHASE_83B_EVIDENCE;
    if (evidence) await page.screenshot({path:evidence+`/comparison-${width}.png`,fullPage:true});
    await page.getByRole('button',{name:'Remove Mohamed Salah'}).click();
    await expect(reference).toHaveValue('');
    await expect(page.getByRole('status')).toHaveText('4 of 5 players selected');
    await page.goBack();
    await expect(reference).toHaveValue(String(id('Mohamed Salah')));
    await page.goForward();
    await expect(page.getByRole('status')).toHaveText('4 of 5 players selected');
  });
}
