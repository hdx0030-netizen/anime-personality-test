import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { campusText, chapterTitles, instructions, subtitle } from '@/data/campus-text';
import { campusWeights } from '@/data/campus-weights';
import { chapters, questions } from '@/data/questions';
import { vector, dimensionKeys, type Answers } from '@/lib/model';
import { contrasts } from '@/lib/traits';
import { makeEnding, buildReport } from '@/lib/report';

it('preserves the approved title, instructions, five chapters, 32 scenes and 128 choices in order', () => {
  expect(createHash('sha256').update(JSON.stringify({subtitle,instructions,chapterTitles,campusText})).digest('hex'))
    .toBe('cfaff2ef92784aa823b70f9aa94ac60ec0076849aba8618b4e05a79d840c9866');
  expect(chapters.map(c=>[c.start,c.count])).toEqual([[1,7],[8,6],[14,6],[20,6],[26,7]]);
  expect(campusWeights).toHaveLength(32);
  expect(questions).toHaveLength(32);
  for (const [i,q] of questions.entries()) {
    expect([q.title,q.scene,...q.options.map(o=>o.text)]).toEqual(campusText[i]);
    expect(q.options.map(o=>o.id).join('')).toBe('ABCD');
    expect(q.chapter).toBe(chapters.findIndex(c=>i+1>=c.start && i+1<c.start+c.count));
    const items = q.options.map(o=>Object.values(o.weights));
    expect(new Set(items.map(row=>row.join(','))).size).toBe(4);
    expect(items).toEqual(campusWeights[i].slice(1));
    for (const o of q.options) expect(Object.keys(o.weights)).toEqual(dimensionKeys);
    for (const v of items.flat()) expect(Number.isInteger(v) && Math.abs(v)<=2).toBe(true);
  }
  for (const {items} of contrasts) {
    expect(new Set(items.map(row=>row[0])).size).toBe(items.length);
    for (const [number,...row] of items) {
      expect(questions[number-1]).toBeDefined();
      expect(row).toHaveLength(4);
      expect(row.every(v=>Number.isInteger(v)&&Math.abs(v)<=2)).toBe(true);
    }
  }
});

it('anchors social, relationship and growth analysis to the actual selected options', () => {
  for (const id of ['A','B','C','D'] as const) {
    const answers:Answers=Object.fromEntries(questions.map(q=>[q.id,id]));
    const {evidence}=buildReport(answers);
    expect(evidence.map(e=>e.questionId)).toEqual(['q12','q19','q31']);
    for (const e of evidence) {
      expect(e.optionId).toBe(id);
      expect(e.insight.length).toBeGreaterThan(5);
    }
  }
});

it('composes graduation stories from four everyday scenes and two expression styles', () => {
  const endings=new Set<string>();
  const choices=['A','B','C','D'] as const;
  const answers:Answers=Object.fromEntries(questions.map(q=>[q.id,'A']));
  for(const q01 of choices) for(const q08 of choices) for(const q20 of choices) for(const q32 of choices)
    for(const x of [35,75]) {
      const {text}=makeEnding(vector(50,50,x,50,50,50),{...answers,q01,q08,q20,q32});
      expect(text).not.toMatch(/undefined|null/);
      endings.add(text);
    }
  expect(endings.size).toBe(512);
});
