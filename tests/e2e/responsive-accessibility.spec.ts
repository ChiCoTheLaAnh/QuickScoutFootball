import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './browser-checks';

const root = '/dashboard/recruitment';
const similarity = root + '/similarity?similarityReference=120353&similarityCandidate=3322';

test('moves through the scatter with one Tab stop and restores the inspection trigger', async ({page}) => {
  await page.goto(root + '/lab');
  const plot = page.getByRole('group',{name:'Historical scatter plot'});
  const cursor = plot.locator('button[tabindex="0"]');
  await expect(cursor).toHaveCount(1);
  await cursor.focus();
  const first = await cursor.getAttribute('aria-label');
  await page.keyboard.press('ArrowRight');
  await expect(cursor).toBeFocused();
  await expect(cursor).not.toHaveAttribute('aria-label',first!);
  await page.keyboard.press('End');
  await expect(cursor).toBeFocused();
  await page.keyboard.press('Home');
  await expect(cursor).toHaveAttribute('aria-label',first!);
  await page.keyboard.press('Enter');
  const inspector = page.getByRole('complementary',{name:'Player inspection'});
  await expect(inspector).toBeFocused();
  await inspector.getByRole('button',{name:'Return to inspection control'}).click();
  await expect(cursor).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(cursor).not.toBeFocused();
  await page.getByText('Player data table').click();
  const source = page.getByRole('button',{name:'Inspect R. Sterling',exact:true});
  await source.press('Enter');
  await expect(inspector).toBeFocused();
  await expect(inspector).toContainText('Unavailable');
  await inspector.getByRole('button',{name:'Return to inspection control'}).click();
  await expect(source).toBeFocused();
  await source.press('Enter');
  const toggle = page.locator('#lab-table-toggle');
  await toggle.click();
  await inspector.getByRole('button',{name:'Return to inspection control'}).click();
  await expect(toggle).toBeFocused();
});

test.describe('touch scatter', () => {
  test.use({hasTouch:true,viewport:{width:390,height:900}});
  test('chooses a player from overlapping touch targets', async ({page}) => {
    await page.goto(root+'/lab');
    const plot = page.getByRole('group',{name:'Historical scatter plot'});
    await plot.scrollIntoViewIfNeeded();
    const position = await plot.locator('button').evaluateAll(nodes => {
      const centers = nodes.map(node => {
        const r=node.getBoundingClientRect();
        return {x:r.x+r.width/2,y:r.y+r.height/2};
      });
      return centers.find((a,i) => a.y > 35 && a.y < innerHeight-35 &&
        centers.some((b,j) => i!==j && Math.hypot(a.x-b.x,a.y-b.y)<9));
    });
    expect(position).toBeDefined();
    await page.touchscreen.tap(position!.x,position!.y);
    const choices=page.getByRole('region',{name:'Nearby players'});
    await expect(choices).toBeVisible();
    const pick = choices.getByRole('button').first();
    const picked = await pick.innerText();
    await pick.click();
    const inspector = page.getByRole('complementary',{name:'Player inspection'});
    await expect(inspector).toBeFocused();
    await expect(inspector.getByRole('heading',{level:3})).toHaveText(picked.split('\n')[0]);
    await inspector.getByRole('button',{name:'Return to inspection control'}).click();
    await expect(plot.locator('[aria-pressed="true"]')).toBeFocused();
  });
});

for (const width of [320,390,768,1024,1440]) {
  test(`reflows representative analytics routes at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});
    for(const path of ['/',root+'/explorer?player=118',root+'/profile?player=118&section=performance',
      root+'/comparison?players=120353,3322,118,8278,19392',similarity,root+'/lab',root,'/recommender']){
      await page.goto(path);
      await expect(page.locator('#workspace-content main').first()).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const navigation=page.getByRole('navigation',{name:'Analytics navigation'});
      expect(await navigation.evaluate(node=>node.scrollWidth-node.clientWidth)).toBe(0);
      if(process.env.QUICKSCOUT_RESPONSIVE_EVIDENCE && [320,390,1440].includes(width)){
        const state = path === similarity ? 'evidence' : path === root+'/lab' ? 'scatter' : path.startsWith(root+'/comparison') ? 'comparison' : '';
        if(state) await page.screenshot({
          path:`${process.env.QUICKSCOUT_RESPONSIVE_EVIDENCE}/${width===1440?'desktop':width===390?'mobile':'320'}-${state}.png`,
          fullPage:true,
        });
      }
      if(path===similarity){
        if(width<768){
          const cards=page.getByRole('list',{name:'Feature evidence'});
          await expect(cards.getByRole('listitem')).toHaveCount(7);
          await expect(cards).toContainText('Reference N = 151');
          await expect(cards).toContainText('Reference N = 152');
        }else await expect(page.getByRole('table',{name:'Feature evidence'})).toBeVisible();
      }
    }
  });
}

test('checks WCAG A and AA rules on representative analytics states',async({page})=>{
  await page.setViewportSize({width:390,height:900});
  for(const path of [root+'/similarity',similarity,similarity+'&q=zzzz',root+'/lab',root+'/comparison?players=120353,11066',
    root+'/explorer?q=sterling',root+'/profile?player=11066&section=performance','/']){
    await page.goto(path);
    await expect(page.locator('#workspace-content main').first()).toBeVisible();
    const results=await new AxeBuilder({page}).include('#workspace-content').withTags([
      'wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa',
    ]).analyze();
    expect(results.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),path).toEqual([]);
  }
});
