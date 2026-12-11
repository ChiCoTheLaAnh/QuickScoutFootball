import { expect, test } from '@playwright/test';

const brief = '/dashboard/recruitment/brief';

test('prepares a historical shortlist and keeps its saved brief after criteria change', async ({page}) => {
  await page.goto(brief);
  await page.getByLabel('Recruitment objective').fill('Wide forward for video review');
  await expect(page.getByRole('status')).toContainText('152 eligible');
  const shortlist = page.getByRole('button', {name:/^Shortlist /}).first();
  const name = (await shortlist.getAttribute('aria-label'))!.slice('Shortlist '.length);
  await shortlist.click();
  await page.getByLabel('Video question for ' + name).fill('How often does the player receive on the turn?');
  await page.getByLabel('Require verification before eligibility').check();
  await expect(page.getByRole('status')).toContainText('152 unresolved');
  await page.reload();
  await expect(page.getByLabel('Video question for ' + name)).toHaveValue('How often does the player receive on the turn?');
  await expect(page.getByText('Current eligibility · unresolved')).toBeVisible();
  await page.getByText('Saved brief context').click();
  await expect(page.getByText('Wide forward for video review · role-first · Wyscout 2017/18')).toBeVisible();
});

test('opens replacement discovery with the profile reference and shows unavailable evidence', async ({page}) => {
  await page.goto('/dashboard/recruitment/profile?player=11066&section=performance');
  await page.getByRole('link', {name:'Start brief with this player'}).click();
  await page.getByLabel('Recruitment objective').fill('Find a comparable wide forward');
  await expect(page.getByLabel('Reference player')).toHaveValue('11066');
  await expect(page.getByText('Similarity is unavailable for this reference.', {exact:false})).toBeVisible();
  await page.getByLabel('Reference player').selectOption('120353');
  await expect(page.getByText(/Overall rank 1 · Distance /).first()).toBeVisible();
  await page.getByRole('link', {name:/Feature contributions for/}).first().click();
  await expect(page.getByRole('heading', {name:'Similarity Discovery'})).toBeVisible();
  await page.getByRole('link', {name:'Back to recruitment brief'}).click();
  await expect(page.getByLabel('Recruitment objective')).toHaveValue('Find a comparable wide forward');
});

test('offers an explicit reset when saved state is invalid', async ({page}) => {
  await page.addInitScript(() => sessionStorage.setItem('quickscout.recruitment-brief.v1', '{invalid'));
  await page.goto(brief);
  await expect(page.getByRole('alert').filter({hasText:'saved brief cannot be opened'})).toContainText('saved brief cannot be opened');
  await page.getByRole('button', {name:'Start a new brief'}).click();
  await expect(page.getByLabel('Recruitment objective')).toBeVisible();
});


test('keeps the brief usable and restores selected comparison players at 320 pixels', async ({page}) => {
  await page.setViewportSize({width:320, height:800});
  await page.goto(brief);
  await page.getByLabel('Recruitment objective').fill('Wide receiver and forward passing');
  const candidates = page.getByRole('checkbox', {name:/Compare /});
  await candidates.nth(0).check();
  await candidates.nth(1).check();
  await page.getByRole('link', {name:'Open selected comparison'}).click();
  await expect(page.getByRole('heading', {name:'Player Comparison'})).toBeVisible();
  await page.getByRole('link', {name:'Back to recruitment brief'}).click();
  await expect(page.getByText('2 of 5 selected for comparison.', {exact:false})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
