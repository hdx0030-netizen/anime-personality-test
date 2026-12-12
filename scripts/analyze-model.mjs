import './register.mjs';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const { mainCharacters: roster, getCharacter } = await import('../src/data/characters.ts');
const { questions } = await import('../src/data/questions.ts');
const { matchCharacters, rankCharacters, scoreAnswers } = await import('../src/lib/scoring.ts');
const { project, bounds } = await import('../src/lib/traits.ts');
const { buildReport } = await import('../src/lib/report.ts');
const parse = name => JSON.parse(readFileSync('tests/'+name+'.json','utf8'));
const typical=parse('typical'), holdout=parse('holdout');
const groups = [
 'nukumizu hachiman ishigami', 'komari bocchi kosaki', 'kaguya yukino ram',
 'lemon kita chika', 'nijika yui emilia', 'rem marika', 'ryo frieren',
 'miyuki subaru taki himmel', 'fern miki', 'chitoge mitsuha'
];
const ids=roster.map(c=>c.id);
for(const data of [typical,holdout]){
  assert.deepEqual(Object.keys(data).sort(),[...ids].sort());
  assert.equal(new Set(Object.values(data).map(x=>x.choices||x)).size,32);
}
const seed=20261212;
let state=seed;
const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state;};
const ordered=[...roster].reverse();
const shuffled=[...roster];
for(let i=31;i>0;i--){
  const j=random()%(i+1);
  [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
}
const answerMap=s=>Object.fromEntries(questions.map((q,i)=>[q.id,s[i]]));
function verify(result) {
  assert.equal(result.extras.length,2);
  const matches=[result.main,...result.extras];
  assert.equal(new Set(matches.map(m=>getCharacter(m.characterId).work)).size,3);
  for(const m of matches) assert.ok(m.similarity>=0 && m.similarity<=100 && m.distance>=0 && m.distance<=100);
}
const hit=Object.fromEntries(ids.map(id=>[id,0]));
const run=s=>matchCharacters(project(s),s);
const rows=[];
let changes=0, kept=0, hold1=0, hold3=0;
for(const c of roster){
  const s=typical[c.id].choices;
  const t=holdout[c.id];
  const answers=answerMap(s);
  const scores=scoreAnswers(answers);
  const matches=run(s);
  verify(matches);
  assert.notEqual(s,c.pattern,c.id);
  assert.deepEqual(buildReport(answers),buildReport(answers));
  assert.deepEqual(buildReport(answers).main,matches.main);
  assert.deepEqual(matches,matchCharacters(scores,s,ordered));
  assert.deepEqual(matches,matchCharacters(scores,s,shuffled));
  assert.equal(matches.main.characterId,c.id,c.id);
  assert.equal(run(c.pattern).main.similarity,100);
  const ranked=rankCharacters(scores,roster,s);
  const otherWorks=new Set([c.work]);
  const expectedExtras=ranked.filter(m=>{
    const work=getCharacter(m.characterId).work;
    if(otherWorks.has(work))return false;
    otherWorks.add(work);
    return true;
  }).slice(0,2);
  assert.deepEqual(matches.extras,expectedExtras);
  const secondary=rankCharacters(project(t),roster,t);
  const place=secondary.findIndex(m=>m.characterId===c.id)+1;
  if(place===1)hold1++;
  if(place<=3)hold3++;
  let stable=0;
  for(let i=0;i<32;i++)for(const ch of 'ABCD'){
    if(s[i]===ch)continue;
    changes++;
    const altered=run(s.slice(0,i)+ch+s.slice(i+1));
    verify(altered);
    if(altered.main.characterId===c.id){kept++;stable++;}
  }
  rows.push({id:c.id,name:c.name,vector:Object.values(c.vector),similarity:matches.main.similarity,
    differences:[...s].filter((o,i)=>o!==c.pattern[i]).length,runner:getCharacter(ranked[1].characterId).name,extras:matches.extras.map(m=>getCharacter(m.characterId).name),margin:+(ranked[1].distance-ranked[0].distance).toFixed(2),stable,place,held:getCharacter(secondary[0].characterId).name});
}
for(const group of groups){
  const subset=group.split(' ').map(getCharacter);
  for(const c of subset){
    const s=typical[c.id].choices;
    assert.equal(rankCharacters(project(s),subset,s)[0].characterId,c.id);
  }
}
const extreme={};
for(const s of ['A','B','C','D','ABCD','DCBA'].map(x=>x.repeat(32/x.length))){
  const r=run(s);verify(r);
  extreme[s.slice(0,4)]=getCharacter(r.main.characterId).name;
}
let close=0, sum=0, min=100, max=0, flip=0;
const total=100000;
state=seed;
for(let i=0;i<total;i++){
  let s='';
  for(let j=0;j<32;j++)s+='ABCD'[random()>>>30];
  const scores=project(s);
  const matches=matchCharacters(scores,s);
  verify(matches);
  hit[matches.main.characterId]++;
  const sim=matches.main.similarity;
  min=Math.min(min,sim);max=Math.max(max,sim);sum+=sim;
  if(i<2000){
    assert.deepEqual(matches,matchCharacters(scores,s,shuffled));
    const ranked=rankCharacters(scores,roster,s);
    if(ranked[1].distance-ranked[0].distance<1) close++;
    const j=i%32;
    const next=s.slice(0,j)+'ABCD'[(s.charCodeAt(j)-64)%4]+s.slice(j+1);
    if(run(next).main.characterId!==matches.main.characterId)flip++;
  }
}
for(const c of roster)assert.ok(hit[c.id]>0,c.id);
const result={seed,total,hold1,hold3,kept,changes,flip,close,min,max,mean:sum/total,extreme,
  bounds:bounds.map(({key,weights,center,min,max,sd})=>({key,coverage:weights.filter(w=>new Set(w).size>1).length,min,center,max,sd})),
  rows:rows.map(r=>({...r,hits:hit[r.id]}))};
mkdirSync('.work',{recursive:true});
writeFileSync('.work/model.json',JSON.stringify(result,null,2));
console.log('32 calibrated paths, 10 groups, 6 extreme sequences, permutations and all cross-work checks passed.');
console.log(JSON.stringify({...result,rows:undefined,bounds:undefined}));
console.table(hit);
