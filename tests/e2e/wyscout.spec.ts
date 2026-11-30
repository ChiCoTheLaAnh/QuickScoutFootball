import {expect,test} from './browser-checks';
import artifact from '../../research/wyscout2017/release/wyscout-salah-2017-18.v1.json';

for(const width of [1440,768,390]){
  test('Wyscout study and separate simulation at '+width,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto('/dashboard/recruitment');
    const buttons=page.locator('aside .list button');
    const named=buttons.locator('b');
    const candidates=artifact.profiles.filter(p=>p.ranks);
    for(const method of ['npg','attack','cosine','euclidean','category'] as const){
      await page.getByLabel('Rank by').selectOption(method);
      const sorted=[...candidates].sort((a,b)=>a.ranks![method]-b.ranks![method]||a.id-b.id);
      await expect(named).toHaveText([...sorted.map(p=>p.name),'R. Sterling']);
      await expect(buttons.locator(':scope > span:first-child')).toHaveText([...sorted.map(p=>String(p.ranks![method])),'—']);
      await page.getByRole('button',{name:'Reverse order'}).click();
      const reversed=sorted.sort((a,b)=>b.ranks![method]-a.ranks![method]||a.id-b.id);
      await expect(named).toHaveText([...reversed.map(p=>p.name),'R. Sterling']);
    }
    await page.getByRole('searchbox').fill('Real Madrid');
    await buttons.filter({hasText:'Cristiano Ronaldo'}).click();
    const player=artifact.profiles.find(p=>p.name==='Cristiano Ronaldo')!;
    await expect(page.getByText(player.videoQuestion!)).toBeVisible();
    await page.getByRole('tab',{name:'Statistical Profile'}).click();
    for(const m of artifact.metrics){
      const k=m.key as keyof typeof player.values;
      const row=page.getByRole('row').filter({has:page.getByRole('cell',{name:player.values[k]!.toFixed(2)+' '+m.unit,exact:true})});
      await expect(row.filter({hasText:m.label})).toBeVisible();
    }
    await page.getByRole('tab',{name:'Comparison'}).click();
    await expect(page.getByRole('img',{name:/six dimensions/i})).toBeVisible();
    await page.getByLabel('Compare with').selectOption({label:'Neymar'});
    const comparison = page.getByRole('tabpanel').getByRole('table');
    const comparator = artifact.profiles.find(p=>p.name==='Neymar')!;
    await expect(comparison.getByRole('columnheader',{name:'Neymar'})).toBeVisible();
    for(const metric of artifact.metrics){
      const key = metric.key as keyof typeof player.values;
      const row = comparison.getByRole('row').filter({hasText:metric.label});
      await expect(row).toContainText(player.values[key]!.toFixed(2));
      await expect(row).toContainText(comparator.values[key]!.toFixed(2));
    }
    await expect(comparison.getByRole('columnheader',{name:'Squared distance term'})).toHaveCount(0);
    await page.getByLabel('Compare with').selectOption({label:'R. Sterling'});
    const withheld = comparison.getByRole('row').filter({hasText:'Non-penalty goals'});
    await expect(withheld.getByRole('cell',{name:'Unavailable',exact:true})).toHaveCount(2);
    await page.getByRole('link',{name:'Methods',exact:true}).click();
    await page.getByText('All 27 robustness comparisons').click();
    await expect(page.getByRole('rowheader',{name:'Salah 2907 minutes'})).toBeVisible();
    await page.getByRole('button',{name:/Back to shortlist/}).click();
    await expect(page.getByRole('searchbox')).toHaveValue('Real Madrid');
    await page.getByRole('searchbox').fill('Sterling');
    await buttons.first().click();
    await page.getByRole('tab',{name:'Statistical Profile'}).click();
    await expect(page.getByRole('row').filter({hasText:'Non-penalty goals'})).toContainText('Unavailable');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.getByRole('link',{name:/V3 simulation/}).click();
    await expect(page.getByText('Synthetic demo',{exact:true})).toBeVisible();
    await page.getByRole('link',{name:/Real-world Salah study/}).click();
    await expect(page.getByText('Retrospective similarity study · Wyscout')).toBeVisible();
  });
}

test('browser Back restores the filtered shortlist and keyboard focus', async ({page}) => {
  await page.setViewportSize({width:390,height:900});
  await page.goto('/dashboard/recruitment');
  const search = page.getByRole('searchbox');
  await search.fill('Real Madrid');
  const player = page.locator('aside .list button').filter({hasText:'Cristiano Ronaldo'});
  await player.press('Enter');
  await expect(page.getByRole('heading',{name:'Cristiano Ronaldo'})).toBeFocused();
  await page.goBack();
  await expect(search).toHaveValue('Real Madrid');
  await expect(player).toBeFocused();
  await search.fill('no such club or player');
  await expect(page.getByText('No matching players.')).toBeVisible();
});
