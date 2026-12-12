import { getCharacter } from '@/data/characters';

// Next's Link handles its own prefix. Raw image URLs, canvas and clipboard do not.
export function sitePath(path: `/${string}`) {
  return (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '') + path;
}

export function portraitSrc(id: string, thumbnail = false) {
  const path = getCharacter(id).image;
  return sitePath(thumbnail && path.endsWith('.webp')
    ? `/characters/thumbs/${id}.webp`
    : path as `/${string}`);
}
