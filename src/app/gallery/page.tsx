import { allCharacters } from '@/data/characters';
import { Gallery } from '@/components/gallery';
import './gallery.css';

export const metadata = { title:'角色图鉴' };

export default function GalleryPage() {
  const count = new Set(allCharacters.map(c => c.work)).size;
  return <main id="main" className="wrap gallery">
    <span className="eyebrow">CHARACTER INDEX　/　{allCharacters.length}</span>
    <h1>角色图鉴</h1>
    <p>{count} 部作品，{allCharacters.length} 种角色人格。点开一位角色，看看相似的选择背后，藏着怎样不同的心意。</p>
    <Gallery/>
  </main>;
}
