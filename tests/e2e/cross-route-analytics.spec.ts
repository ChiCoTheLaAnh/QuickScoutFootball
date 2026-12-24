import { expect, test } from './browser-checks';

const base = '/dashboard/recruitment';
const similarity = base + '/similarity';
const explorer = base + '/explorer';

for (const width of [1440,390]) {
  test(`discovers a player through Overview, Explorer and Profile at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:900});
    await page.goto('/?av=1&league=France&minMinutes=1500');
    await page.getByRole('link',{name:'Player Explorer →'}).click();
    const preset = page.getByRole('combobox',{name:'Analytical preset'});
    const display = page.getByRole('combobox',{name:'Display',exact:true});
    await preset.selectOption('scoring');
    await expect(preset).toHaveValue('scoring');
    await display.selectOption('raw');
    await expect(page).toHaveURL(/display=raw/);
    await expect(display).toHaveValue('raw');
    await page.getByRole('button',{name:'M. Depay',exact:true}).press('Enter');
    const inspector = page.getByRole('complementary',{name:'Quick Inspector'});
    await expect(inspector).toBeFocused();
    await inspector.getByRole('link',{name:'Open full profile'}).click();
    await expect(page.getByRole('heading',{name:'M. Depay'})).toBeVisible();
    await page.getByRole('link',{name:'Similar Players',exact:true}).click();
    const similar = page.getByRole('region',{name:'Similar Players'});
    await expect(similar.getByRole('link',{name:'Find Similar Players'})).toBeVisible();
    await page.getByRole('navigation',{name:'Profile sections'}).getByRole('link',{name:'Comparison',exact:true}).click();
    await page.getByRole('link',{name:'Open comparison'}).click();
    await expect(page.getByRole('columnheader',{name:'M. Depay'})).toBeVisible();
    await page.getByRole('navigation',{name:'Analytics navigation'}).getByRole('link',{name:'Player Explorer'}).click();
    await expect(page.getByRole('combobox',{name:'Analytical preset'})).toHaveValue('scoring');
    await expect(page.getByRole('combobox',{name:'Display',exact:true})).toHaveValue('raw');
    await expect(page).toHaveURL(/league=France/);
  });

  test(`keeps discovery selections separate from the historical study at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:900});
    await page.goto(similarity+'?av=1&player=118&similarityReference=120353&similarityCandidate=3322&players=120353,118&reference=118&league=France');
    const shell = page.getByRole('navigation',{name:'Product areas'});
    await shell.getByText('More',{exact:true}).click();
    await shell.getByRole('link',{name:'Historical Salah study'}).click();
    await expect(page.getByText(/study uses the published Salah shortlist/)).toBeVisible();
    await expect(page.getByRole('searchbox')).toHaveValue('');
    await page.getByRole('searchbox').fill('sterling');
    await page.locator('aside .list button').first().press('Enter');
    await expect(page).toHaveURL(/player=11066/);
    const nav = page.getByRole('navigation',{name:'Analytics navigation'});
    await nav.getByRole('link',{name:'Similarity',exact:true}).click();
    await expect(page).toHaveURL(/\/similarity\?/);
    const returned = new URL(page.url()).searchParams;
    expect(returned.get('player')).toBe('118');
    expect(returned.get('league')).toBe('France');
    expect(returned.get('reference')).toBe('118');
    expect(returned.get('similarityReference')).toBe('120353');
    expect(returned.get('similarityCandidate')).toBe('3322');
    expect(returned.has('search')).toBe(false);
    await expect(page.getByText('This candidate is hidden by the active filters.')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/search=sterling/);
    await page.goForward();
    await expect(page.getByText('This candidate is hidden by the active filters.')).toBeVisible();
  });
}

test('carries Data Lab axes and selected player through profile and comparison', async ({page}) => {
  await page.goto(explorer+'?av=1&league=France&minMinutes=1500');
  const nav = page.getByRole('navigation',{name:'Analytics navigation'});
  await nav.getByRole('link',{name:'Data Lab'}).click();
  await page.getByRole('combobox',{name:'Analytical purpose'}).selectOption('progression-creation');
  await page.getByRole('combobox',{name:'Y-axis'}).selectOption('completion_pct');
  await page.getByRole('button',{name:/^M\. Depay ·/}).press('Enter');
  await page.getByRole('button',{name:'Distribution',exact:true}).click();
  await page.getByRole('link',{name:'Open Player Profile'}).click();
  await expect(page.getByRole('heading',{name:'M. Depay'})).toBeVisible();
  await page.getByRole('navigation',{name:'Profile sections'}).getByRole('link',{name:'Comparison',exact:true}).click();
  await page.getByRole('link',{name:'Open comparison'}).click();
  await expect(page.getByRole('columnheader',{name:'M. Depay'})).toBeVisible();
  await nav.getByRole('link',{name:'Data Lab'}).click();
  await expect(page.getByRole('button',{name:'Distribution',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Scatter',exact:true}).click();
  await expect(page.getByRole('combobox',{name:'X-axis'})).toHaveValue('progressive90');
  await expect(page.getByRole('combobox',{name:'Y-axis'})).toHaveValue('completion_pct');
  await expect(page.getByRole('list',{name:'Active candidate filters'})).toContainText('France');
  await page.reload();
  await expect(page.getByRole('heading',{name:'M. Depay'})).toBeVisible();
});

test('explains an incomplete profile across Discovery, Comparison and Data Lab', async ({page}) => {
  await page.goto(base+'/profile?av=1&player=999999&section=performance');
  await expect(page.getByRole('heading',{name:'Player Profile'})).toBeVisible();
  await page.goto(base+'/profile?av=1&player=11066&section=performance');
  await expect(page.getByText(/team-score discrepancy/)).toBeVisible();
  await page.getByRole('link',{name:'Similar Players'}).click();
  const panel = page.getByRole('region',{name:'Similar Players'});
  await expect(panel).toContainText('Non-penalty goals');
  await expect(panel.getByRole('link',{name:'Find Similar Players'})).toHaveCount(0);
  const nav = page.getByRole('navigation',{name:'Analytics navigation'});
  await nav.getByRole('link',{name:'Similarity'}).click();
  await page.getByRole('button',{name:'Explore the Salah example'}).click();
  await page.getByText('Unranked players — insufficient data',{exact:false}).click();
  await page.getByRole('link',{name:'R. Sterling'}).click();
  await page.getByRole('navigation',{name:'Profile sections'}).getByRole('link',{name:'Comparison',exact:true}).click();
  await page.getByRole('link',{name:'Open comparison'}).click();
  const evidence = page.getByRole('region',{name:'Comparison measurements'});
  await expect(evidence.getByRole('row').filter({hasText:'Non-penalty goals'})).toContainText('Unavailable');
  await expect(evidence.getByRole('row').filter({hasText:'Pass completion'})).not.toContainText('Unavailable');
  await nav.getByRole('link',{name:'Data Lab'}).click();
  await expect(page.getByRole('status')).toContainText('1 unplottable');
  await expect(page.getByRole('complementary',{name:'Player inspection'})).toContainText('Unavailable');
  await page.getByText('Player data table').click();
  const observations = page.getByRole('region',{name:'Scrollable player data'});
  await expect(observations.getByRole('row').filter({hasText:'R. Sterling'})).toContainText('Unavailable');
});

test('keeps recruitment forms separate while carrying analytics state through their links', async ({page}) => {
  await page.goto('/?av=1&q=depay&player=118&players=118&reference=118');
  const areas = page.getByRole('navigation',{name:'Product areas'});
  await areas.getByText('More',{exact:true}).click();
  await areas.getByRole('link',{name:'Scouting dashboard'}).click();
  await expect(page.getByRole('heading',{name:/Scouting Dashboard/})).toBeVisible();
  await page.getByRole('link',{name:'Player recommender',exact:true}).last().click();
  await expect(page.getByRole('heading',{name:'QuickScout Football Recommender'})).toBeVisible();
  await expect(page.getByLabel('Target player name')).toHaveValue('');
  await page.getByRole('link',{name:/Open historical Salah study/}).click();
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await page.getByRole('navigation',{name:'Analytics navigation'}).getByRole('link',{name:'Comparison'}).click();
  await expect(page.getByRole('columnheader',{name:/M\. Depay/})).toContainText('Reference');
});

test('restores saved Comparison after a filtered arbitrary-target journey', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto(similarity+'?av=1&players=120353,3322,118,8278,19392&reference=3322');
  await page.getByLabel('Search reference players').fill('depay');
  await page.getByRole('combobox',{name:'Reference player',exact:true}).selectOption('118');
  const ranked = page.getByRole('table',{name:'Ranked candidates'});
  const first = ranked.getByRole('row').nth(1);
  const name = await first.getByRole('button').innerText();
  await first.getByRole('button').press('Enter');
  await expect(page.getByRole('list',{name:'Feature evidence'})).toBeVisible();
  await page.getByText('Candidate filters',{exact:true}).click();
  await page.getByRole('searchbox',{name:'Search candidates'}).fill('not-a-player');
  await page.getByRole('button',{name:'Apply search'}).click();
  await expect(page.getByRole('status')).toContainText(/\b0 matching ranked\b/);
  await page.getByRole('button',{name:'Reset filters to show this player'}).click();
  await page.getByRole('link',{name:'Compare with Reference'}).click();
  const headers = page.getByRole('region',{name:'Comparison measurements'}).getByRole('columnheader');
  await expect(headers).toHaveCount(3);
  await expect(headers.nth(1)).toContainText('M. Depay');
  await expect(headers.nth(1)).toContainText('Reference');
  await expect(headers.nth(2)).toHaveText(name);
  await page.getByRole('link',{name:'Restore previous comparison'}).click();
  await expect(headers).toHaveCount(6);
  await expect(headers.nth(2)).toContainText('Cristiano Ronaldo');
  await expect(headers.nth(2)).toContainText('Reference');
  await page.reload();
  await expect(headers).toHaveCount(6);
  await expect(headers.nth(2)).toContainText('Reference');
  await page.goBack();
  await page.getByRole('link',{name:'Back to Similarity Discovery'}).click();
  await expect(page.getByRole('list',{name:'Feature evidence'})).toBeVisible();
});

test('preserves the saved comparison through synthetic recruitment handoffs', async ({page}) => {
  await page.goto('/?av=1&player=118&players=118&reference=118');
  const areas = page.getByRole('navigation',{name:'Product areas'});
  await areas.getByText('More',{exact:true}).click();
  await areas.getByText('Demo workspaces',{exact:true}).click();
  await areas.getByRole('link',{name:'Synthetic decision brief'}).click();
  await page.getByRole('link',{name:/Open synthetic V3 scouting workspace/}).click();
  await page.getByRole('link',{name:/Real-world Salah study/}).click();
  const nav = page.getByRole('navigation',{name:'Analytics navigation'});
  await nav.getByRole('link',{name:'Comparison'}).click();
  await expect(page.getByRole('columnheader',{name:/M\. Depay/})).toContainText('Reference');
});
