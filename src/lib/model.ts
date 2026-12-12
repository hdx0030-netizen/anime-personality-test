export const dimensionKeys = ['social', 'sensitivity', 'expression', 'independence', 'idealism', 'closeness'] as const;
export type Dimension = typeof dimensionKeys[number];
export type Vector = Record<Dimension, number>;
export type OptionId = 'A' | 'B' | 'C' | 'D';
export type Answers = Record<string, OptionId>;
export type Question = { id: string; chapter: number; title: string; scene: string; options: { id: OptionId; text: string; weights: Partial<Vector> }[] };
export type Profile = {
  name: string; japanese: string; work: string; tags: [string,string,string];
  color: string; accent: string; archetype: string; description: string;
  motivation: string; values: string; socialStyle: string; expressionStyle: string;
  stress: string; conflict: string; strength: string; growth: string; advice: string; message: string;
};
export type Character = Profile & { id: string; image: string; vector: Vector; pattern: string };
export type Match = { characterId: string; similarity: number; distance: number };
export type Report = { version: string; scores: Vector; main: Match; extras: Match[]; closeAlternative?: Match; phrase: string; reasons: string[]; hidden: string[]; emotions: string[]; relationships: string[]; ending: { title: string; text: string }; evidence: { questionId: string; optionId: OptionId; insight: string }[] };
export const dimensions: { key: Dimension; label: string; short: string; low: string; high: string; definition: string }[] = [
 { key:'social',label:'社交主动性',short:'社交',low:'先观察，再靠近',high:'主动创造相遇',definition:'面对新的人与群体时，主动发起交流的偏好。' },
 { key:'sensitivity',label:'情感敏锐度',short:'感知',low:'先关注明确事实',high:'留意细微的情绪',definition:'注意语气、氛围和他人情绪细节的倾向，不等同于共情能力。' },
 { key:'expression',label:'内心表达倾向',short:'表达',low:'留白与间接表达',high:'把心意直接说出来',definition:'把感受、需求和观点外化表达的偏好，不等同于表达能力。' },
 { key:'independence',label:'独立性',short:'独立',low:'借助协作与商量',high:'保留自主决定空间',definition:'做决定和面对困难时，对自主空间相对于共同商议的偏好。' },
 { key:'idealism',label:'理想倾向',short:'理想',low:'从现实与可行性出发',high:'从愿景与意义出发',definition:'价值选择中对愿景与可能性相对于现实条件的侧重。' },
 { key:'closeness',label:'亲密关系需求',short:'联结',low:'自在于疏密有度',high:'珍惜稳定深入的联结',definition:'对持续陪伴、深入分享和关系确认的偏好，不是依恋诊断。' }
];
export const vector = (s:number,e:number,x:number,i:number,d:number,c:number):Vector => ({ social:s,sensitivity:e,expression:x,independence:i,idealism:d,closeness:c });
