import { mainCharacters, getCharacter } from '@/data/characters';
import { dimensionKeys, type Answers, type Character, type Match, type Vector } from './model';
import { encode, motives, normalizedAxes, project } from './traits';

export const modelVersion = 'anime-campus-5-v2.0.0';
export const scoreAnswers = (answers: Answers): Vector => project(encode(answers));

// Social initiative and desire for contact overlap in several invitations.
// Adjust influence on squared distance by applying square roots before normalization.
export const axisWeights: Vector = { social:0.9, sensitivity:1, expression:1, independence:1.05, idealism:1.2, closeness:0.85 };
const scale = dimensionKeys.map(k=>Math.sqrt(axisWeights[k]));
export const blend = { axes:0.44, context:0.20, situation:0.36 };

// An extra coordinate retains magnitude and keeps flat profiles well-defined.
// Half a unit of regularization prevents near-zero inputs from amplifying noise.
function direction(values: number[]) {
  const length = Math.hypot(...values, 0.5);
  return [...values, 0.5].map(v => v / length);
}
function gap(a: number[], b: number[]) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i]-b[i])**2;
  return Math.min(1, sum / 4);
}
function features(scores: Vector, pattern: string) {
  return { axes: direction(normalizedAxes(scores).map((v,i) => v * scale[i])), context: pattern ? direction(motives(pattern)) : [], pattern };
}
const calibrated = new Map(mainCharacters.map(c => [c,features(c.vector,c.pattern)]));

function compare(a: ReturnType<typeof features>, c: Character, complete: boolean): Match {
  const b = calibrated.get(c) ?? features(c.vector,c.pattern);
  let distance = gap(a.axes,b.axes);
  if (complete) {
    let mismatch = 0;
    for (let i=0; i<a.pattern.length; i++) if (a.pattern[i] !== b.pattern[i]) mismatch++;
    distance = blend.axes*distance + blend.context*gap(a.context,b.context) + blend.situation*mismatch/a.pattern.length;
  }
  // Rank on full precision. Round only for display.
  return {characterId:c.id, distance:100*distance, similarity:Math.round((1-distance)*1000)/10};
}

export function rankCharacters(scores: Vector, characters: Character[], pattern?: string): Match[] {
  if (dimensionKeys.some(k => !Number.isFinite(scores[k]) || scores[k]<0 || scores[k]>100)) throw new Error('无效维度分数');
  if (pattern !== undefined && !/^[A-D]{32}$/.test(pattern)) throw new Error('无效答题序列');
  const a = features(scores,pattern ?? '');
  return characters.map(c => compare(a,c,pattern !== undefined)).sort((a,b) =>
    a.distance-b.distance || (a.characterId < b.characterId ? -1 : a.characterId > b.characterId ? 1 : 0));
}

export function matchCharacters(scores: Vector, pattern: string, candidates = mainCharacters) {
  const ranked = rankCharacters(scores,candidates,pattern);
  const main = ranked[0];
  const used = new Set([getCharacter(main.characterId).work]);
  const extras: Match[] = [];
  for (const item of ranked) {
    const work = getCharacter(item.characterId).work;
    if (used.has(work)) continue;
    extras.push(item);
    used.add(work);
    if (extras.length === 2) break;
  }
  // A very small lead deserves a note rather than a claim of certainty.
  const next = ranked[1];
  return { main, extras, closeAlternative: next && next.distance-main.distance < 1 ? next : undefined };
}
