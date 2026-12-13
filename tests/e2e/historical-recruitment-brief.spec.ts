import { expect, test } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

const brief = '/dashboard/recruitment/brief';

test('prepares a historical shortlist and keeps its saved brief after criteria change', async ({page}) => {
  await page.goto(brief);
  await page.getByLabel('Recruitment objective').fill('Wide forward for video review');
  await expect(page.getByRole('status')).toContainText('152 eligible');
  const shortlist = page.getByRole('button', {name:/^Shortlist /}).first();
  const name = (await shortlist.getAttribute('aria-label'))!.slice('Shortlist '.length);
  await shortlist.click();
  await expect(page.getByRole('button', {name:'Shortlisted ' + name})).toBeDisabled();
  await expect(page.getByLabel('Rationale for ' + name)).toHaveCount(1);
  await page.getByLabel('Video question for ' + name).fill('How often does the player receive on the turn?');
  await page.getByLabel('Require verification before eligibility').check();
  await expect(page.getByRole('status')).toContainText('152 unresolved');
  await page.reload();
  await expect(page.getByLabel('Video question for ' + name)).toHaveValue('How often does the player receive on the turn?');
  await expect(page.getByText('Current eligibility · unresolved')).toBeVisible();
  await page.getByText('Saved brief context').click();
  await expect(page.getByText('Wide forward for video review · role-first · Wyscout 2017/18')).toBeVisible();
  const accessibility = await new AxeBuilder({page})
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(accessibility.violations).toEqual([]);
});

test('opens replacement discovery with the profile reference and shows unavailable evidence', async ({page}) => {
  await page.goto('/dashboard/recruitment/profile?player=11066&section=performance');
  await page.getByRole('link', {name:'Start brief with this player'}).click();
  await page.getByLabel('Recruitment objective').fill('Find a comparable wide forward');
  await expect(page.getByLabel('Reference player')).toHaveValue('11066');
  await expect(page.getByText('Similarity is unavailable for this reference.', {exact:false})).toBeVisible();
  const performance = page.getByRole('region', {name:'Performance evidence only'});
  await expect(performance).toBeVisible();
  await expect(performance.getByText(/Overall rank/)).toHaveCount(0);
  await page.getByLabel('Reference player').selectOption('120353');
  await expect(performance.getByRole('link', {name:'Profile for R. Sterling'})).toBeVisible();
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
  const players = page.getByRole('region', {name:'Comparison players'});
  await players.getByRole('button', {name:/^Remove /}).first().click();
  await expect(players.getByRole('status')).toContainText('1 of 5');
  await expect(page).toHaveURL(/from=brief/);
  await page.goBack();
  await expect(players.getByRole('status')).toContainText('2 of 5');
  await page.goForward();
  await expect(players.getByRole('status')).toContainText('1 of 5');
  await page.getByRole('link', {name:'Back to recruitment brief'}).click();
  await expect(page.getByText('2 of 5 selected for comparison.', {exact:false})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});


test('reveals and removes saved comparison players even when filters hide them', async ({page}) => {
  await page.setViewportSize({width:390, height:844});
  await page.goto(brief);
  await page.getByLabel('Recruitment objective').fill('Find a high-volume wide forward');
  const candidates = page.getByRole('checkbox', {name:/^Compare /});
  for (let i = 0; i < 5; i++) await candidates.nth(i).check();
  await expect(candidates.nth(5)).toBeDisabled();
  const saved = page.getByRole('region', {name:'Saved comparison selection'});
  const name = await saved.getByRole('link').first().innerText();
  const minutes = page.getByLabel('Minimum minutes');
  await minutes.fill('10000');
  await expect(page.getByText('No released profiles match these filters.')).toBeVisible();
  await expect(saved.getByText('Outside current filters')).toHaveCount(5);
  await expect(saved.getByRole('link', {name,exact:true})).toBeVisible();
  const remove = saved.getByRole('button', {name:'Remove ' + name + ' from brief comparison'});
  await remove.focus();
  await page.keyboard.press('Enter');
  await expect(saved.getByText('4 of 5 selected for comparison.')).toBeVisible();
  await page.reload();
  await expect(saved.getByText('4 of 5 selected for comparison.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('keeps shortlist editing available while browser session storage is blocked', async ({page}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', {
      get() { throw new DOMException('Storage blocked', 'SecurityError'); },
    });
  });
  await page.goto(brief);
  await expect(page.getByRole('alert').filter({hasText:'Browser session storage is unavailable'})).toBeVisible();
  await page.getByLabel('Recruitment objective').fill('Prepare video review');
  const shortlist = page.getByRole('button', {name:/^Shortlist /}).first();
  const name = (await shortlist.getAttribute('aria-label'))!.slice('Shortlist '.length);
  await shortlist.click();
  await expect(page.getByRole('alert').filter({hasText:'could not save the brief'})).toContainText('Keep this page open');
  await page.getByLabel('Video question for ' + name).fill('How does the player receive under pressure?');
  await expect(page.getByLabel('Video question for ' + name)).toHaveValue('How does the player receive under pressure?');
  await page.getByRole('button', {name:'Remove ' + name, exact:true}).click();
  await expect(page.getByText('Add eligible candidates to prepare video review.')).toBeVisible();
});
