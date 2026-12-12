import type { CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, Clock3, Sparkles } from 'lucide-react';
import { allCharacters, getCharacter } from '@/data/characters';
import { chapters, questions } from '@/data/questions';
import { subtitle } from '@/data/campus-text';
import { sitePath } from '@/lib/paths';
import { Portrait } from '@/components/portrait';
import { Cover, JourneyLinks } from '@/components/cover';
import './home.css';

const featured = ['nukumizu', 'emilia', 'chitoge', 'bocchi', 'kaguya', 'frieren', 'hachiman', 'mitsuha'];
const workCount = new Set(allCharacters.map(c => c.work)).size;

export default function Home() {
  return <main id="main" className="wrap home">
    <section className="hero" aria-labelledby="title">
      <div className="hero-title">
        <div className="eyebrow"><span aria-hidden>✦</span> ANIME SOUL TEST <i/> VOL. 02</div>
        <h1 id="title">测测你是哪个<br/><em>动漫人物<svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden>
          <path d="M3 14Q118 -2 295 8Q185 6 50 16" fill="none" stroke="#ffcd85" strokeWidth="5" strokeLinecap="round"/>
        </svg></em><b>？</b><Sparkles aria-hidden/></h1>
      </div>
      <Cover>
        <Image className="seaside" src={sitePath('/seaside.webp')} alt="" fill unoptimized loading="eager" fetchPriority="high" />
      </Cover>
      <div className="hero-body">
        <p>{subtitle}<br/>
          从 {workCount} 部动漫里，遇见 {allCharacters.length} 种角色人格。</p>
        <div className="hero-meta">
          <span><BookOpen aria-hidden/>{chapters.length} 章 · {questions.length} 道剧情题</span>
          <span><Clock3 aria-hidden/>约 7–10 分钟</span>
        </div>
        <JourneyLinks/>
        <small>仅供娱乐 · 无需登录 · 答案只保存在本机</small>
      </div>
    </section>
    <section className="cast" aria-labelledby="cast-title">
      <div className="cast-heading">
        <h2 id="cast-title">八部作品，八次相遇 <small>THE CAST</small></h2>
        <Link href="/gallery/" prefetch={false}>全部 {allCharacters.length} 位角色 <ArrowUpRight size={16} aria-hidden/></Link>
      </div>
      <div className="cast-list">
        {featured.map((id, i) => {
          const c = getCharacter(id);
          return <Link key={id} href={'/gallery/#'+id} prefetch={false}
            aria-label={c.work+' · 查看'+c.name+'的档案'}
            style={{'--tint':c.accent,'--role':c.color} as CSSProperties}>
            <Portrait character={c} thumbnail/>
            <div className="cast-copy">
              <small>0{i+1}　{c.archetype}</small>
              <h3>{c.name}</h3>
              <p>{c.work}</p>
            </div>
          </Link>;
        })}
      </div>
      <p className="cast-end">从走进教室到毕业那天，答完最后一题，收下一段专属结局和一张可以分享的人格卡。</p>
    </section>
  </main>;
}
