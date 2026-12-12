// CI checks only files intended for publication. No local originals or network required.
import './register.mjs';
import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const { allCharacters } = await import('../src/data/characters.ts');
const manifest = JSON.parse(fs.readFileSync('scripts/portrait-sources.json', 'utf8'));
const ids = new Set(allCharacters.map(c => c.id));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
assert.equal(ids.size, 32);
assert.equal(manifest.length, ids.size);
assert.equal(new Set(manifest.map(x => x.id)).size, ids.size);
assert.equal(new Set(allCharacters.map(c => c.work)).size, 8);
for (const folder of ['main', 'thumbs']) {
  const paths = fs.readdirSync('public/characters/' + folder).sort();
  assert.deepEqual(paths, Array.from(ids, id => id + '.webp').sort());
}

const pixelHashes = new Set();
let fullSize = 0;
let thumbnailSize = 0;
for (const c of allCharacters) {
  const record = manifest.find(a => a.id === c.id);
  assert.ok(record && record.name === c.name && record.work === c.work, c.id);
  assert.equal(c.image, '/characters/main/' + c.id + '.webp');
  assert.equal(record.web.path, 'public' + c.image);
  assert.equal(record.thumb.path, 'public/characters/thumbs/' + c.id + '.webp');
  assert.ok([record.sourcePage, record.imageUrl].every(url => new URL(url).protocol === 'https:'), c.id);
  for (const variant of [record.web, record.thumb]) {
    const bytes = fs.readFileSync(variant.path);
    assert.equal(bytes.length, variant.bytes);
    assert.equal(digest(bytes), variant.sha256, variant.path + ' changed. Review before publishing.');
    const image = sharp(bytes, {failOn: 'warning'});
    const meta = await image.metadata();
    assert.ok(meta.format === 'webp' && meta.hasAlpha, variant.path);
    assert.ok(meta.width === variant.width && meta.height === variant.height, variant.path);
    assert.equal(meta.width * 3, meta.height * 2);
    assert.ok(meta.height >= (variant === record.web ? 1024 : 360));
    const { data, info } = await image.raw().toBuffer({ resolveWithObject:true });
    assert.equal(info.channels, 4);
    let transparent = 0, solid = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 10) transparent++;
      if (data[i] > 245) solid++;
    }
    assert.ok(transparent > info.width * info.height * 0.02 && solid > info.width * info.height * 0.20,
      'Review alpha coverage of ' + variant.path);
    const hash = digest(data);
    assert.ok(!pixelHashes.has(hash), 'Duplicate decoded pixels: ' + variant.path);
    pixelHashes.add(hash);
  }
  fullSize += record.web.bytes;
  thumbnailSize += record.thumb.bytes;
}
console.log('32 portraits and 32 thumbnails verified. Distinct decoded pixels, transparent WebP, SHA-256, paths, works and IDs OK.');
console.log('Web portraits: ' + fullSize + ' bytes. Thumbnails: ' + thumbnailSize + ' bytes.');

const {chapters}=await import('../src/data/questions.ts');
assert.equal(chapters.length, 5);
let chapterSize=0;
for (const [i, chapter] of chapters.entries()) {
  assert.equal(chapter.image, '/chapters/0'+(i+1)+'.webp');
  const bytes=fs.readFileSync('public'+chapter.image);
  const image=sharp(bytes, {failOn:'warning'});
  const {width,height,format}=await image.metadata();
  assert.deepEqual([width,height,format],[1280,427,'webp']);
  const hash=digest(await image.raw().toBuffer());
  assert.ok(!pixelHashes.has(hash),chapter.image);
  pixelHashes.add(hash);
  chapterSize+=bytes.length;
}
console.log('5 distinct chapter scenes decoded, '+chapterSize+' bytes.');
