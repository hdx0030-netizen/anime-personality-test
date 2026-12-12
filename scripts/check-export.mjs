import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';

const html = readFileSync('out/index.html','utf8');
const prefix = html.match(/(?:href|src)="([^"]*?)\/_next\/static\//)?.[1];
assert.equal(typeof prefix, 'string', 'No static Next.js assets found');
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').trim().replace(/\/+$/, '');
assert.equal(prefix, basePath, 'Incorrect export path');
for (const page of ['index','quiz/index','result/index','gallery/index','privacy/index','about/index','404']) {
  const file = 'out/' + page + '.html';
  const contents = readFileSync(file,'utf8');
  for (const [,url] of contents.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    assert.ok(url.startsWith(basePath+'/'), file+' bypasses prefix: '+url);
    const target = decodeURIComponent(url.slice(basePath.length).split(/[?#]/)[0]);
    assert.ok(existsSync(path.join('out',target, target.endsWith('/') ? 'index.html' : '')), file+' missing '+target);
  }
}
for (const dir of ['admin','api','supabase']) assert.ok(!existsSync('out/'+dir));
writeFileSync('out/site.json', JSON.stringify({basePath,siteUrl:process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') ? new URL(process.env.NEXT_PUBLIC_SITE_URL.trim()).origin + basePath + '/' : ''})+'\n');
writeFileSync('out/.nojekyll','');
for (let i = 1; i <= 5; i++) {
  const scene = '/chapters/0'+i+'.webp';
  assert.ok(readFileSync('public'+scene).equals(readFileSync('out'+scene)), 'Chapter image mismatch '+scene);
}


// Some Windows builds emit nested segment files, while next/link prefetch
// requests the period-delimited names. Keep both names on a plain file host.
for (const segment of ['about','gallery','privacy','quiz','result','_not-found']) {
  const stem = 'out/'+segment+'/__next.'+segment;
  const canonical = stem+'.__PAGE__.txt';
  const nested = stem+'/__PAGE__.txt';
  if (existsSync(nested) && !existsSync(canonical)) {
    writeFileSync(canonical,readFileSync(nested));
  }
  assert.ok(existsSync(canonical), 'Missing page data for '+segment);
}
console.log('Static export verified at ' + basePath + '/');
