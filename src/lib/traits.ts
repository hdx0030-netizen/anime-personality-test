import { questions } from '@/data/questions';
import { dimensionKeys, type Vector, type Answers } from './model';

// Expected item means are unequal. Center each scale on uniform choices,
// then map both attainable end points to 0 and 100 independently.
export const bounds = dimensionKeys.map(key => {
  const weights = questions.map(q => q.options.map(o => o.weights[key] ?? 0));
  const sum = (a: number[]) => a.reduce((t, n) => t+n, 0);
  const center = sum(weights.map(w => sum(w)/4));
  return { key, weights, center,
    min: sum(weights.map(w => Math.min(...w))), max: sum(weights.map(w => Math.max(...w))),
    sd: Math.sqrt(sum(weights.map(w => sum(w.map(x => (x-sum(w)/4)**2))/4))) };
});

export function encode(answers: Answers) {
  if (Object.keys(answers).length !== questions.length) throw new Error('请完成全部 32 道题');
  return questions.map(q => {
    const value = answers[q.id];
    if (!Object.hasOwn(answers, q.id) || !q.options.some(o => o.id === value)) throw new Error('无效答案 ' + q.id);
    return value;
  }).join('');
}

export function project(pattern: string) {
  if (!/^[A-D]{32}$/.test(pattern)) throw new Error('无效的答题序列');
  const scores = {} as Vector;
  for (const {key,weights,center,min,max} of bounds) {
    let delta = -center;
    for (let i = 0; i < weights.length; i++) delta += weights[i][pattern.charCodeAt(i)-65];
    scores[key] = Math.round(50 + 50*delta/(delta < 0 ? center-min : max-center));
  }
  return scores;
}

// Comparisons work in units of an axis's uniform-choice standard deviation.
// This corrects both for unequal question coverage and asymmetric ranges.
export function normalizedAxes(scores: Vector) {
  return bounds.map(({key,min,max,center,sd}) => {
    const d = scores[key]-50;
    return d*(d<0 ? center-min : max-center)/(50*sd);
  });
}

// Each row gives separate evidence for A/B/C/D. Zero is deliberately allowed.
// Standardize across the referenced items only, without assuming two opposing pairs.
type Contrast = [number, number, number, number, number];
export const contrasts: { name: string; items: Contrast[] }[] = [
  {name:'预先组织与即兴尝试', items:[
    [2,-1,-1,2,0], [3,1,-1,0,2], [5,-2,2,0,0], [7,0,-1,2,0],
    [21,-2,2,0,1], [23,2,-2,0,-1], [25,2,-1,0,0],
    [26,2,0,1,-1], [29,-2,1,-1,2], [30,2,-1,0,0],
  ]},
  {name:'解决具体困难与陪伴感受',items:[
    [8,0,-2,-1,0], [10,1,0,-1,0], [11,0,0,0,2], [12,-1,2,-2,1],
    [13,-1,0,-1,0], [27,2,-1,-1,0], [28,0,2,1,1], [31,2,0,-1,1],
  ]},
  {name:'向内梳理与向外行动',items:[
    [5,-1,1,0,0], [9,0,1,-1,-1], [10,-1,1,-2,2], [11,0,-1,2,-1],
    [16,0,0,2,-1], [19,-2,0,2,0], [22,-2,1,0,1], [27,0,1,-1,0],
    [29,-1,1,-1,0], [31,-1,0,2,-1],
  ]},
  {name:'直接靠近与等待时机',items:[
    [1,-1,0,1,0], [6,2,-1,0,1], [8,1,-1,0,-1], [11,0,1,-1,0],
    [14,2,-1,0,-2], [15,0,0,1,0], [17,2,0,0,-2], [19,2,0,-1,-1], [32,1,-1,1,0],
  ]},
  {name:'回味过去与探索未来',items:[
    [7,0,-1,0,0], [13,0,1,1,-1], [15,0,2,-1,0], [20,2,-2,-1,0],
    [22,0,0,1,-1], [24,0,1,2,-1], [25,0,0,1,0], [32,0,2,1,-2],
  ]},
];
const scales = contrasts.map(({items}) => {
  let center = 0, variance = 0;
  for (const [, ...weights] of items) {
    const mean = weights.reduce((sum,w) => sum + w, 0) / 4;
    center += mean;
    variance += weights.reduce((sum,w) => sum + (w-mean)**2, 0) / 4;
  }
  return {items, center, sd: Math.sqrt(variance)};
});
export function motives(pattern: string) {
  return scales.map(({items,center,sd}) => {
    let delta = -center;
    for (const row of items) delta += row[pattern.charCodeAt(row[0]-1)-64];
    return delta / sd;
  });
}
