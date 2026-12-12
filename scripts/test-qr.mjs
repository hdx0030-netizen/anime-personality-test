// Local Chromium test, independent of the deployed bundle. No sample URLs or
// synthetic posters are written to public/, out/ or the screenshot directory.
import assert from 'node:assert/strict';
import path from 'node:path';
import { build } from 'esbuild';
import { chromium } from '@playwright/test';

const prefix = '/test-project';
const fixture = 'https://poster-test.invalid' + prefix + '/';
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route('**/*', async route => {
    const url = route.request().url();
    if (url === fixture) return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>QA</title>' });
    const filename = url.startsWith(fixture) && url.slice(fixture.length);
    if (!filename || !/^characters\/main\/[a-z0-9_-]+\.webp$/.test(filename)) return route.abort();
    return route.fulfill({ path: path.join('public', filename), contentType: 'image/webp' });
  });

  for (const href of ['', fixture]) {
    // Build the actual renderer in memory with the two different public settings.
    const bundle = await build({
      bundle: true, write: false, platform: 'browser', target: 'es2020',
      define: {
        'process.env.NEXT_PUBLIC_BASE_PATH': JSON.stringify(prefix),
        'process.env.NEXT_PUBLIC_SITE_URL': JSON.stringify(href),
      },
      stdin: {
        resolveDir: process.cwd(),
        contents: `
          import { renderShareCard } from './src/lib/share-card';
          import { mainCharacters } from './src/data/characters';
          import jsQR from 'jsqr';
          window.qa = { renderShareCard, mainCharacters, jsQR };`,
      },
    });
    await page.goto(fixture);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const count = await page.evaluate(async expected => {
      const { renderShareCard, mainCharacters, jsQR } = window.qa;
      const original = CanvasRenderingContext2D.prototype.fillText;
      for (const c of mainCharacters) {
        const fail = reason => { throw new Error(c.id + ' · ' + reason); };
        const strings = [];
        // Catch both accidental horizontal squeezing and labels outside the canvas,
        // accounting for the translated coordinate system inside the six-axis radar.
        CanvasRenderingContext2D.prototype.fillText = function (value, x, y, maxWidth) {
          const width = this.measureText(value).width;
          const origin = this.getTransform();
          const left = x + origin.e - (this.textAlign === 'center' ? width / 2 : this.textAlign === 'right' ? width : 0);
          if (width > maxWidth + 1 || left < 0 || left + width > 1080 || y + origin.f < 0 || y + origin.f > 1920) {
            fail('out-of-bounds label ' + value);
          }
          strings.push(value);
          return original.apply(this, arguments);
        };
        let blob;
        try {
          // Use each profile as a renderer fixture. Match reachability is tested separately.
          blob = await renderShareCard(
            { main: { characterId: c.id, similarity: 98.6 }, scores: c.vector },
            () => fail('missing portrait'), () => fail('QR generation failed'),
          );
        } finally {
          CanvasRenderingContext2D.prototype.fillText = original;
        }
        for (const label of [c.name, c.work, c.archetype, c.message, ...c.tags, '98.6%']) {
          if (!label || !strings.join('').includes(label)) fail('missing text ' + label);
        }
        const png = await createImageBitmap(blob);
        if (blob.type !== 'image/png' || png.width !== 1080 || png.height !== 1920) fail('invalid PNG');
        const crop = document.createElement('canvas');
        crop.width = crop.height = 226;
        const ctx = crop.getContext('2d');
        ctx.drawImage(png, -778, -1548);
        png.close();
        const { data } = ctx.getImageData(0, 0, crop.width, crop.height);
        const actual = jsQR(data, crop.width, crop.height)?.data || '';
        if (actual !== expected) fail('unexpected QR target ' + actual);
        if (strings.includes('扫码测一测') !== Boolean(expected)) fail('incorrect QR caption');
      }
      return mainCharacters.length;
    }, href);
    assert.equal(count, 32);
    console.log(`${count} PNGs verified in Chromium · ${href ? 'HTTPS QR decoded' : 'no QR without a URL'}`);
  }
} finally {
  await browser.close();
}
