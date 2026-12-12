import { questions } from '@/data/questions';
import { dimensions, type Answers, type OptionId, type Report, type Vector } from './model';
import { matchCharacters, modelVersion } from './scoring';
import { encode, project } from './traits';
import { getCharacter, mainCharacters } from '@/data/characters';

function explain(id: string, scores: Vector, pattern: string) {
  const character = getCharacter(id);
  const comparable = questions.flatMap((q,i) => {
    if (pattern[i] !== character.pattern[i]) return [];
    const peers = mainCharacters.filter(c => c.pattern[i] === pattern[i]).length;
    const choice = q.options.find(o => o.id === pattern[i])!;
    return [{ i, q, choice, peers }];
  }).sort((a,b) => a.peers-b.peers || a.i-b.i);
  const considered = new Set<number>();
  const reasons: string[] = [];
  for (const {i,q,choice} of comparable) {
    if (considered.has(q.chapter)) continue;
    considered.add(q.chapter);
    reasons.push(`第 ${i+1} 题「${q.title}」里，你和${character.name}的选择都是「${choice.text}」`);
    if (reasons.length === 2) break;
  }
  const gap = (k:keyof Vector) => Math.abs(scores[k]-character.vector[k]);
  const sorted = [...dimensions].sort((a,b) => gap(a.key)-gap(b.key));
  const first = sorted[0];
  const last = sorted[sorted.length-1];
  if (gap(first.key)<=10) reasons.push(`你们在「${first.label}」上尤其相近。你的分数是 ${scores[first.key]}，角色设定是 ${character.vector[first.key]}。`);
  if (gap(last.key)>=12) reasons.push(`在「${last.label}」上，你比${character.name}更偏向「${scores[last.key]>character.vector[last.key]?last.high:last.low}」。`);
  return reasons.length ? reasons : ['你的选择和各角色都有差异。这个结果只是当前 32 份档案中相对接近的一份。'];
}

// A short fictional graduation scene. Each branch follows the current option
// lettering, so the same answers make the same scene after a page refresh.
const seat = {
  A: '你在靠边的空位坐下。第一次来上课时，你也挑了这么个位置，安安静静地看窗外的树影爬上桌面。',
  B: '你又朝熟悉的那排座位看过去。第一次进来，你在人群里找了半天，直到看见一张认识的脸。',
  C: '你想起第一次来上课，指着空位问了一句“这里有人吗”。后来那个同学，借走过你好多次笔。',
  D: '你随手拉开一把椅子。第一次进来时也是这样，哪儿空就坐哪儿，后来竟在这儿坐了整整一学期。',
};
const memory = {
  A: '有回，最爱笑的朋友在这儿闷了半天。你问了声“怎么啦”，后来两个人一直聊到楼道里的灯亮起来。',
  B: '有回，最爱笑的朋友在这儿闷了半天。你安静地陪着，直到对方把椅子往你这边挪了挪，开了口。',
  C: '有回，最爱笑的朋友在这儿闷了半天。你讲起食堂门口那只蹭饭的猫，讲到一半，两个人都笑了。',
  D: '有回，最爱笑的朋友在这儿闷了半天。你给对方留了点安静，回去才发消息问“现在好一点了吗”。',
};
const night = {
  A: '昨晚戴着耳机走过操场，这些小事一件件浮了上来，连当时吹进来的风都记得。',
  B: '昨晚戴着耳机走过操场，你想了很久，下一座城市里会有怎样的日子。',
  C: '昨晚戴着耳机走过操场，你把学校想成了一艘夜航的船，天一亮就要靠岸。',
  D: '昨晚你戴着耳机走过操场，一首歌听了两遍。晚风很轻，什么都不用想。',
};
const goodbye = {
  A: ['合照的倒计时', '操场上，朋友们挤进同一个取景框。倒计时还剩一秒，有人喊“明年还在这儿见”，照片里每个人都张着嘴说好。'],
  B: ['再绕一圈', '你独自沿着最熟悉的路慢慢走了一遍。梧桐叶在头顶沙沙响，你特意摘下耳机，想记住这个夏天最后的声音。'],
  C: ['那一句谢谢', '你在校门口追上了那几个一直想好好道谢的人。说完最后一句“真的，谢谢你们”，肩上的书包忽然轻了许多。'],
  D: ['开往明天的车', '你背起书包去赶校门口的公交。车窗里，熟悉的教学楼慢慢往后退。你翻开新本子的第一页，写下接下来最想去的地方。'],
};

export function makeEnding(scores: Vector, answers: Answers) {
  const [title, last] = goodbye[answers.q32];
  const leave = scores.expression >= 60
    ? '起身时，你朝空教室大声说了句“毕业快乐”。'
    : '你轻轻把椅子推回原位，在心里道了声再见。';
  return {
    title,
    text: '毕业典礼散场，教室的门还开着。' +
      seat[answers.q01] + memory[answers.q08] + night[answers.q20] + leave + last,
  };
}

// Keep all three evidence captions aligned with the current option letters.
// Titles and literal choices come from the question bank.
const notes = {
  q12: {
    A: '朋友犹豫要不要参赛时，你愿意先替对方卸下一点输赢的压力。对刚想迈出第一步的人，一句“试试也好”可能很管用。',
    B: '你会陪朋友把“我怕做不好”拆成几个能准备的小问题。事情一旦有了具体的起点，紧张也更容易说清。',
    C: '你愿意让朋友自己决定报不报名。即使对方最后放弃，依然知道可以来找你聊聊。',
    D: '你会先问朋友愿不愿意一起准备。有人肯把下午空出来陪着练一次，报名这件事也许就没那么难了。',
  },
  q19: {
    A: '心意还不明朗时，你倾向找机会直接说清。表达时给对方一点考虑的时间，也给自己一个停下来听的机会。',
    B: '你想先积累信任。一起处理过一件小麻烦，看看彼此怎么商量，或许比反复猜一句话的意思更有帮助。',
    C: '你想先弄懂自己的感受。可以想想，除了聊天时的开心，你还对这个人生活里的哪些小事好奇？',
    D: '你愿意让相处本身慢慢展开。一起散一次步、听一首歌，也可以是当下完整的心意。',
  },
  q31: {
    A: '想换个方法时，先只改一个步骤。例如把重读笔记换成合上书回忆，过几天再用同样的题检验效果。',
    B: '还想坚持的话，给自己定一个回看进度的日子。到那天，把第一次和最近一次的作品放在一起看，找出一个具体的变化。',
    C: '慢下来时，把“我当初为什么开始”和“现在还想得到什么”各写一句。两个答案有变化，也可以调整目标。',
    D: '向有经验的人求教时，带上一份最近的尝试。先请对方指出最值得改的一个地方，再亲自试一遍。',
  },
} satisfies Record<string, Record<OptionId, string>>;
function answerEvidence(answers: Answers): Report['evidence'] {
  return (['q12', 'q19', 'q31'] as const).map(questionId => {
    const optionId = answers[questionId];
    return { questionId, optionId, insight: notes[questionId][optionId] };
  });
}

// Describe choices as responses to the scenarios, without assuming participants
// have had a particular relationship, school experience or exam result.
function readBetweenLines(a: Answers, s: Vector) {
  const club = {
    A: '第一次去社团，你会主动加入聊天',
    B: '第一次去社团，你会先听听大家在聊什么',
    C: '第一次去社团，你想先投入喜欢的活动',
    D: '第一次去社团，你想先认识一个亲切的人',
  }[a.q06];
  const weekend = {
    A: '周末临时有人约你时，有趣的活动就能让你改变安排。',
    B: '周末临时有人约你，你还会先翻一翻自己的日程。',
    C: '周末突然收到邀请时，想到好久没见的朋友，你会更愿意把下午留给这次见面。',
    D: '周末有人约你时，你想把已经安排好的独处时间留给自己。',
  }[a.q21];
  const hobby = {
    A: '新爱好让你想先列一张入门计划。',
    B: '新爱好让你想立刻动手，哪怕还没弄清所有步骤。',
    C: '有了新爱好，你会想找几个同伴一起学。',
    D: '有了新爱好，你想留一点自由摸索的余地。',
  }[a.q23];
  const future = {
    A: '到了选方向的时候，你会把几条路各自的条件摆在一起看。',
    B: '到了选方向的时候，你愿意把真心喜欢一件事当成重要的理由。',
    C: '到了选方向的时候，你想先和信得过的人好好聊聊。',
    D: '到了选方向的时候，你更愿意先上一次课，或做个小项目试试。',
  }[a.q30];
  const autonomy = s.independence >= 60
    ? '你在好几处都给自己留了决定权。下次有人提建议，可以先写下自己最在意的条件，再听对方怎么想。'
    : s.independence <= 40
      ? '不少场合里，你喜欢和别人商量。讨论过后，试着也给自己留十分钟，想一想哪条建议最符合你的愿望。'
      : '下次拿不定主意时，试试写两栏。一栏是你已经有答案的事，另一栏是你想问问别人的事。';
  return [club + '。' + weekend, hobby + future, autonomy];
}

function readFeelings(a: Answers) {
  const group = {
    A: '发进群里的趣事没人接话，你愿意先按“大家在忙”理解，让自己继续做手头的事。',
    B: '群里安静下来时，你会想自己分享的内容是不是没引起兴趣。隔一会儿再看，或许会发现只是时间没凑巧。',
    C: '群里没人接话时，你想补一个表情包。给朋友找个容易接上的话头，也是你化解尴尬的一种办法。',
    D: '在群里没等到回应，你想到的是换个聊得来的朋友。有人真的懂那个笑点，可能就已经足够。',
  }[a.q09];
  const message = {
    A: '换成在意的那个人，你会不时看一眼手机。可以先给期待留点位置，等一首歌听完，再看也来得及。',
    B: '等在意的人回消息时，你会先把注意力放回自己的事上。等消息来了，再好好接着聊。',
    C: '等在意的人回消息时，你会重新读一遍自己的话。若没有需要澄清的地方，就让对方按自己的节奏回复吧。',
    D: '等在意的人回消息时，你会有点失落，也会找件喜欢的事做。生活里还有能让你开心的其他小事。',
  }[a.q16];
  const exam = {
    A: '看到成绩不及预期，你想先翻开试卷找原因。先挑一道最有代表性的错题，可能比一下子重做整张卷子更容易开始。',
    B: '看到成绩不及预期，你会给难过留一点时间。给自己约个回来复盘的时刻，今天就可以安心休息。',
    C: '成绩不及预期时，你想听听信任的人的看法。开口时可以说清楚，眼下最想听的是安慰还是建议。',
    D: '成绩不及预期时，你会把目光放回更远的地方。往前走以前，也值得留下一条下次用得上的经验。',
  }[a.q27];
  return [group, message, exam];
}

function readRelationships(a: Answers, trust: string) {
  const argument = {
    A: '和朋友意见相左，你想先把双方的理由都说清楚。试着先复述一下对方最在意的点，看看自己有没有听对。',
    B: '闹了点不愉快，你想等两个人都平静些再谈。离开前约个时间，对方也会知道这段谈话还会继续。',
    C: '闹了点不愉快，你愿意先找个轻松的机会缓和气氛。等两个人都笑出来，再聊那件还没说开的事。',
    D: '和朋友起了争执，你会在心里重放刚才的对话。找出让你停顿的那句话，下次就能更具体地说出自己的感受。',
  }[a.q10];
  const walk = {
    A: '在约喜欢的人散步那一题，你愿意直接发出邀请。让对方也能自在地说“今天不方便”，这份直率就更轻松了。',
    B: '在散步邀约那一题，你想从天气或者校园趣事聊起。顺着话题说一句“要一起走走吗”，就已经足够自然。',
    C: '在散步邀约那一题，你想从共同感兴趣的活动开始。有件想一起做的事，见面时就多了一个自然的话题。',
    D: '在散步邀约那一题，你想再等等。可以想想自己在等什么，是彼此都有空，还是想再熟悉一点？',
  }[a.q17];
  return [argument, walk, trust];
}

export function buildReport(answers: Answers): Report {
  const pattern = encode(answers);
  const scores = project(pattern);
  const matches = matchCharacters(scores, pattern);
  const reasons = explain(matches.main.characterId, scores, pattern);
  if (matches.closeAlternative) {
    const other = getCharacter(matches.closeAlternative.characterId);
    reasons.push(`你和${other.name}也很像，两人的匹配度相差不到 1 分。换一个情境，排名就可能改变。`);
  }
  const evidence = answerEvidence(answers);
  const identity = getCharacter(matches.main.characterId);
  return {
    version: modelVersion,
    scores,
    ...matches,
    phrase: identity.message,
    reasons,
    hidden: readBetweenLines(answers, scores),
    emotions: readFeelings(answers),
    relationships: readRelationships(answers, notes.q19[answers.q19]),
    ending: makeEnding(scores, answers),
    evidence,
  };
}
