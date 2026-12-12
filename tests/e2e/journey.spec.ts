import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { getCharacter, allCharacters } from '../../src/data/characters';
import { buildReport } from '../../src/lib/report';
import { instructions, subtitle } from '../../src/data/campus-text';
import { chapters, questions } from '../../src/data/questions';

import typical from '../typical.json';

const choices = typical.raku.choices;
const site = JSON.parse(readFileSync('out/site.json','utf8')) as {basePath:string;siteUrl?:string};
const configured = site.siteUrl ?? process.env.NEXT_PUBLIC_SITE_URL?.trim();
const expectedHome = configured ? new URL(configured).origin + site.basePath + '/' : undefined;
const button = (page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const link = (page:Page,name:string)=>page.getByRole('link',{name,exact:true}).first();
const directory=(info:TestInfo)=>'screenshots/'+info.project.name;

function listen(page:Page,base:string){
  const errors:string[]=[];
  page.on('pageerror', e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status());});
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  page.on('request',r=>{
    if(!['GET','HEAD'].includes(r.method())||(!r.url().startsWith(base)&&/^https?:/.test(r.url()))) errors.push(r.method()+' '+r.url());
  });
  return errors;
}
async function fit(page: Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
}
async function capture(page:Page, info:TestInfo, name:string, fullPage=false){
  await fit(page);
  const dir=directory(info);
  mkdirSync(dir,{recursive:true});
  await page.screenshot({path:dir+'/'+name+'.png', fullPage, animations:'disabled'});
}
async function finish(page:Page, seq:string, info?:TestInfo){
  for(let i=0;i<32;i++){
    const card=page.locator('.question-card');
    await expect(card).toHaveAttribute('data-question-id',questions[i].id);
    await card.locator('.option').nth('ABCD'.indexOf(seq[i])).click();
    if (info) {
      const question=questions[i];
      const chapter=chapters[question.chapter];
      await expect(page.locator('.chapter-banner')).toHaveAttribute('data-chapter',chapter.symbol);
      await expect(page.locator('.chapter-name strong')).toHaveText(chapter.title);
      await expect(page.locator('#question-title')).toHaveText(question.title);
      await expect(card.locator('.question-scene')).toHaveText(question.scene);
      await expect(card.locator('.option span:nth-of-type(2)')).toHaveText(question.options.map(o=>o.text));
      await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow',String(i+1));
      if (i+1===chapter.start) {
        const banner=page.locator('.chapter-banner img');
        await banner.evaluate(el=>(el as HTMLImageElement).decode());
        await expect(banner).toHaveAttribute('src',new RegExp(chapter.image+"$"));
        await expect(page.locator('.progress-track > i')).toHaveCount(5);
        await capture(page,info,'chapter-'+chapter.symbol,true);
        if(i===0) await capture(page,info,'02-quiz',true);
      }
    }
    await fit(page);
    await button(page,i===31?'遇见我的角色':'下一题').click();
  }
  await expect(page.locator('.quiz-reveal')).toHaveText('那些看似平凡的日常，悄悄拼成了独一无二的你。');
  if (info) await capture(page,info,'chapter-finale',true);
  else await button(page,'查看匹配结果').click();
  await expect(page).toHaveURL(/\/result\/$/);
  const report=buildReport(Object.fromEntries(questions.map((q,i)=>[q.id,q.options.find(o=>o.id===seq[i])!.id])));
  await expect(page.locator('.result-hero h1')).toHaveText(getCharacter(report.main.characterId).name);
  await expect(page.locator('.match-number')).toContainText(String(report.main.similarity));
  await expect(page.locator('.dimension-list .dimension-track')).toHaveCount(6);
  await expect(page.locator('.radar')).toBeVisible();
  await expect(page.locator('.report-grid .insight').first()).toBeVisible();
  expect((await page.locator('.ending-text').innerText()).length).toBeGreaterThanOrEqual(150);
  await expect(page.locator('.extra-card')).toHaveCount(2);
  expect(new Set([report.main,...report.extras].map(m=>getCharacter(m.characterId).work)).size).toBe(3);
  for (const [i,match] of [report.main,...report.extras].entries()){
    const c=getCharacter(match.characterId);
    const portrait=page.locator('.portrait[data-character-id="'+c.id+'"] img');
    await portrait.scrollIntoViewIfNeeded();
    await portrait.evaluate(img=>(img as HTMLImageElement).decode());
    await expect(portrait).toHaveCSS('object-fit','contain');
    if(i>0)await expect(page.locator('.extra-card h3').nth(i-1)).toHaveText(c.name);
  }
  await page.evaluate(()=>scrollTo(0,0));
  await fit(page);
  return report.main.characterId;
}

test('首页、交互式32题、跨页恢复、人物和PNG、重新测试与本机清理',async({page,baseURL,context},info)=>{
  const errors=listen(page,baseURL!);
  await page.goto('./',{waitUntil:'networkidle'});
  await expect(page.locator('h1')).toContainText('动漫人物');
  await expect(page.locator('.cast-list a')).toHaveCount(8);
  await expect(page.locator('.hero-body')).toContainText('32 种角色人格');
  await page.locator('.cover .portrait img').evaluate(img=>(img as HTMLImageElement).decode());
  await capture(page,info,'01-home',true);
  await button(page,'下一位封面角色').click();
  await expect(page.locator('.cover-name')).toContainText('一条乐');
  await link(page,'开始测试').click();
  await expect(page.locator('#prologue-title')).toHaveText(subtitle);
  await expect(page.locator('.quiz-instructions')).toHaveText(instructions);
  await expect(page.locator('.quiz-index li')).toHaveCount(5);
  await capture(page,info,'chapter-prologue',true);
  await page.locator('#nickname').fill('夏日旅人');
  await button(page,'开始答题').click();
  await expect(button(page,'上一题')).toBeDisabled();
  await expect(button(page,'下一题')).toBeDisabled();
  // Deliberately revise the first answer before completing the representative case.
  const initialChoice = choices[0]==='A' ? 1 : 0;
  await page.locator('.option').nth(initialChoice).click();
  await button(page,'下一题').click();
  await page.reload();
  await expect(page.locator('.resume-note')).toBeVisible();
  await button(page,'上一题').click();
  await expect(page.getByRole('radio').nth(initialChoice)).toBeChecked();
  const id=await finish(page,choices,info);
  expect(id).toBe('raku');
  await capture(page,info,'03-result');
  await capture(page,info,'03-report',true);
  await page.reload();
  await expect(page.locator('.result-hero h1')).toHaveText('一条乐');
  await button(page,'生成我的动漫人格卡').click();
  const preview=page.locator('.share-preview');
  await preview.evaluate(img=>(img as HTMLImageElement).decode());
  await preview.scrollIntoViewIfNeeded();
  await capture(page,info,'06-share-preview');
  const [file]=await Promise.all([page.waitForEvent('download'),link(page,'保存 PNG').click()]);
  await file.saveAs(directory(info)+'/07-share.png');
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await button(page,'复制测试链接').click();
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(expectedHome || baseURL);
  await page.evaluate(()=>Object.defineProperty(navigator, 'share', {value:undefined,configurable:true}));
  await button(page,'系统分享').click();
  await expect(page.getByText(/此浏览器不支持图片分享/)).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(expectedHome || baseURL);
  await link(page,'重新测试').click();
  await expect(button(page,'开始答题')).toBeVisible();
  await button(page,'开始答题').click();
  expect(await finish(page,'D'.repeat(32))).not.toBe(id);
  await link(page,'本机数据').click();
  page.once('dialog',d=>d.accept());
  await button(page,'清除进度和结果').click();
  await expect(page.getByRole('status')).toContainText('已清除');
  await page.goto('./result/');
  await expect(page.locator('.result-hero')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('8 部作品 32 张图鉴缩略图、独立档案、筛选及键盘',async({page,baseURL},info)=>{
  const errors=listen(page,baseURL!);
  await page.goto('./gallery/');
  await expect(page.locator('.work-group')).toHaveCount(8);
  await expect(page.locator('.entry')).toHaveCount(32);
  for(const work of new Set(allCharacters.map(c=>c.work))){
    const group=page.getByRole('region',{name:work,exact:true});
    await expect(group.locator('.entry')).toHaveCount(4);
  }
  await page.locator('.entry img').evaluateAll(async images=>Promise.all(images.map(img=>{
    (img as HTMLImageElement).loading='eager';return (img as HTMLImageElement).decode();
  })));
  await capture(page,info,'04-gallery');
  for(const c of allCharacters){
    const src=await page.locator('.entry [data-character-id="'+c.id+'"] img').getAttribute('src');
    expect(src).toBe(new URL(baseURL!).pathname+'characters/thumbs/'+c.id+'.webp');
  }
  await page.getByLabel('筛选作品').selectOption({label:'伪恋'});
  await expect(page.locator('.entry')).toHaveCount(4);
  await page.getByLabel('搜索角色').fill('一条');
  await page.locator('.entry').click();
  await expect(page.locator('dialog')).toBeVisible();
  await expect(page.locator('.profile-stat')).toHaveCount(6);
  await expect(page.locator('.profile-type')).toContainText(getCharacter('raku').archetype);
  await expect(page.locator('.profile-title [lang="ja"]')).toHaveText(getCharacter('raku').japanese);
  await expect(page.locator('.profile-notes details')).toHaveCount(3);
  await page.locator('.profile-notes summary').first().click();
  await expect(page.locator('.profile-notes dd').first()).toHaveText(getCharacter('raku').motivation);
  await expect(button(page,'下一位')).toBeDisabled();
  await page.reload();
  await expect(page.locator('#profile-name')).toHaveText('一条乐');
  await page.locator('dialog img').evaluate(img=>(img as HTMLImageElement).decode());
  await capture(page,info,'05-profile');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#profile-name')).toHaveText('后藤一里');
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).not.toBeVisible();
  await page.getByLabel('筛选作品').selectOption({label:'你的名字。'});
  await expect(page.locator('.entry')).toHaveCount(4);
  await page.getByLabel('搜索角色').fill(getCharacter('mitsuha').japanese);
  await expect(page.locator('.entry')).toHaveCount(1);
  await expect(page.locator('.entry')).toContainText('宫水三叶');
  await page.getByLabel('搜索角色').fill('没有这个名字');
  await expect(page.locator('.empty-album')).toBeVisible();
  await button(page,'清空筛选').click();
  await expect(page.locator('.entry')).toHaveCount(32);
  await link(page,'关于测试').click();
  await expect(page.locator('h1')).toHaveText('为什么会遇见这个角色？');
  expect(errors).toEqual([]);
});

test('静态服务下全部32张主图解码并核对尺寸，旧后台和API未发布',async({page,baseURL,request})=>{
  await page.goto('./gallery/');
  const urls=allCharacters.map(c=>new URL(c.image.slice(1),baseURL).href);
  const dims=await page.evaluate(async urls=>Promise.all(urls.map(async url=>{
    const img=new Image();img.src=url;await img.decode();return [img.naturalWidth,img.naturalHeight];
  })),urls);
  expect(dims.filter(([w,h])=>w>0 && h>=260)).toHaveLength(32);
  for(const url of ['./admin/','./api/quiz/','./api/results/']) expect((await request.get(url)).status()).toBe(404);
});

test('本机存储禁用时仍可走完测试',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
  await page.goto('./quiz/');
  await button(page,'开始答题').click();
  await expect(page.locator('.quiz-warning')).toBeVisible();
  await finish(page,choices);
});



test('关闭标签后从首页恢复，支持键盘作答和图鉴直达',async({page,context})=>{
  await page.goto('./quiz/');
  await button(page,'开始答题').click();
  const option=page.getByRole('radio').first();
  await option.focus();
  await page.keyboard.press('Space');
  await expect(option).toBeChecked();
  await button(page,'下一题').click();
  await expect(page.locator('.question-card')).toHaveAttribute('data-question-id','q02');
  await page.close();
  const reopened=await context.newPage();
  await reopened.goto('./');
  await link(reopened,'继续第 2 题').click();
  await expect(reopened.locator('.question-card')).toHaveAttribute('data-question-id','q02');
  await reopened.goto('./');
  await reopened.locator('.cast-list a').first().click();
  await expect(reopened.locator('#profile-name')).toHaveText('温水和彦');
  await reopened.close();
});

test('题号复核仅允许已答题和首道未答题，修改、刷新、重新开始',async({page,baseURL})=>{
  const errors=listen(page,baseURL!);
  await page.goto('./quiz/');
  await button(page,'开始答题').click();
  const trigger=page.locator('.review-trigger');
  const review=page.locator('dialog.answer-map');
  const steps=review.locator('.review-grid button');
  await trigger.click();
  await expect(review).toBeVisible();
  await expect(steps).toHaveCount(32);
  await expect(steps.first()).toBeEnabled();
  await expect(review.locator('button:disabled')).toHaveCount(31);
  await page.keyboard.press('Escape');
  await expect(review).not.toBeVisible();
  for(let i=0;i<8;i++){
    await page.locator('.option').nth(i%4).click();
    await button(page,'下一题').click();
  }
  const card=page.locator('.question-card');
  await expect(card).toHaveAttribute('data-question-id','q09');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','8');
  await trigger.click();
  await expect(review.locator('button:disabled')).toHaveCount(23);
  await expect(steps.nth(8)).toHaveAttribute('aria-current','step');
  await expect(steps.nth(9)).toBeDisabled();
  await expect(steps.last()).toBeDisabled();
  await fit(page);
  await steps.nth(3).click();
  await expect(card).toHaveAttribute('data-question-id','q04');
  await expect(page.getByRole('radio').nth(3)).toBeChecked();
  await page.locator('.option').first().click();
  await page.reload();
  await expect(page.locator('.resume-note')).toBeVisible();
  await expect(card).toHaveAttribute('data-question-id','q04');
  await expect(page.getByRole('radio').first()).toBeChecked();
  await trigger.click();
  await steps.nth(8).click();
  await expect(card).toHaveAttribute('data-question-id','q09');
  await expect(button(page,'下一题')).toBeDisabled();
  const restart=button(page,'清除进度重新开始');
  page.once('dialog', d=>d.dismiss());
  await restart.click();
  await expect(card).toHaveAttribute('data-question-id','q09');
  page.once('dialog', d=>d.accept());
  await restart.click();
  await expect(button(page,'开始答题')).toBeVisible();
  await page.reload();
  await button(page,'开始答题').click();
  await expect(card).toHaveAttribute('data-question-id','q01');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','0');
  expect(errors).toEqual([]);
});
