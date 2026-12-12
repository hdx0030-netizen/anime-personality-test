import { dimensions } from '@/lib/model';
export const metadata={title:'模型说明'};
export default function About() {
  return <main id="main" className="wrap narrow"><article className="paper prose">
    <span className="eyebrow">BEHIND THE STORY</span>
    <h1>为什么会遇见这个角色？</h1>
    <p>32 个日常片段，分成五章。选你真的会做的事，不必替心仪的角色作答。测试仅供娱乐，无法用来判断心理健康或预测一段关系。</p>
    <h2>六个维度</h2>
    {dimensions.map(d=><section key={d.key}><h3>{d.label}</h3><p>{d.definition}</p><p className="muted">从「{d.low}」到「{d.high}」，两端都各有用处。</p></section>)}
    <h2>读懂你的图谱</h2>
    <p>一次选择可能同时影响几条轴。我们把每题四项的平均分作为参照，把总分相对参照的偏移换算到 0–100。50 代表模型中点，分数没有好坏之分。</p>
    <h2>32 人，一起比较</h2>
    <p>我们为八部作品中的每位角色写了一份情境档案。比较时，六维倾向占 44%，计划与即兴、解决困难与陪伴感受等五组行为倾向占 20%，具体情境中的选择占 36%。在邀约题里，主动联系和期待陪伴容易同时出现，因此模型稍微降低了这两条轴的权重。</p>
    <p>它们共同决定你和每个角色的距离。第一名成为你的主匹配，之后依次选出两位来自不同新作品的角色。同分按固定角色 ID 排列。昵称与性别均不参与计算。</p>
    <p>相似度只说明在这组题里有多接近，不能理解成概率。即使得到同一角色，你的六维图谱、答题线索和故事结局也可能不同。</p>
    <h2>关于创作</h2>
    <p>角色档案和设定是本项目对原作的解读。站内立绘以角色公开资料为参考，经图像生成工具制作。角色及原作权利归各自权利人，本项目与原作无官方合作关系。</p>
  </article></main>;
}
