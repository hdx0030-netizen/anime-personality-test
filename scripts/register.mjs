import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL,fileURLToPath } from 'node:url';
import { registerHooks,stripTypeScriptTypes } from 'node:module';
const root=process.cwd();
registerHooks({resolve(specifier,context,nextResolve){if(specifier.startsWith('@/'))specifier=pathToFileURL(path.join(root,'src',specifier.slice(2))).href;if(specifier.startsWith('file:')||specifier.startsWith('./')||specifier.startsWith('../')){const url=new URL(specifier,context.parentURL);if(!path.extname(url.pathname)&&fs.existsSync(fileURLToPath(url)+'.ts'))return {url:url.href+'.ts',shortCircuit:true};}return nextResolve(specifier,context);},load(url,context,nextLoad){if(url.endsWith('.ts'))return {format:'module',source:stripTypeScriptTypes(fs.readFileSync(fileURLToPath(url),'utf8')),shortCircuit:true};return nextLoad(url,context);}});
