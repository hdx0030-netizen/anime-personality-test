import { vector, type Question } from '@/lib/model';
import { campusText, chapterTitles } from './campus-text';
import { campusWeights } from './campus-weights';

const sections = [
  [7, '走进教室，故事就开始了。', '#77bef3', '#235f98'],
  [6, '那些一起走过的路，有人还记得。', '#ffb46d', '#9d4b11'],
  [6, '有些话，在发送之前已经想了好多遍。', '#f3a3bd', '#a23963'],
  [6, '耳机里响起前奏，时间慢了下来。', '#ad98e4', '#64469e'],
  [7, '回头看，才发现已经走了这么远。', '#76cfb0', '#11684f'],
] as const;

export const chapters = sections.map(([count, subtitle, color, ink], i) => {
  const start = 1 + sections.slice(0, i).reduce((sum, [size]) => sum + size, 0);
  const symbol = String(i + 1).padStart(2, '0');
  return {
    title: chapterTitles[i], subtitle, count, start, symbol, color, ink,
    image: `/chapters/${symbol}.webp` as const,
  };
});

const letters = ['A','B','C','D'] as const;
export const questions: Question[] = campusText.map(([title, scene, ...choices], i) => {
  const [, ...scores] = campusWeights[i];
  const chapter = chapters.findIndex(ch => i+1 >= ch.start && i+1 < ch.start + ch.count);
  if (chapter < 0) throw new Error('题目未编入章节');
  return {
    id: 'q'+String(i+1).padStart(2,'0'), chapter, title, scene,
    options: letters.map((id, j) => ({id, text: choices[j], weights: vector(...scores[j])})),
  };
});
