'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowRight, Copy, Download, ImageDown, RefreshCcw, Share2 } from 'lucide-react';
import { getCharacter } from '@/data/characters';
import { clearResult, isResultTemporary, readResult } from '@/lib/browser-storage';
import type { Report } from '@/lib/model';
import { sitePath } from '@/lib/paths';
import { buildReport } from '@/lib/report';
import { ReportView } from './report-view';
import '../app/poster.css';

function currentResult() {
  const saved = readResult();
  if (!saved) return null;
  return {
    report: buildReport(saved.answers),
    nickname: saved.nickname,
    completedAt: saved.completedAt,
    temporary: isResultTemporary(),
  };
}

export function Result() {
  const [result, setResult] = useState<ReturnType<typeof currentResult>>();

  useEffect(() => {
    const restore = () => setResult(currentResult());
    const frame = requestAnimationFrame(restore);
    window.addEventListener('pageshow', restore);
    window.addEventListener('storage', restore);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('storage', restore);
    };
  }, []);

  if (result === undefined) return <p className="loading-state" role="status">正在翻开你的故事…</p>;
  if (!result) return (
    <section className="paper result-empty">
      <span className="eyebrow">ANIME SOUL ARCHIVE</span>
      <h1>这台设备还没有测试结果</h1>
      <p>完成 32 道题后，报告会留在当前浏览器里。想让朋友看到你的角色，可以发给他们保存好的分享卡。</p>
      <Link className="button primary" href="/quiz/">去答题 <ArrowRight size={17} /></Link>
    </section>
  );

  const { report, nickname, temporary, completedAt } = result;
  const main = getCharacter(report.main.characterId);

  function remove() {
    if (!window.confirm('清除这个浏览器里的测试结果和对应答案？已下载的分享卡会保留。')) return;
    clearResult();
    setResult(null);
    window.scrollTo(0, 0);
  }

  return (
    <div className="result-book" style={{ '--role': main.color, '--tint': main.accent } as CSSProperties}>
      {temporary && <p className="result-warning" role="status">浏览器未允许保存结果，刷新后可能丢失。建议先<a href="#share">保存分享卡</a>。</p>}
      <ReportView report={report} nickname={nickname} />
      <SharePanel report={report} key={completedAt} />
      <div className="local-result">
        <span>仅在此浏览器保留最近一次结果</span>
        <button type="button" onClick={remove}>清除本次结果</button>
      </div>
    </div>
  );
}

type Card = { url: string; blob: Blob; missing: boolean; codeError: boolean };

function SharePanel({ report }: { report: Report }) {
  const [card, setCard] = useState<Card>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [manualLink, setManualLink] = useState('');
  const preview = useRef<HTMLDivElement>(null);
  const filename = `我的动漫人格卡-${getCharacter(report.main.characterId).name}.png`;
  const retry = card && (card.missing || card.codeError);

  useEffect(() => {
    if (!card) return;
    preview.current?.focus({ preventScroll: true });
    preview.current?.scrollIntoView({ block: 'nearest' });
    return () => URL.revokeObjectURL(card.url);
  }, [card]);

  async function generate() {
    if (busy) return;
    setBusy(true);
    setMessage('');
    setManualLink('');
    try {
      const { renderShareCard } = await import('@/lib/share-card');
      let missing = false;
      let codeError = false;
      const blob = await renderShareCard(report, () => { missing = true; }, () => { codeError = true; });
      if (preview.current) setCard({ blob, url: URL.createObjectURL(blob), missing, codeError });
    } catch {
      setMessage('图片生成失败，请重试。也可以复制测试链接邀请朋友参加。');
    } finally {
      setBusy(false);
    }
  }

  async function copyLink(note = '') {
    const url = process.env.NEXT_PUBLIC_SITE_URL || new URL(sitePath('/'), window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setManualLink('');
      setMessage(note + '测试首页链接已复制。');
    } catch {
      setManualLink(url);
      setMessage(note + '请选中下方的测试链接进行复制。');
    }
  }

  async function share() {
    if (!card) return;
    try {
      if (navigator.share && navigator.canShare && typeof File === 'function') {
        const files = [new File([card.blob], filename, { type: 'image/png' })];
        if (navigator.canShare({ files })) {
          setMessage('');
          await navigator.share({ files, title: '我的动漫人格卡' });
          return;
        }
      }
      await copyLink('此浏览器不支持图片分享，可保存 PNG 后发送。');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      await copyLink('系统分享失败，可保存 PNG 后发送。');
    }
  }

  return (
    <section id="share" className="paper report-section share-panel" aria-labelledby="share-title">
      <span className="eyebrow">07 / POSTCARD</span>
      <h2 id="share-title">留一张属于你的角色卡</h2>
      <p>高清竖版 PNG · 1080 × 1920 · 含人物与六维图谱</p>
      <p>不含昵称和逐题答案。分享链接只会打开测试首页。</p>
      <div ref={preview} tabIndex={-1} className={`result-preview${card ? ' poster-ready' : ''}`}
        role="group" aria-label="分享卡预览" aria-busy={busy}>
        {card && <div className="poster-image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="share-preview" src={card.url} alt={`${getCharacter(report.main.characterId).name}的动漫人格分享卡`} width={1080} height={1920} />
        </div>}
        <div className="poster-tools">
          {card && <>
            <p>如果无法下载，可长按图片保存。</p>
            {card.missing && <p role="status">立绘暂不可用，卡片已标明。稍后可以重新生成。</p>}
            {card.codeError && <p role="status">这张卡未能生成二维码。你可以复制测试链接，或稍后重试。</p>}
          </>}
          <div className="action-row">
            {(!card || retry) && <button className="button primary" onClick={generate} disabled={busy}>
              <ImageDown size={18} />{busy ? '正在生成…' : card ? '重新生成分享卡' : '生成我的动漫人格卡'}
            </button>}
            {card && <>
              <a className="button primary" href={card.url} download={filename}><Download size={18} />保存 PNG</a>
              <button className="button secondary" onClick={share}><Share2 size={17} />系统分享</button>
            </>}
            <button className="button secondary" onClick={() => copyLink()}><Copy size={16} />复制测试链接</button>
          </div>
          <p role="status">{message}</p>
          {manualLink && <input aria-label="测试首页链接" value={manualLink} readOnly onFocus={e => e.target.select()} />}
        </div>
      </div>
      <div className="result-links">
        <Link href="/quiz/"><RefreshCcw size={15} />重新测试</Link>
        <Link href="/gallery/">浏览角色图鉴 <ArrowRight size={15} /></Link>
      </div>
    </section>
  );
}
