import { expect, test } from '@playwright/test';
import { allCharacters, getCharacter } from '../../src/data/characters';
import { questions } from '../../src/data/questions';
import { buildReport } from '../../src/lib/report';
import typical from '../typical.json';

test('32 种答卷逐一恢复结果，核对主题、两位跨番角色、渲染与内容宽度', async ({page,baseURL})=>{
  test.setTimeout(180000);
  const errors:string[]=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  page.on('response',response=>{if(response.status()>=400)errors.push(response.url());});
  const prefix=new URL(baseURL!).pathname.replace(/\/+$/,'') || '/';
  const key='anime-soul:campus5-v1:'+prefix+':result';
  await page.goto('./result/');
  const paths=typical as Record<string,{choices:string}>;
  for(const c of allCharacters) {
    const answers=Object.fromEntries(questions.map((q,i)=>[q.id,q.options.find(o=>o.id===paths[c.id].choices[i])!.id]));
    const report=buildReport(answers);
    expect(report.main.characterId).toBe(c.id);
    await page.evaluate(({key,answers})=>localStorage.setItem(key,JSON.stringify({
      answers,nickname:'',completedAt:new Date().toISOString()
    })),{key,answers});
    await page.reload({waitUntil:'domcontentloaded'});
    await expect(page.locator('.result-hero h1')).toHaveText(c.name);
    await expect(page.locator('.work-name')).toContainText(c.archetype);
    expect(await page.locator('.result-book').evaluate(el=>[...['--role','--tint']].map(v=>getComputedStyle(el).getPropertyValue(v).trim()))).toEqual([c.color,c.accent]);
    await expect(page.locator('svg.radar')).toBeVisible();
    await expect(page.locator('.dimension-track')).toHaveCount(6);
    await expect(page.locator('.match-reasons')).toContainText(report.reasons[0]);
    for(const [i,match] of [report.main,...report.extras].entries()) {
      const role=getCharacter(match.characterId);
      const container=i? page.locator('.extra-card').nth(i-1):page.locator('.result-hero');
      await expect(container).toContainText(role.name);
      await expect(container).toContainText(role.work);
      const image=container.locator('[data-character-id="'+role.id+'"] img');
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveCSS('object-fit','contain');
      expect(await image.evaluate(async node=>{
        const img=node as HTMLImageElement;
        await img.decode();
        return img.naturalHeight===1152 && img.naturalWidth===768 && img.height>0 && img.width>0;
      })).toBe(true);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),c.id).toBeLessThanOrEqual(1);
  }
  expect(errors).toEqual([]);
});
