import Link from 'next/link';
import { ArrowDown, ArrowRight, ImageDown } from 'lucide-react';
import { getCharacter, mainCharacters } from '@/data/characters';
import { dimensions, type Report } from '@/lib/model';
import { questions } from '@/data/questions';
import { Portrait } from './portrait';
import { Radar } from './radar';

const storyNotes = [
  { id: 'q12', heading: '你的性格优势' },
  { id: 'q31', heading: '一条成长建议' },
];

function StoryNotes({ evidence }: Pick<Report, 'evidence'>) {
  return (
    <div className="story-notes">
      {storyNotes.map(({ id, heading }) => {
        const note = evidence.find(e => e.questionId === id);
        const question = questions.find(q => q.id === id);
        if (!question || !note) return null;
        return (
          <div key={id}>
            <span>第 {id.slice(1)} 题 · {question.title} · {note.optionId}</span>
            <h3>{heading}</h3>
            <p>{note.insight}</p>
          </div>
        );
      })}
    </div>
  );
}

export function ReportView({ report, nickname = '' }: { report: Report; nickname?: string }) {
  const main = getCharacter(report.main.characterId);
  const index = mainCharacters.findIndex(c => c.id === main.id) + 1;
  return (
    <>
      <section className="result-hero paper">
        <div className="cover-plate">
          <Portrait character={main} priority />
          <span className="edition-tag" aria-hidden="true">N° {String(index).padStart(2, '0')}</span>
        </div>
        <div className="result-intro">
          <span className="eyebrow">YOUR ANIME MATCH</span>
          <p>{nickname ? `${nickname}，` : ''}与你最相似的角色是</p>
          <h1>{main.name}</h1>
          <div className="work-name">《{main.work}》 · {main.archetype}</div>
          <div className="match-meta">
            <div className="match-number">{report.main.similarity}<span>%</span><small>相似度</small></div>
            <div className="tags">{main.tags.map(t => <span key={t}>{t}</span>)}</div>
          </div>
          <blockquote>{main.message}</blockquote>
          <p>{main.motivation}</p>
          <details><summary>了解{main.name}</summary><p>{main.description}</p><p>{main.values}</p></details>
          <div className="intro-actions">
            <a href="#share" className="button primary"><ImageDown size={17} />分享角色卡</a>
            <a href="#profile">读我的报告 <ArrowDown size={15} /></a>
          </div>
        </div>
      </section>

      <section id="profile" className="paper report-section">
        <span className="eyebrow">01 / PERSONALITY MAP</span>
        <h2>你的六维人格图谱</h2>
        <p>每条轴的两端代表不同偏好，分数高低不代表性格好坏。</p>
        <div className="radar-layout">
          <Radar scores={report.scores} />
          <div className="dimension-list">
            {dimensions.map(d => <div key={d.key}>
              <div className="dimension-title"><strong>{d.label}</strong><b>{report.scores[d.key]}</b></div>
              <div className="dimension-track"><span style={{ width: `${report.scores[d.key]}%` }} /></div>
              <div className="dimension-poles"><span>{d.low}</span><span>{d.high}</span></div>
            </div>)}
          </div>
        </div>
        <details className="measure-notes">
          <summary>六个维度分别代表什么？</summary>
          {dimensions.map(d => <p key={d.key}><b>{d.label}</b>　{d.definition}</p>)}
        </details>
        <div className="match-reasons">
          <h3>你和{main.name}哪里像？</h3>
          <p>这些线索来自你的选择和角色的情境设定。</p>
          <ul>{report.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
        </div>
        <StoryNotes evidence={report.evidence} />
      </section>

      <section className="character-note">
        <span className="eyebrow">FROM THE STORY</span>
        <h2>借{main.name}的故事，看看自己</h2>
        <p>{main.strength}</p><p>{main.growth}</p>
        <p><b>可以试试</b>　{main.advice}</p>
      </section>
      <div className="report-grid">
        {[
          { n: '02', title: '你自己的节奏', data: report.hidden },
          { n: '03', title: '等待与失落', data: report.emotions },
          { n: '04', title: '友情与心动', data: report.relationships },
        ].map(s => <section className="paper report-section" key={s.n}>
          <span className="eyebrow">{s.n} / NOTES</span>
          <h2>{s.title}</h2>
          {s.data.map((t, i) => <p className="insight" key={i}>{t}</p>)}
        </section>)}
      </div>

      <section className="familiar report-section">
        <span className="eyebrow">05 / OTHER STORIES</span>
        <div className="familiar-heading">
          <h2>跨番相似角色</h2>
          <Link href="/gallery/">角色图鉴 <ArrowRight size={16} /></Link>
        </div>
        <div className="extras-grid">
          {report.extras.map(m => {
            const c = getCharacter(m.characterId);
            const diff = ({ key }: typeof dimensions[number]) => Math.abs(report.scores[key] - c.vector[key]);
            const closest = [...dimensions].sort((a, b) => diff(a) - diff(b)).slice(0, 2);
            return <article className="paper extra-card" key={c.id}>
              <Portrait character={c} small />
              <div>
                <span className="extra-score">{m.similarity}% 相似</span>
                <h3>{c.name}</h3>
                <p className="extra-work">《{c.work}》</p>
                <p>{c.description}</p>
                <p className="nearby">相近维度　{closest.map(d => d.short).join(' · ')}</p>
              </div>
            </article>;
          })}
        </div>
      </section>

      <section className="paper ending report-section">
        <span className="eyebrow">06 / EPILOGUE</span>
        <p>你的专属动漫结局</p>
        <h2>{report.ending.title}</h2>
        <p className="ending-text">{report.ending.text}</p>
        <span className="eyebrow" aria-hidden="true">TO BE CONTINUED</span>
      </section>
      <p className="result-note">相似度综合了六维倾向、行为动机和情境选择。结果仅供娱乐，不能用于心理诊断或情感预测。</p>
    </>
  );
}
