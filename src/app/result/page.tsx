import { Result } from '@/components/result';
import '../result.css';

export const metadata = {
  title: '你的动漫灵魂报告',
  robots: { index: false, follow: false },
};

export default function ResultPage() {
  return <main id="main" className="wrap result-page"><Result /></main>;
}
