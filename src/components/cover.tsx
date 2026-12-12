'use client';

import { useState, useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { getCharacter } from '@/data/characters';
import { Portrait } from './portrait';

const covers = ['yanami', 'raku', 'kita', 'rem', 'chika', 'stark', 'yukino', 'taki'];
const twoDigits = (i:number) => String(i).padStart(2,'0');

export function Cover({ children }:{children:ReactNode}) {
  const [index, setIndex] = useState(0);
  const start = useRef<{x:number;y:number}|null>(null);
  const c = getCharacter(covers[index]);
  function turn(delta:number) {
    setIndex(i=>(i+delta+covers.length)%covers.length);
  }
  return <section className="cover" aria-label="本期封面角色" onKeyDown={event=>{
    if(event.key==='ArrowRight') turn(1);
    if(event.key==='ArrowLeft') turn(-1);
  }}>
    <div className="cover-art"
      onTouchStart={e=>{
        const finger=e.touches[0];
        start.current=e.touches.length===1 ? { x:finger.clientX, y:finger.clientY } : null;
      }}
      onTouchCancel={()=>{start.current=null;}}
      onTouchEnd={e=>{
        if(!start.current || !e.changedTouches.length) return;
        const dx=e.changedTouches[0].clientX-start.current.x;
        const dy=e.changedTouches[0].clientY-start.current.y;
        start.current=null;
        if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*2) turn(dx>0?-1:1);
      }}>
      {children}
      <Portrait key={c.id} character={c} priority/>
      <span className="cover-index">{twoDigits(index+1)} <i/> {twoDigits(covers.length)}</span>
      <div className="cover-name" aria-live="polite" aria-atomic>
        <span>{c.work}</span>
        <strong>{c.name}</strong>
      </div>
      <div className="cover-nav">
        <button aria-label="上一位封面角色" onClick={()=>turn(-1)}><ChevronLeft aria-hidden/></button>
        <button aria-label="下一位封面角色" onClick={()=>turn(1)}><ChevronRight aria-hidden/></button>
      </div>
    </div>
  </section>;
}

export function JourneyLinks() {
  const [progress, setProgress] = useState({next:0, result:false});
  useEffect(()=>{
    let active = true;
    async function refresh(){
      const { readDraft,readResult } = await import('@/lib/browser-storage');
      const draft = readDraft();
      if(active) setProgress({next:draft ? draft.index+1 : 0, result:Boolean(readResult())});
    }
    void refresh();
    window.addEventListener('pageshow',refresh);
    window.addEventListener('storage',refresh);
    return ()=>{
      active=false;
      window.removeEventListener('pageshow',refresh);
      window.removeEventListener('storage',refresh);
    };
  },[]);
  return <div className="home-actions">
    <Link href="/quiz/" className="button primary hero-button">
      {progress.next ? '继续第 '+progress.next+' 题' : '开始测试'} <ArrowRight size={20} aria-hidden/>
    </Link>
    {progress.result && <Link href="/result/">上次结果</Link>}
  </div>;
}
