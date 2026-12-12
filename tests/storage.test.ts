import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { questions } from '@/data/questions';
import { buildReport } from '@/lib/report';
import {
  clearDraft, clearResult, clearPreviousEdition, DRAFT_KEY, RESULT_KEY, isDraftTemporary, isResultTemporary,
  readDraft, readResult, saveDraft, saveResult, type Draft, type LocalResult,
} from '@/lib/browser-storage';

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v); },
    removeItem: (k: string) => { data.delete(k); },
  });
  clearDraft();
  clearResult();
});
afterEach(() => { vi.unstubAllGlobals(); });

const draft = (): Draft => ({ nickname: '旅人', answers: { q01: 'B' }, index: 1 });
const result = (): LocalResult => ({
  nickname: '', completedAt: new Date().toISOString(),
  answers: Object.fromEntries(questions.map(q => [q.id, 'A'] as const)),
});

describe('本机答题与恢复', () => {
  it('保存、恢复和清除已选答案与题号', () => {
    const d = draft();
    expect(saveDraft(d)).toBe(true);
    expect(readDraft()).toEqual(d);
    clearDraft();
    expect(readDraft()).toBeNull();
  });

  it('中途返回并改选时保留后续已答题', () => {
    const d: Draft = { ...draft(), index: 0, answers: { q01: 'C', q02: 'A', q03: 'D' } };
    saveDraft(d);
    expect(readDraft()).toEqual(d);
  });

  it('拒绝非法选项、跳题、越界题号和错误的数据结构', () => {
    for (const patch of [
      { answers: { q01: 'Z' } }, { answers: { q01: 'A', q03: 'D' } },
      { answers: { other: 'B' } }, { answers: [] }, { answers: null },
      { index: 3 }, { index: -1 }, { index: 32 }, { index: 0.5 },
      { nickname: '好'.repeat(25) }, { nickname: 4 },
    ]) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft(), ...patch }));
      expect(readDraft()).toBeNull();
    }
  });

  it('忽略损坏的 JSON，支持用户手动清理', () => {
    localStorage.setItem(DRAFT_KEY, '{broken');
    localStorage.setItem(RESULT_KEY, '[]');
    expect(readDraft()).toBeNull();
    expect(readResult()).toBeNull();
    clearResult();
    clearDraft();
    expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
    expect(localStorage.getItem(RESULT_KEY)).toBeNull();
  });

  it('仅用完整答案恢复报告，最近一次结果与新测试进度可分别管理', () => {
    const r = result();
    saveResult(r);
    saveDraft(draft());
    expect(readResult()).toEqual(r);
    expect(buildReport(readResult()!.answers)).toEqual(buildReport(r.answers));
    const next = { ...r, nickname: '另一个人' };
    saveResult(next);
    clearDraft();
    expect(readResult()).toEqual(next);
    clearResult();
    expect(readResult()).toBeNull();
  });

  it('不显示不完整或日期损坏的结果', () => {
    for (const patch of [{ answers: draft().answers }, { completedAt: '?' }, { completedAt: 55 }]) {
      localStorage.setItem(RESULT_KEY, JSON.stringify({ ...result(), ...patch }));
      expect(readResult()).toBeNull();
    }
  });

  it('存储禁用仍可在当前页面完成测试、读取并清除结果', () => {
    const blocked = () => { throw new Error('storage unavailable'); };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
    expect(readDraft()).toBeNull();
    expect(saveDraft(draft())).toBe(false);
    expect(isDraftTemporary()).toBe(true);
    expect(readDraft()).toEqual(draft());
    const r = result();
    expect(saveResult(r)).toBe(false);
    clearDraft();
    expect(readDraft()).toBeNull();
    expect(isResultTemporary()).toBe(true);
    expect(readResult()).toEqual(r);
    clearResult();
    expect(readResult()).toBeNull();
  });

  it('不将旧版答案重新计分，主动清理时可一并删除旧版', () => {
    const key = `anime-soul:v2:${process.env.NEXT_PUBLIC_BASE_PATH || '/'}:result`;
    localStorage.setItem(key,JSON.stringify(result()));
    expect(readResult()).toBeNull();
    expect(clearPreviousEdition()).toBe(true);
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('按题库版本隔离同样32题的历史进度和答卷',()=>{
    const old='anime-soul:v2.32:'+(process.env.NEXT_PUBLIC_BASE_PATH || '/');
    localStorage.setItem(old+':draft',JSON.stringify(draft()));
    localStorage.setItem(old+':result',JSON.stringify(result()));
    expect(readDraft()).toBeNull();
    expect(readResult()).toBeNull();
    saveDraft(draft());
    expect(clearPreviousEdition()).toBe(true);
    expect(localStorage.getItem(old+':draft')).toBeNull();
    expect(localStorage.getItem(old+':result')).toBeNull();
    expect(readDraft()).toEqual(draft());
  });

  it('清理时不触及其他仓库的数据', () => {
    const other = 'anime-soul:campus5-v1:/different-project:draft';
    localStorage.setItem(other, 'other');
    clearDraft();
    clearResult();
    expect(localStorage.getItem(other)).toBe('other');
  });
});
