'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, CheckCheck, Grid2X2, RotateCcw, ShieldCheck, Sparkles, X } from 'lucide-react';
import { chapters, questions } from '@/data/questions';
import { instructions, subtitle } from '@/data/campus-text';
import { sitePath } from '@/lib/paths';
import {
  clearDraft, isDraftTemporary, MAX_NICKNAME, readDraft, saveDraft, saveResult, type Draft,
} from '@/lib/browser-storage';

const pad = (value: number) => String(value).padStart(2, '0');

function storyLine(text: string) {
  const split = text.indexOf('，') + 1;
  return <>{text.slice(0, split)}<span>{text.slice(split)}</span></>;
}

function Prologue({ start }: { start: (draft: Draft) => void }) {
  return (
    <section className="quiz-prologue" aria-labelledby="prologue-title">
      <div>
        <span className="eyebrow">PROLOGUE　/　序章</span>
        <h1 id="prologue-title">{storyLine(subtitle)}</h1>
        {instructions.map(line => <p className="quiz-instructions" key={line}>{line}</p>)}
        <ol className="quiz-index" aria-label="故事目录">
          {chapters.map(ch => (
            <li key={ch.symbol}>
              <span style={{ background: ch.color }} aria-hidden="true" />
              <small>{ch.symbol}</small>{ch.title}<small>{ch.count} 题</small>
            </li>
          ))}
        </ol>
      </div>
      <form className="paper quiz-start" onSubmit={event => {
        event.preventDefault();
        const nickname = String(new FormData(event.currentTarget).get('nickname') ?? '').trim();
        start({ nickname, index: 0, answers: {} });
      }}>
        <div className="quiz-duration">{chapters.length} 章　/　{questions.length} 个选择　/　约 7–10 分钟</div>
        <label htmlFor="nickname">你的昵称 <span>选填 · 最多 {MAX_NICKNAME} 字</span></label>
        <input id="nickname" name="nickname" maxLength={MAX_NICKNAME}
          placeholder="比如，窗边的旅人" autoComplete="off" />
        <div className="quiz-local">
          <ShieldCheck size={19} aria-hidden="true" />
          <p>昵称、答题进度和最近一次结果仅保存在此浏览器，不会上传。下次回来可以继续，也可以随时
            <Link href="/privacy/">清除记录</Link>。</p>
        </div>
        <button type="submit" className="button primary">开始答题 <ArrowRight size={17} aria-hidden="true" /></button>
        <p className="quiz-disclaimer">仅供娱乐和自我探索，不提供心理诊断。</p>
      </form>
    </section>
  );
}

function Reveal() {
  const router = useRouter();
  const skip = useRef<HTMLButtonElement>(null);
  const leaving = useRef(false);

  const showReport = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    router.replace('/result/');
  }, [router]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    skip.current?.focus({ preventScroll: true });
    const timer = window.setTimeout(showReport, 1800);
    return () => window.clearTimeout(timer);
  }, [showReport]);

  return (
    <section className="quiz-final">
      <div className="quiz-reveal" role="status">
        <div className="chapter-palette" aria-hidden>
          {chapters.map(ch => <i key={ch.symbol} style={{backgroundColor: ch.color}}/>)}
        </div>
        <p>{storyLine('那些看似平凡的日常，悄悄拼成了独一无二的你。')}</p>
      </div>
      <button type="button" ref={skip} onClick={showReport}>
        查看匹配结果 <ArrowRight size={16} aria-hidden />
      </button>
    </section>
  );
}

export function Quiz() {
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [temporary, setTemporary] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const session = useRef<HTMLElement>(null);
  const review = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const index = draft?.index;

  useEffect(() => {
    const stored = readDraft();
    setDraft(stored);
    setResumed(Boolean(stored));
    setTemporary(isDraftTemporary());
    setReady(true);
  }, []);

  useEffect(() => {
    if (index === undefined || !session.current) return;
    heading.current?.focus({ preventScroll: true });
    const { top, bottom } = session.current.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) {
      session.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [index]);

  function update(next: Draft) {
    setDraft(next);
    setResumed(false);
    setTemporary(!saveDraft(next));
  }

  function restart() {
    if (!window.confirm('清除这次的答题进度，重新开始？已完成的上次结果会保留。')) return;
    clearDraft();
    setDraft(null);
    setResumed(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  if (!ready) return <p className="quiz-loading" role="status">正在翻开你的故事…</p>;
  if (busy) return <Reveal/>;
  if (!draft) return <Prologue start={update} />;

  const { answers, nickname } = draft;
  const question = questions[draft.index];
  const chapter = chapters[question.chapter];
  const selected = answers[question.id];
  const answered = Object.keys(answers).length;
  const last = draft.index === questions.length - 1;

  function advance() {
    if (!draft || !selected || submitting.current) return;
    if (!last) {
      update({ ...draft, index: draft.index + 1 });
      return;
    }
    if (answered !== questions.length) return;
    submitting.current = true;
    saveResult({ nickname, answers, completedAt: new Date().toISOString() });
    clearDraft();
    setBusy(true);
  }

  return (
    <section ref={session} className="quiz-session" aria-labelledby="question-title"
      style={{ '--chapter':chapter.color, '--chapter-ink':chapter.ink } as CSSProperties}>
      <div className="quiz-topline">
        <Link href="/"><ArrowLeft size={16} aria-hidden="true" /> 返回首页</Link>
        <span role="status">
          {!temporary && <CheckCheck size={16} aria-hidden="true" />}
          {temporary ? '仅本次有效' : resumed ? <span className="resume-note">已恢复上次进度</span> : '进度已保存在本机'}
        </span>
        <button type="button" onClick={restart} aria-label="清除进度重新开始">
          <RotateCcw size={14} aria-hidden="true" /> 重新开始
        </button>
      </div>
      {temporary && <p className="quiz-warning" role="alert">浏览器无法保存进度。你仍可完成测试，刷新或关闭页面会丢失本次进度。</p>}
      <div className="paper chapter-page">
        <div className="chapter-banner" key={chapter.symbol} data-chapter={chapter.symbol}>
          <Image src={sitePath(chapter.image)} alt="" fill unoptimized loading="eager" fetchPriority="high" />
          <div className="chapter-name">
            <span>CHAPTER {chapter.symbol}</span>
            <strong>{chapter.title}</strong>
            <small>{chapter.subtitle}</small>
          </div>
        </div>
        <div className="progress-track" role="progressbar" aria-label="已回答题目进度"
          aria-valuenow={answered} aria-valuemin={0} aria-valuemax={questions.length}
          aria-valuetext={`已答 ${answered} 题，共 ${questions.length} 题`}>
          {chapters.map(ch => {
            const done = Math.min(ch.count, Math.max(0, answered - (ch.start - 1)));
            return <i key={ch.symbol} style={{ flex:ch.count }}>
              <span style={{ width:`${done/ch.count*100}%`, backgroundColor:ch.color }} />
            </i>;
          })}
        </div>
        <form key={question.id} className="question-card" data-question-id={question.id}
          onSubmit={event => { event.preventDefault(); advance(); }}>
          <div className="progress-info">
            <h1 id="question-title" tabIndex={-1} ref={heading}>{question.title}</h1>
            <button className="review-trigger" type="button" aria-haspopup="dialog"
              aria-label={`第 ${draft.index+1} 题，共 ${questions.length} 题，查看答题进度`}
              onClick={()=>review.current?.showModal()}>
              <b>{pad(draft.index + 1)}</b> / {questions.length} <Grid2X2 size={16} aria-hidden/>
            </button>
          </div>
          <p className="question-scene" id="question-scene">{question.scene}</p>
          <fieldset className="options" aria-describedby="question-scene">
            <legend className="quiz-sr-only">请选择最接近你的选项</legend>
            {question.options.map(option => {
              const checked = selected === option.id;
              return (
                <label key={option.id} className={`option${checked ? ' selected' : ''}`}>
                  <input type="radio" name={question.id} value={option.id} checked={checked}
                    onChange={() => update({ ...draft, answers: { ...answers, [question.id]: option.id } })} />
                  <span className="option-letter">{option.id}</span>
                  <span>{option.text}</span>
                  <span className="option-check" aria-hidden="true">{checked && <Check size={17} />}</span>
                </label>
              );
            })}
          </fieldset>
          <div className="question-nav">
            <button type="button" className="button secondary" disabled={draft.index === 0}
              onClick={event => { if(event.detail < 2) update({ ...draft, index: draft.index - 1 }); }}>
              <ArrowLeft size={16} aria-hidden="true" /> 上一题
            </button>
            <span className="question-hint">已答 {answered} / {questions.length} 题</span>
            <button type="submit" className="button primary" disabled={!selected}
              onClick={event=>{if(event.detail > 1) event.preventDefault();}}>
              {last ? <>遇见我的角色 <Sparkles size={16} aria-hidden="true" /></> :
                <>下一题 <ArrowRight size={16} aria-hidden="true" /></>}
            </button>
          </div>
        </form>
      </div>
      <p className="quiz-footnote">选好后再翻页，点右上角题号可以回看和修改。</p>
      <dialog className="answer-map" ref={review} aria-labelledby="review-title"
        onClick={e=>{if(e.target===review.current) review.current.close();}}>
        <div>
          <div className="review-heading">
            <h2 id="review-title">答题进度</h2>
            <button type="button" aria-label="关闭进度" onClick={()=>review.current?.close()}><X size={21} aria-hidden/></button>
          </div>
          <p>已答 {answered} / {questions.length} 题，选择题号即可回看。</p>
          {chapters.map((ch, chapterIndex)=><section key={ch.symbol} style={{ '--chapter':ch.color,'--chapter-ink':ch.ink } as CSSProperties}>
            <h3><i style={{background:ch.color}}/>{ch.title}</h3>
            <div className="review-grid">
              {questions.map((q,i)=>q.chapter===chapterIndex &&
                <button key={q.id} type="button" disabled={i>answered}
                  aria-current={i===draft.index?'step':undefined}
                  aria-label={`第 ${i+1} 题，${answers[q.id]?'已选 '+answers[q.id]:'未作答'}`}
                  data-answered={Boolean(answers[q.id])}
                  onClick={()=>{
                    review.current?.close();
                    update({...draft,index:i});
                  }}>
                  {pad(i+1)}
                </button>)}
            </div>
          </section>)}
        </div>
      </dialog>
    </section>
  );
}
