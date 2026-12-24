import { expect, test } from './browser-checks';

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
    await expect(page.getByRole('status')).toHaveText('36 candidates in view');
    expect(await bins.allTextContents()).toEqual(baseline);
    expect(await page.locator('.v5-median').getAttribute('style')).toEqual(median);
    await page.goBack();
    await expect(page.getByRole('combobox',{name:'Minimum minutes',exact:true})).toHaveValue('1200');
    await page.goForward();
    await expect(page.getByRole('combobox',{name:'Minimum minutes',exact:true})).toHaveValue('1500');
    await page.getByRole('combobox',{name:'Inspect a player',exact:true}).selectOption({ label:'R. Sterling' });
    await expect(page.getByText('Non-penalty goals: Unavailable',{exact:false})).toBeVisible();
    await page.reload();
    await expect(page.getByRole('combobox',{name:'Competition',exact:true})).toHaveValue('France');
    await expect(page.getByRole('combobox',{name:'Inspect a player',exact:true})).not.toHaveValue('');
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

test('Explorer search and hidden filters survive navigation and reset only candidate constraints', async ({ page }) => {
  await page.goto('/dashboard/recruitment/explorer?club=Bordeaux&league=France&minMinutes=1500&minWideShare=80&completeOnly=1&metric=completion_pct&x=progressive90&y=key_passes90');
  await page.getByRole('searchbox').fill('  no   matching player  ');
  await expect(page.getByRole('heading', { name: '0 of 152 players' })).toBeVisible();
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  const constraints = page.getByRole('list', { name: 'Active candidate filters' });
  await expect(constraints).toContainText('no matching player');
  await expect(constraints).toContainText('Bordeaux');
  await expect(constraints).toContainText('80%');
  await expect(constraints).toContainText('Complete observations');
  await expect(page.getByText('No candidates match these filters.')).toBeVisible();
  const distribution = page.getByRole('region', { name: 'Fixed reference distribution' });
  const before = await distribution.innerText();
  const median = await page.locator('.v5-median').getAttribute('style');
  if (process.env.QUICKSCOUT_EVIDENCE_DIR) {
    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]] as const) {
      await page.setViewportSize({ width, height });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.screenshot({ fullPage: true, path: process.env.QUICKSCOUT_EVIDENCE_DIR + '/' + name + '-overview-filters.png' });
    }
  }

  await page.getByRole('button', { name: 'Reset candidate filters' }).click();
  await expect(page.getByRole('status')).toHaveText('152 candidates in view');
  await expect(page.getByRole('combobox', { name: 'Leader metric' })).toHaveValue('completion_pct');
  await expect(page).toHaveURL(/x=progressive90&y=key_passes90/);
  expect(await distribution.innerText()).toBe(before);
  expect(await page.locator('.v5-median').getAttribute('style')).toBe(median);
  await page.goBack();
  await expect(constraints).toContainText('Bordeaux');
  await page.goForward();
  await page.reload();
  await expect(page.getByRole('status')).toHaveText('152 candidates in view');

  await page.goto('/?av=1&minMinutes=bad&metric=unknown&player=1e3&minWideShare=bad&extra=ignore');
  await expect(page.getByRole('combobox', { name: 'Leader metric' })).toHaveValue('npg90');
  await expect(page.getByRole('status')).toHaveText('152 candidates in view');
  await page.goto('/?av=1&metric=interceptions90');
  await expect(page.getByRole('combobox', { name: 'Leader metric' })).toHaveValue('interceptions90');
  await page.goto('/?unknown=1');
  await expect(page.getByRole('combobox', { name: 'Leader metric' })).toHaveValue('interceptions90');
});

test('Data Lab applies candidate search while the published study preserves its scope', async ({ page }) => {
  await page.goto('/?av=1&q=zzzz&league=France');
  await page.getByRole('link', { name: 'Open Data Lab →' }).click();
  await expect(page.getByRole('status')).toHaveText('0 matching · 0 plotted · 0 unplottable');
  await expect(page.locator('.lab-point')).toHaveCount(151);
  await page.getByRole('link', { name: 'Similarity', exact: true }).click();
  await expect(page.getByRole('heading', { name:'Similarity Discovery' })).toBeVisible();
  await page.getByRole('link', { name:'Historical Salah study', exact:true }).click();
  await expect(page.getByText(/This study uses the published Salah shortlist/)).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('0 candidates in view');
});

test('Explorer and Overview match accented names and honor the same historical stint', async ({ page }) => {
  const explorer = '/dashboard/recruitment/explorer';
  await page.goto(explorer + '?league=Spain&club=' + encodeURIComponent('Leganés'));
  await page.getByRole('searchbox').fill('  leganes  ');
  await expect(page.getByRole('row', { name: /N\. Amrabat/ })).toBeVisible();
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('2 candidates in view');
  await expect(page.getByRole('list', { name: 'Active candidate filters' })).toContainText('Leganés');

  await page.goto(explorer + '?league=England&club=' + encodeURIComponent('Leganés'));
  await page.getByRole('searchbox').fill('Amrabat');
  await expect(page.getByRole('heading', { name: '0 of 152 players' })).toBeVisible();
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('0 candidates in view');

  await page.goto(explorer);
  await page.getByRole('searchbox').fill('  goncalo   guedes  ');
  await expect(page.getByRole('row', { name: /Gonçalo Guedes/ })).toBeVisible();
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('1 candidate in view');
});

test('sets the active Analytics section after shell hydration and keeps it current', async ({page,request}) => {
  // The dynamic study route renders the shell in both dev and production.
  const source = await request.get('/dashboard/recruitment');
  expect(source.ok()).toBe(true);
  const areas = (await source.text()).match(/<nav[^>]+aria-label="Product areas"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  expect(areas).toContain('More');
  expect(areas).not.toContain('v5-current');

  await page.goto('/?av=1&q=zzzz&league=France');
  const nav = page.getByRole('navigation', {name:'Analytics navigation'});
  await expect(nav.locator('[aria-current="page"]')).toHaveText('Overview');
  await page.getByRole('link', {name:'Open Data Lab →'}).click();
  await expect(nav.locator('[aria-current="page"]')).toHaveText('Data Lab');
  await nav.getByRole('link', {name:'Player Explorer'}).click();
  await expect(nav.locator('[aria-current="page"]')).toHaveText('Player Explorer');
  await page.goBack();
  await expect(nav.locator('[aria-current="page"]')).toHaveText('Data Lab');
});

test('compact navigation fits narrow screens and dismisses More', async ({page}) => {
  await page.goto('/');
  const more = page.getByText('More', {exact:true}).first();
  const brief = page.getByRole('link', {name:'Recruitment brief',exact:true});
  for (const width of [320,390,561,901,1440]) {
    await page.setViewportSize({width,height:740});
    await more.click();
    await expect(brief).toBeInViewport({ratio:1});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.keyboard.press('Escape');
    await expect(more).toBeFocused();
    await expect(brief).toBeHidden();
    await more.click();
    await page.locator('h1').click({position:{x:4,y:8}});
    await expect(brief).toBeHidden();
  }
});
