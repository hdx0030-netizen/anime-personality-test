'use client';

import { useState, type CSSProperties } from 'react';
import { UserRound } from 'lucide-react';
import type { Character } from '@/lib/model';
import { portraitSrc } from '@/lib/paths';

type Props = { character: Character; small?: boolean; priority?: boolean; thumbnail?: boolean };

export function Portrait({ character, small, priority, thumbnail }: Props) {
  const [failed, setFailed] = useState('');
  const src = portraitSrc(character.id, thumbnail);
  const missing = src === failed || src.endsWith('/pending.svg');
  return <div data-character-id={character.id} data-portrait-state={missing ? 'missing' : 'available'}
    className={`portrait${small ? ' portrait-small' : ''}`}
    style={{ '--portrait': character.color, '--accent': character.accent } as CSSProperties}>
    {missing ? <span className="missing-art" role="img" aria-label={character.name+'的立绘待补充'}>
      <UserRound size={32} aria-hidden />立绘待补充
    </span> :
    /* Static, already optimized WebP, also used in the downloadable card. */
    // eslint-disable-next-line @next/next/no-img-element
    <img key={src} alt={character.name+' · '+character.work} src={src}
      loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : 'auto'}
      onError={() => setFailed(src)} />}
  </div>;
}
