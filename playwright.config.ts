import { defineConfig } from '@playwright/test';
import { readFileSync } from 'node:fs';

const { basePath } = JSON.parse(readFileSync('out/site.json', 'utf8'));
const baseURL = 'http://127.0.0.1:'+(process.env.PORT || 4175)+basePath+'/';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90000,
  workers: 2,
  use: { baseURL, browserName:'chromium', reducedMotion: 'reduce', locale:'zh-CN',
    screenshot:'only-on-failure', trace:'retain-on-failure' },
  globalSetup: './tests/static-server.mjs',
  projects:[
    {name:'desktop',use:{viewport:{width:1366,height:940}}},
    {name:'mobile',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}},
    {name:'tablet',use:{viewport:{width:768,height:1024},isMobile:true,hasTouch:true}},
  ],
});

