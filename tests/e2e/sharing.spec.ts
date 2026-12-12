import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import typical from '../typical.json';
import { questions } from '../../src/data/questions';

test('首页只加载当期大图，其他人物按需切换',async({page})=>{
  const art = new Set<string>();
  page.on('request',req=>{if(req.url().includes('/characters/main/'))art.add(req.url().split('/').pop()!);});
  await page.goto('./',{waitUntil:'networkidle'});
  await page.locator('.cover-art .portrait img').evaluate(el=>(el as HTMLImageElement).decode());
  expect([...art]).toEqual(['yanami.webp']);
  const next=page.getByRole('button',{name:'下一位封面角色'});
  await next.focus();
  await next.press('ArrowRight');
  await expect(page.locator('.cover-name')).toContainText('一条乐');
  await page.locator('.cover-art .portrait img').evaluate(el=>(el as HTMLImageElement).decode());
  expect([...art]).toEqual(['yanami.webp','raku.webp']);
});

test('模拟系统图片分享与拒绝剪贴板的降级路径',async({page,baseURL})=>{
  const {siteUrl}=JSON.parse(readFileSync('out/site.json','utf8'));
  const base=new URL(baseURL!).pathname.replace(/\/+$/,'') || '/';
  const key='anime-soul:campus5-v1:'+base+':result';
  const answers=Object.fromEntries(questions.map((q,i)=>[q.id,typical.mitsuha.choices[i]]));
  await page.addInitScript(({key,answers})=>{
    localStorage.setItem(key,JSON.stringify({nickname:'不会印在海报',answers,completedAt:new Date().toISOString()}));
    Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});
    Object.defineProperty(navigator,'share',{configurable:true,value: async ({files}: ShareData)=>{
      const card=files![0];
      document.body.dataset.shared=[card.name,card.type,card.size>50000].join(',');
    }});
  },{key,answers});
  await page.goto('./result/');
  await expect(page.locator('h1')).toHaveText('宫水三叶');
  await page.getByRole('button',{name:'生成我的动漫人格卡'}).click();
  const system=page.getByRole('button',{name:'系统分享'});
  await system.click();
  await expect(page.locator('body')).toHaveAttribute('data-shared',/宫水三叶\.png,image\/png,true$/);
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'share',{value:()=>Promise.reject(new Error('sharing denied'))});
    Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('denied'))}});
  });
  await system.click();
  await expect(page.getByLabel('测试首页链接')).toHaveValue(siteUrl || baseURL!);
});
