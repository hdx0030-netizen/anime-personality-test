import type { Metadata } from 'next';
import { Quiz } from '@/components/quiz';
import '../quiz.css';

export const metadata: Metadata = { title: '开启你的故事', robots: { index: false, follow: false } };

export default function QuizPage() {
  return <main id="main" className="wrap quiz-wrap"><Quiz /></main>;
}
