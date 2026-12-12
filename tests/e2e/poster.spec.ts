import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { getCharacter } from '../../src/data/characters';
import { questions } from '../../src/data/questions';
import { buildReport } from '../../src/lib/report';
import typical from '../typical.json';

// Only answer IDs enter browser storage. Both the test and the page score them independently.
const choices = typical.raku.choices;
const answers = Object.fromEntries(questions.map((q, i) => [
  q.id, q.options.find(option => option.id === choices[i])!.id,
]));
const report = buildReport(answers);
const raku = getCharacter(report.main.characterId);

async function openResult(page: Page, baseURL: string) {
  const prefix = decodeURI(new URL(baseURL).pathname).replace(/\/+$/, '') || '/';
  const key = `anime-soul:campus5-v1:${prefix}:result`;
  const value = JSON.stringify({ nickname: '海报验收', answers, completedAt: new Date().toISOString() });
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), { key, value });
  await page.goto('./result/');
  await expect(page.locator('.result-hero h1')).toHaveText('一条乐');
  await expect(page.locator('.result-hero .work-name')).toHaveText('《伪恋》 · '+raku.archetype);
  await expect(page.locator('.match-number')).toContainText(`${report.main.similarity}%`);
}

async function downloadCard(page: Page) {
  await page.getByRole('button', { name: '生成我的动漫人格卡' }).click();
  await expect(page.locator('.share-preview')).toBeVisible();
  const waiting = page.waitForEvent('download');
  await page.getByRole('link', { name: '保存 PNG' }).click();
  const download = await waiting;
  expect(download.suggestedFilename()).toMatch(/一条乐\.png$/);
  const file = await download.path();
  expect(await sharp(file).metadata()).toMatchObject({ format: 'png', width: 1080, height: 1920 });
  return file;
}

test('一条乐与两名跨番角色匹配，下载的高清海报包含原立绘像素', async ({ page, baseURL }) => {
  expect(questions).toHaveLength(32);
  expect(raku.id).toBe('raku');
  expect(report.extras).toHaveLength(2);
  expect(new Set([report.main,...report.extras].map(m=>getCharacter(m.characterId).work)).size).toBe(3);
  await openResult(page, baseURL!);
  await expect(page.locator('.extra-card')).toHaveCount(2);
  for (const [index, match] of [report.main, ...report.extras].entries()) {
    const c = getCharacter(match.characterId);
    const item = index === 0 ? page.locator('.result-hero') : page.locator('.extra-card').nth(index - 1);
    await expect(item).toContainText(c.name);
    await expect(item).toContainText(c.work);
    await expect(item).toContainText(`${match.similarity}%`);
    const image = item.locator(`[data-character-id="${c.id}"] img`);
    await image.scrollIntoViewIfNeeded();
    await expect(image).toBeVisible();
    await expect(image).toHaveCSS('object-fit', 'contain');
    await expect(image).toHaveAttribute('src', decodeURI(new URL('.' + c.image, baseURL).pathname));
    await image.evaluate(el => (el as HTMLImageElement).decode());
    expect(await image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }

  const file = await downloadCard(page);
  const original = await sharp(path.join('public', raku.image))
    .resize(820, 860, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = original.info;
  const pixels = await sharp(file).extract({
    left: Math.round(540 - width / 2), top: Math.round(675 - height / 2), width, height,
  }).ensureAlpha().raw().toBuffer();

  // Ignore transparent pixels, where the printed paper colour is meant to show through.
  // Small differences at the contours are expected from Canvas vs libvips resampling.
  let opaque = 0;
  let matching = 0;
  for (let i = 0; i < original.data.length; i += 4) {
    if (original.data[i + 3] < 245) continue;
    opaque++;
    const error = [0, 1, 2].reduce((sum, ch) => sum + Math.abs(original.data[i + ch] - pixels[i + ch]), 0);
    if (error < 75) matching++;
  }
  expect(opaque).toBeGreaterThan(5000);
  expect(matching / opaque).toBeGreaterThan(.95);
});

test('模拟立绘文件损坏，页面与分享卡明确标示缺图且仍可导出', async ({ page, baseURL }) => {
  await page.route('**' + raku.image, route =>
    route.fulfill({ status: 200, contentType: 'image/webp', body: 'invalid image' }));
  await openResult(page, baseURL!);
  await expect(page.locator('.result-hero .portrait')).toHaveAttribute('data-portrait-state', 'missing');
  await expect(page.locator('.result-hero .portrait')).toContainText('立绘待补充');
  await expect(page.locator('.result-hero .portrait img')).toHaveCount(0);
  const file = await downloadCard(page);
  await expect(page.getByText('立绘暂不可用，卡片已标明。', { exact: false })).toBeVisible();
  const label = await sharp(file).extract({ left: 360, top: 700, width: 360, height: 60 }).greyscale().raw().toBuffer();
  expect(label.filter(pixel => pixel < 140).length).toBeGreaterThan(250);
});
