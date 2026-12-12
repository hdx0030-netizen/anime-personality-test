import { questions } from '@/data/questions';
import type { Answers } from './model';

// GitHub Pages repositories under the same account share an origin.
const prefix = `anime-soul:campus5-v1:${process.env.NEXT_PUBLIC_BASE_PATH || '/'}`;
export const DRAFT_KEY = `${prefix}:draft`;
export const RESULT_KEY = `${prefix}:result`;
export const MAX_NICKNAME = 24;

export type Draft = { nickname: string; answers: Answers; index: number };
export type LocalResult = { nickname: string; answers: Answers; completedAt: string };

// Preserve the current journey during client-side navigation even in a restricted WebView.
// A null entry masks a stale value that could not be removed from localStorage.
const temporary = new Map<string, string | null>();

function read(key: string): unknown {
  try {
    const raw = temporary.has(key) ? temporary.get(key) : localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: Draft | LocalResult | null): boolean {
  const raw = value === null ? null : JSON.stringify(value);
  try {
    if (raw === null) localStorage.removeItem(key);
    else localStorage.setItem(key, raw);
    temporary.delete(key);
    return true;
  } catch {
    temporary.set(key, raw);
    return false;
  }
}

function isRecord(data: unknown): data is Record<string, unknown> {
  return typeof data === 'object' && data !== null && !Array.isArray(data);
}

function hasValidAnswers(data: unknown): data is Record<string, unknown> & { nickname: string; answers: Answers } {
  if (!isRecord(data) || typeof data.nickname !== 'string' || data.nickname.length > MAX_NICKNAME) return false;
  const answers = data.answers;
  if (!isRecord(answers)) return false;
  const count = Object.keys(answers).length;
  // Answers must form an uninterrupted sequence, even when revisiting earlier questions.
  return count <= questions.length && questions.slice(0, count).every(
    q => Object.hasOwn(answers, q.id) && q.options.some(option => option.id === answers[q.id])
  );
}

export function readDraft(): Draft | null {
  const data = read(DRAFT_KEY);
  if (!hasValidAnswers(data)) return null;
  const { index, answers, nickname } = data;
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 ||
      index >= questions.length || index > Object.keys(answers).length) return null;
  return { index, answers, nickname };
}

export function readResult(): LocalResult | null {
  const data = read(RESULT_KEY);
  if (!hasValidAnswers(data)) return null;
  const { answers, nickname, completedAt } = data;
  if (Object.keys(answers).length !== questions.length || typeof completedAt !== 'string' ||
      !Number.isFinite(Date.parse(completedAt))) return null;
  return { answers, nickname, completedAt };
}

export const saveDraft = (draft: Draft) => write(DRAFT_KEY, draft);
export const saveResult = (result: LocalResult) => write(RESULT_KEY, result);
export const clearDraft = () => write(DRAFT_KEY, null);
export const clearResult = () => write(RESULT_KEY, null);
export const isDraftTemporary = () => temporary.get(DRAFT_KEY) != null;
export const isResultTemporary = () => temporary.get(RESULT_KEY) != null;

// An explicit site-data reset can remove the previous edition as well.
// Never consume old answer IDs or scan keys belonging to neighboring projects.
export function clearPreviousEdition() {
  let ok = true;
  for (const version of ['v2', 'v2.32']) {
    const old = `anime-soul:${version}:${process.env.NEXT_PUBLIC_BASE_PATH || '/'}`;
    for (const kind of ['draft','result']) {
      if (!write(old + ':' + kind, null)) ok = false;
    }
  }
  return ok;
}
