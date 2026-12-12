import { type Character } from '@/lib/model';
import { project } from '@/lib/traits';
import { profiles } from './profiles';
import { patterns } from './patterns';

export const mainCharacters: Character[] = Object.entries(profiles).map(([id, profile]) => {
  const pattern = patterns[id];
  return { ...profile, id, pattern, vector: project(pattern), image: `/characters/main/${id}.webp` };
});
export const allCharacters = mainCharacters;
const index = new Map(mainCharacters.map(c => [c.id,c]));
export function getCharacter(id: string): Character {
  const character = index.get(id);
  if (!character) throw new Error('未知角色');
  return character;
}
