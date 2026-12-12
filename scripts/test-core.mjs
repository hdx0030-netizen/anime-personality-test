// Dependency-free model verification, usable before npm install on Node >= 22.18.
import fs from 'node:fs';
import path from 'node:path';
import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const root=process.cwd();
const {questions,chapters}=await import('../src/data/questions.ts');
const {mainCharacters}=await import('../src/data/characters.ts');
const {dimensionKeys}=await import('../src/lib/model.ts');
const {scoreAnswers,rankCharacters,matchCharacters}=await import('../src/lib/scoring.ts');
const {buildReport}=await import('../src/lib/report.ts');
const answers=o=>Object.fromEntries(questions.map(q=>[q.id,o]));
test('32 distinct questions, five campus chapters, four choices',()=>{assert.equal(questions.length,32);assert.equal(chapters.length,5);assert.equal(new Set(questions.map(q=>q.title)).size,32);for(let i=0;i<5;i++)assert.equal(questions.filter(q=>q.chapter===i).length,[7,6,6,6,7][i]);for(const q of questions){assert.deepEqual(q.options.map(o=>o.id),['A','B','C','D']);assert.equal(new Set(q.options.map(o=>o.text)).size,4);}});
test('six dimensions have at least eight questions and both signs',()=>{for(const k of dimensionKeys){const covered=questions.filter(q=>new Set(q.options.map(o=>o.weights[k]??0)).size>1);assert.ok(covered.length>=8,`${k}: ${covered.length}`);const weights=covered.flatMap(q=>q.options.map(o=>o.weights[k]??0));assert.ok(Math.min(...weights)<0&&Math.max(...weights)>0);}});
test('32 main profiles in eight works, valid vectors and all artwork files',()=>{
 const works=new Set(mainCharacters.map(c=>c.work));
 assert.equal(works.size,8);
 for(const work of works)assert.equal(mainCharacters.filter(c=>c.work===work).length,4);
 assert.equal(mainCharacters.length,32);
 assert.equal(new Set(mainCharacters.map(c=>c.id)).size,32);
 for(const c of mainCharacters){
   assert.ok(dimensionKeys.every(k=>Number.isFinite(c.vector[k])&&c.vector[k]>=0&&c.vector[k]<=100));
   assert.ok(fs.existsSync(path.join(root,'public',c.image)),c.image);
 }
});
test('normalization reaches 0 and 100 for every dimension',()=>{for(const k of dimensionKeys){for(const sign of [-1,1]){const a=Object.fromEntries(questions.map(q=>[q.id,[...q.options].sort((a,b)=>sign*((b.weights[k]??0)-(a.weights[k]??0)))[0].id]));assert.equal(scoreAnswers(a)[k],sign===1?100:0);}}});
test('reject incomplete, invalid and excess answers',()=>{assert.throws(()=>scoreAnswers({}));assert.throws(()=>scoreAnswers({...answers('A'),q33:'A'}));assert.throws(()=>scoreAnswers({...answers('A'),q01:'Z'}));});
test('exact match is 100%, ties resolve by stable ID',()=>{const c=mainCharacters[0];assert.equal(rankCharacters(c.vector,[c])[0].similarity,100);assert.deepEqual(rankCharacters(c.vector,[{...c,id:'z'},{...c,id:'a'}]).map(m=>m.characterId),['a','z']);});
test('deterministic reports, one pool and two different external works',()=>{for(const o of ['A','B','C','D']){const a=answers(o);assert.deepEqual(buildReport(a),buildReport(a));const r=matchCharacters(scoreAnswers(a),o.repeat(32));assert.ok(mainCharacters.some(c=>c.id===r.main.characterId));const extras=r.extras.map(m=>mainCharacters.find(c=>c.id===m.characterId));assert.equal(extras.length,2);assert.ok(extras.every(e=>e && e.work!==mainCharacters.find(c=>c.id===r.main.characterId).work));assert.notEqual(extras[0].work,extras[1].work);}});
test('answer-dependent analysis, original endings 150–250 characters',()=>{const reports=['A','B','C','D'].map(o=>buildReport(answers(o)));assert.equal(new Set(reports.map(r=>r.ending.text)).size,4);assert.equal(new Set(reports.map(r=>JSON.stringify(r.emotions))).size,4);assert.ok(new Set(reports.map(r=>JSON.stringify(r.hidden))).size>1);for(const r of reports)assert.ok(r.ending.text.length>=150&&r.ending.text.length<=250,`length ${r.ending.text.length}`);});
test('400 varied answer sets remain valid',()=>{for(let i=0;i<400;i++){let seed=i+1;const a=Object.fromEntries(questions.map(q=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return[q.id,['A','B','C','D'][seed>>>30]];}));const r=buildReport(a);assert.ok(dimensionKeys.every(k=>r.scores[k]>=0&&r.scores[k]<=100));assert.ok(r.main.similarity>=0&&r.main.similarity<=100);}});
test('consistent preference profiles reach a broad range of characters',()=>{const found=new Set();for(let mask=0;mask<64;mask++){const preference=Object.fromEntries(dimensionKeys.map((k,i)=>[k,(mask&(1<<i))?1:-1]));const a=Object.fromEntries(questions.map(q=>[q.id,[...q.options].sort((a,b)=>dimensionKeys.reduce((n,k)=>n+preference[k]*((b.weights[k]??0)-(a.weights[k]??0)),0))[0].id]));found.add(buildReport(a).main.characterId);}assert.ok(found.size>=10,`${found.size} main characters reached`);});
