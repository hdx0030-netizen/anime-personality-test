import { describe,it,expect } from 'vitest';
import { questions,chapters } from '@/data/questions';
import { mainCharacters } from '@/data/characters';
import { dimensionKeys,type Answers,type OptionId } from '@/lib/model';
import { scoreAnswers,rankCharacters,matchCharacters } from '@/lib/scoring';
import { buildReport } from '@/lib/report';

const answers=(option:OptionId):Answers=>Object.fromEntries(questions.map(q=>[q.id,option]));
describe('题库及角色数据',()=>{
 it('32道校园题目，五章各7、6、6、6、7题，所有选项完整',()=>{expect(questions).toHaveLength(32);expect(chapters).toHaveLength(5);expect(new Set(questions.map(q=>q.title)).size).toBe(32);for(let i=0;i<5;i++)expect(questions.filter(q=>q.chapter===i)).toHaveLength([7,6,6,6,7][i]);for(const q of questions){expect(q.options.map(o=>o.id)).toEqual(['A','B','C','D']);expect(new Set(q.options.map(o=>o.text)).size).toBe(4);expect(q.options.every(o=>o.text.length>4)).toBe(true);}});
 it('六个维度均有足够覆盖、正负映射',()=>{for(const key of dimensionKeys){const relevant=questions.filter(q=>new Set(q.options.map(o=>o.weights[key]??0)).size>1);expect(relevant.length).toBeGreaterThanOrEqual(8);const weights=relevant.flatMap(q=>q.options.map(o=>o.weights[key]??0));expect(Math.min(...weights)).toBeLessThan(0);expect(Math.max(...weights)).toBeGreaterThan(0);}});
 it('32人同池、八部作品、ID唯一且向量合法',()=>{
   expect(mainCharacters).toHaveLength(32);
   const works=new Set(mainCharacters.map(c=>c.work));
   expect(works.size).toBe(8);
   for (const work of works) expect(mainCharacters.filter(c=>c.work===work)).toHaveLength(4);
   expect(new Set(mainCharacters.map(c=>c.id)).size).toBe(32);
   for(const c of mainCharacters) {
     for(const k of dimensionKeys){expect(c.vector[k]).toBeGreaterThanOrEqual(0);expect(c.vector[k]).toBeLessThanOrEqual(100);}
     expect(c.image).toEqual('/characters/main/'+c.id+'.webp');
     expect(c.tags).toHaveLength(3);
     for(const [k,v] of Object.entries(c)) if(typeof v==='string')expect(v.trim(),c.id+k).not.toBe('');
   }
 });
});
describe('评分和角色匹配',()=>{
 it('每维可达端点为0和100，不受题量影响',()=>{for(const key of dimensionKeys){const low=Object.fromEntries(questions.map(q=>[q.id,[...q.options].sort((a,b)=>(a.weights[key]??0)-(b.weights[key]??0))[0].id]));const high=Object.fromEntries(questions.map(q=>[q.id,[...q.options].sort((a,b)=>(b.weights[key]??0)-(a.weights[key]??0))[0].id]));expect(scoreAnswers(low)[key]).toBe(0);expect(scoreAnswers(high)[key]).toBe(100);}});
 it('拒绝缺题、额外题与非法选项',()=>{expect(()=>scoreAnswers({})).toThrow();expect(()=>scoreAnswers({...answers('A'),q33:'A'})).toThrow();expect(()=>scoreAnswers({...answers('A'),q01:'Z' as OptionId})).toThrow();});
 it('角色自身向量匹配100%，同分按ID稳定排序',()=>{const c=mainCharacters[0];expect(rankCharacters(c.vector,[c])[0].similarity).toBe(100);const tied=[{...c,id:'z'},{...c,id:'a'}];expect(rankCharacters(c.vector,tied).map(m=>m.characterId)).toEqual(['a','z']);});
 it('同答案完全可复现；主匹配和两名跨番角色来自不同作品',()=>{for(const o of ['A','B','C','D'] as const){const a=answers(o);expect(buildReport(a)).toEqual(buildReport(a));const r=matchCharacters(scoreAnswers(a),o.repeat(32));expect(mainCharacters.some(c=>c.id===r.main.characterId)).toBe(true);expect(new Set(r.extras.map(m=>m.characterId)).size).toBe(2);const matched=r.extras.map(m=>mainCharacters.find(c=>c.id===m.characterId)!);expect(matched.every(c=>c && c.work!==mainCharacters.find(c=>c.id===r.main.characterId)!.work)).toBe(true);expect(matched[0].work).not.toBe(matched[1].work);}});
 it('不同组合产生不同分析和结局，结局150–250字',()=>{const reports=(['A','B','C','D'] as const).map(o=>buildReport(answers(o)));expect(new Set(reports.map(r=>JSON.stringify(r.hidden))).size).toBeGreaterThan(1);expect(new Set(reports.map(r=>JSON.stringify(r.emotions))).size).toBe(4);expect(new Set(reports.map(r=>r.ending.text)).size).toBe(4);for(const r of reports){expect(r.ending.text.length).toBeGreaterThanOrEqual(150);expect(r.ending.text.length).toBeLessThanOrEqual(250);expect(r.evidence).toHaveLength(3);}});
 it('广泛答案组合均合法且结果有差异',()=>{const results=new Set<string>();for(let i=0;i<400;i++){let seed=i+1;const a=Object.fromEntries(questions.map(q=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return[q.id,(['A','B','C','D'] as const)[seed>>>30]];}));const r=buildReport(a);results.add(r.main.characterId);expect(dimensionKeys.every(k=>r.scores[k]>=0&&r.scores[k]<=100)).toBe(true);}expect(results.size).toBeGreaterThan(1);});
});
