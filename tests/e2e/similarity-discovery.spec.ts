import { expect, test } from './browser-checks';

const base = '/dashboard/recruitment';
const path = base + '/similarity';
const prior = 'players=120353,8278,19392,353833,14943&reference=8278';

test('opens without a reference, ranks Salah, and inspects public evidence', async ({ page }) => {
  await page.goto(path);
  await expect(page.getByRole('heading', { name:'Similarity Discovery' })).toBeVisible();
  await expect(page.getByRole('table', { name:'Ranked candidates' })).toHaveCount(0);
  await page.getByRole('button', { name:'Explore the Salah example' }).click();
  await expect(page.getByRole('status')).toContainText('150 matching ranked');
  const results = page.getByRole('table', { name:'Ranked candidates' });
  await expect(results.getByRole('row').nth(1)).toContainText('Cristiano Ronaldo');
  await results.getByRole('button', { name:'Cristiano Ronaldo' }).click();
  const evidence = page.getByRole('table', { name:'Feature evidence' });
  await expect(evidence.getByRole('row')).toHaveCount(8);
  await expect(evidence).toContainText('Reference N = 151');
  await expect(evidence).toContainText('Reference N = 152');
  const rank = await results.getByRole('row').filter({hasText:'Cristiano Ronaldo'}).getByRole('cell').first().innerText();
  await page.getByText('Candidate filters', {exact:true}).click();
  await page.getByRole('combobox', {name:'League',exact:true}).selectOption('Spain');
  await expect(results.getByRole('row').filter({hasText:'Cristiano Ronaldo'}).getByRole('cell').first()).toHaveText(rank);
  await page.getByRole('combobox', {name:'League',exact:true}).selectOption('France');
  await expect(page.getByText('This candidate is hidden by the active filters.')).toBeVisible();
  await page.getByRole('button', { name:'Reset filters to show this player' }).click();
  await expect(evidence).toBeVisible();
  await page.getByText('Unranked players — insufficient data', { exact:false }).click();
  await expect(page.getByText('Team-score reconciliation is unresolved.').last()).toBeVisible();
  await page.getByRole('link', { name:'Open candidate profile' }).click();
  await expect(page.getByRole('heading', { name:'Cristiano Ronaldo' })).toBeVisible();
  await page.goBack();
  await page.reload();
  await expect(evidence).toBeVisible();
});

test('carries candidate filters and keeps the reference picker independent', async ({ page }) => {
  await page.goto(base + '/explorer?av=1&q=not-a-player&league=France');
  await page.getByRole('link', { name:'Similarity', exact:true }).click();
  await page.getByLabel('Search reference players').fill('depay');
  await page.getByRole('combobox', {name:'Reference player',exact:true}).selectOption({label:'M. Depay'});
  await expect(page.getByRole('status')).toContainText('0 matching ranked');
  await expect(page.getByText('No candidates match these filters.')).toBeVisible();
  await expect(page.getByRole('list', { name:'Active candidate filters' })).toContainText('France');
  await page.getByRole('button', { name:'Reset filters', exact:true }).click();
  await expect(page.getByRole('status')).toContainText('150 matching ranked');
  await page.getByLabel('Search reference players').fill('sterling');
  await expect(page.getByRole('option', {name:/R\. Sterling.*unavailable/i})).toHaveAttribute('disabled','');
  await page.getByRole('link', {name:'Open reference profile'}).click();
  await page.getByRole('link', {name:'Find Similar Players'}).click();
  await expect(page.getByRole('combobox', {name:'Reference player',exact:true})).toHaveValue('118');
  await page.goto(path + '?similarityReference=11066');
  await expect(page.getByRole('status')).toContainText('Non-penalty goals');
  await expect(page.getByRole('table', {name:'Ranked candidates'})).toHaveCount(0);
});

for (const selection of ['',prior]) {
  test(`focused comparison preserves ${selection?'full':'empty'} selection`, async ({ page }) => {
    await page.goto(path + '?av=1&similarityReference=120353&similarityCandidate=3322&' + selection);
    const first = page.getByRole('table', {name:'Ranked candidates'}).getByRole('row').nth(1);
    await first.getByRole('button').click();
    await page.getByRole('link', { name:'Compare with Reference' }).click();
    const players = page.getByRole('region', {name:'Comparison measurements'}).getByRole('columnheader');
    await expect(players).toHaveCount(3);
    await expect(players.nth(1)).toContainText('Reference');
    await page.reload();
    await expect(players).toHaveCount(3);
    await page.getByRole('link', { name:'Restore previous comparison' }).click();
    if (selection) {
      await expect(players).toHaveCount(6);
      await expect(page.getByRole('combobox', {name:'Reference player'})).toHaveValue('8278');
    } else await expect(page.getByRole('status')).toHaveText('0 of 5 players selected');
    await page.goBack();
    await expect(players).toHaveCount(3);
    await page.goForward();
    await expect(page.getByRole('status')).toHaveText(selection ? '5 of 5 players selected' : '0 of 5 players selected');
    await page.goBack();
    await expect(players).toHaveCount(3);
    await page.getByRole('link', { name:'Back to Similarity Discovery' }).click();
    await expect(page.getByRole('table', { name:'Feature evidence' })).toBeVisible();
    const add = page.getByRole('button', { name:'Add to Comparison', exact:true });
    if (selection) await expect(add).toBeDisabled();
    else {
      await add.click();
      await expect(page.getByRole('button', { name:'Added to Comparison', exact:true })).toBeDisabled();
    }
  });
}

test('activates Find Similar Players from the Explorer inspector', async ({ page }) => {
  await page.goto(base + '/explorer?av=1&player=118&league=France');
  await page.getByRole('link', { name:'Find Similar Players' }).click();
  await expect(page.getByRole('combobox', {name:'Reference player',exact:true})).toHaveValue('118');
  await expect(page.getByRole('status')).toContainText('150 total rankable');
  await expect(page.getByRole('list', {name:'Active candidate filters'})).toContainText('France');
});

for (const [device,width,height] of [['desktop',1440,1000],['mobile',390,844]] as const) {
  test(`renders discovery states on ${device}`, async ({ page }) => {
    await page.setViewportSize({width,height});
    const snapshot = async (state: string) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (process.env.QUICKSCOUT_EVIDENCE_DIR) {
        await page.screenshot({path:`${process.env.QUICKSCOUT_EVIDENCE_DIR}/${device}-${state}.png`,fullPage:true});
      }
    };
    await page.goto(path);
    await expect(page.getByRole('heading', {name:'Similarity Discovery'})).toBeVisible();
    await snapshot('picker');
    await page.getByRole('button', {name:'Explore the Salah example'}).click();
    const results = page.getByRole('table', {name:'Ranked candidates'});
    await expect(results).toBeVisible();
    await snapshot('ranked');
    await results.getByRole('button', {name:'Cristiano Ronaldo'}).press('Enter');
    await expect(page.getByRole(width<768 ? 'list' : 'table', {name:'Feature evidence'})).toBeVisible();
    await expect(page.locator('#quick-inspector')).toBeFocused();
    await snapshot('evidence');
    await page.getByText('Candidate filters', {exact:true}).click();
    await page.getByRole('combobox', {name:'League',exact:true}).selectOption('England');
    await expect(page.getByRole('list', {name:'Active candidate filters'})).toContainText('England');
    await snapshot('filtered');
    await page.getByText('Unranked players — insufficient data', {exact:false}).click();
    await expect(page.getByText('Team-score reconciliation is unresolved.')).toBeVisible();
    await snapshot('unranked');
  });
}
