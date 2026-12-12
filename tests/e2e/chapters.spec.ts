import { test, expect } from '@playwright/test';
import { questions } from '../../src/data/questions';
import typical from '../typical.json';

test.use({reducedMotion:'no-preference'});

test('正常动画下跨章回退、重载、改答和自动揭晓', async ({page,baseURL},info)=>{
  if(info.project.name==='mobile') await page.setViewportSize({width:320,height:568});
  const prefix=new URL(baseURL!).pathname.replace(/\/+$/,'') || '/';
  const draftKey='anime-soul:campus5-v1:'+prefix+':draft';
  const answers=Object.fromEntries(questions.map((q,i)=>[q.id,typical.raku.choices[i]]));
  await page.goto('./quiz/');
  await page.evaluate(({draftKey,answers})=>localStorage.setItem(draftKey,JSON.stringify({
    answers,nickname:'',index:6
  })),{draftKey,answers});
  await page.reload();
  const check=async (index:number)=>{
    await expect(page.locator('#question-title')).toHaveText(questions[index].title);
    await expect(page.locator('.chapter-banner')).toHaveAttribute('data-chapter', '0'+(questions[index].chapter+1));
    await expect(page.locator('input:checked')).toHaveValue(answers[questions[index].id]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  };
  for(const i of [6,12,18,24]) {
    if(i!==6) {
      await page.locator('.review-trigger').click();
      await page.locator('.review-grid button').nth(i).click();
    }
    await check(i);
    await page.locator('.question-nav button.primary').click();
    await check(i+1);
    await page.reload();
    await check(i+1);
    await page.locator('.question-nav button.secondary').click();
    await check(i);
    const opts=page.locator('.option');
    const initial=answers[questions[i].id].charCodeAt(0)-65;
    await opts.nth((initial+1)%4).click();
    await expect(page.locator('input:checked')).not.toHaveValue(answers[questions[i].id]);
    await opts.nth(initial).click();
    await check(i);
  }
  await page.locator('.review-trigger').click();
  await page.locator('.review-grid button').last().click();
  await check(31);
  await page.locator('.question-nav button.primary').click();
  const line=page.locator('.quiz-reveal');
  await expect(line).toHaveText('那些看似平凡的日常，悄悄拼成了独一无二的你。');
  await expect(line).toHaveCSS('animation-name','quiz-arrive');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await expect(page.locator('.result-hero h1')).toHaveText('一条乐');
  await expect(page.locator('.extra-card')).toHaveCount(2);
});
