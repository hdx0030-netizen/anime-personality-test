import { useId } from 'react';
import { dimensions, type Vector } from '@/lib/model';

export function Radar({ scores }: { scores: Vector }) {
  const fill = useId();
  const center = 164;
  const radius = 107;
  const point = (index: number, length: number) => {
    const angle = (index * 60 - 90) * Math.PI / 180;
    return [center + Math.cos(angle) * length, center + Math.sin(angle) * length];
  };
  const points = dimensions.map((d, i) => point(i, radius * scores[d.key] / 100));
  const labels = dimensions.map(d => `${d.label}${scores[d.key]}分`).join('，');
  return (
    <svg className="radar" viewBox="0 0 328 328" role="img" aria-label={`六维人格图谱，${labels}`}>
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="var(--role, #7862ae)" stopOpacity=".54" />
          <stop offset="1" stopColor="var(--tint, #e5b8cb)" stopOpacity=".4" />
        </linearGradient>
      </defs>
      {[1, .75, .5, .25].map(r => (
        <polygon key={r} points={dimensions.map((_, i) => point(i, radius * r).join(',')).join(' ')}
          fill={r === 1 ? '#faf9fd' : 'none'} stroke="#dedce8" />
      ))}
      {dimensions.map((d, i) => {
        const [x, y] = point(i, radius);
        return <line key={d.key} x1={center} y1={center} x2={x} y2={y} stroke="#e5dfef" />;
      })}
      <polygon points={points.map(p => p.join(',')).join(' ')} fill={`url(#${fill})`} stroke="var(--role, #7862ae)" strokeWidth="2" />
      {dimensions.map((d, i) => {
        const [x, y] = point(i, 140);
        return <g key={d.key}>
          <circle cx={points[i][0]} cy={points[i][1]} r="4" fill="var(--role, #7862ae)" stroke="white" strokeWidth="1.5" />
          <text x={x} y={y - 3} textAnchor="middle" fill="#524f6c" fontSize="12">{d.short}</text>
          <text x={x} y={y + 14} textAnchor="middle" fill="var(--role-ink, #584570)" fontSize="14" fontWeight="600">{scores[d.key]}</text>
        </g>;
      })}
    </svg>
  );
}
