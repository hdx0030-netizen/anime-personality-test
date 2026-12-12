'use client';

import { useEffect, useState, useRef, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Search, X } from 'lucide-react';
import { allCharacters } from '@/data/characters';
import { dimensions, type Character } from '@/lib/model';
import { Portrait } from './portrait';

const works = Array.from(new Set(allCharacters.map(c => c.work)));
const number = (n:number) => String(n).padStart(2,'0');
const fold = (text:string) => text.toLowerCase().replace(/\s/g,'');
const notes = [
  ['行为动机与价值观', [['核心动机','motivation'], ['内在价值观','values']]],
  ['相处方式与压力反应', [
    ['社交方式','socialStyle'], ['情感表达','expressionStyle'],
    ['面对压力','stress'], ['处理冲突','conflict'],
  ]],
  ['性格优势与成长建议', [['性格优势','strength'], ['成长空间','growth'], ['可以试试','advice']]],
] as const;

function theme(c:Character) {
  return { '--color':c.color, '--tone':c.accent } as CSSProperties;
}

function Dossier({ character:c }:{character:Character}) {
  return <div className="sheet" key={c.id}>
    <div className="photo"><Portrait character={c} priority/></div>
    <div className="bio">
      <span className="profile-work">{c.work}</span>
      <div className="profile-title">
        <h2 id="profile-name">{c.name}</h2>
        <span lang="ja">{c.japanese}</span>
      </div>
      <div className="profile-type">
        <span className="profile-color" title={'主题色 '+c.color} aria-label={'主题色 '+c.color} role="img"/>
        {c.archetype}
      </div>
      <div className="traits">{c.tags.map(t=><span key={t}>{t}</span>)}</div>
      <p>{c.description}</p>
      <div className="profile-stats" aria-label="角色六维参数" role="group">
        {dimensions.map(d=><div key={d.key} className="profile-stat">
          <span>{d.label}</span>
          <span aria-hidden><i style={{width:c.vector[d.key]+'%'}}/></span>
          <b>{c.vector[d.key]}</b>
        </div>)}
      </div>
      <div className="profile-notes">
        {notes.map(([title,fields])=><details key={title}>
          <summary>{title}<ChevronDown size={16} aria-hidden/></summary>
          <dl>
            {fields.map(([name,key])=><div key={key}>
              <dt>{name}</dt><dd>{c[key]}</dd>
            </div>)}
          </dl>
        </details>)}
      </div>
      <blockquote>{c.message}</blockquote>
      <small>本站角色解读仅供娱乐，六维参数为创作性设定。</small>
    </div>
  </div>;
}

export function Gallery() {
  const [work,setWork] = useState('');
  const [keyword,setKeyword] = useState('');
  const [active,setActive] = useState<Character|null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const term = fold(keyword);
  const list = allCharacters.filter(c => (!work || c.work===work) &&
    [c.name,c.japanese,c.work,c.id,c.archetype,...c.tags].some(s => fold(s).includes(term)));

  useEffect(()=>{
    function readHash(){
      const c = allCharacters.find(x=>x.id===location.hash.slice(1));
      if(c) {
        setActive(c);
        setKeyword('');
        setWork('');
      } else {
        dialog.current?.close();
      }
    }
    readHash();
    window.addEventListener('hashchange',readHash);
    return ()=>window.removeEventListener('hashchange',readHash);
  },[]);

  useEffect(()=>{
    const el=dialog.current;
    if(!active||!el) return;
    if(!el.open) el.showModal();
    if(scrollArea.current) scrollArea.current.scrollTop=0;
  },[active]);

  function show(c:Character){
    setActive(c);
    history.replaceState(history.state,'','#'+c.id);
  }

  function reset(){
    setKeyword('');
    setWork('');
  }

  const index = active ? list.indexOf(active) : -1;
  function step(n:number){
    if(list.length>1) show(list[(index+n+list.length)%list.length]);
  }

  return <>
    <div className="filters">
      <label className="lookup"><Search size={17} aria-hidden/>
        <input type="search" placeholder="角色、作品或关键词" aria-label="搜索角色"
          autoComplete="off" value={keyword} onChange={e=>setKeyword(e.target.value)}/>
      </label>
      <select aria-label="筛选作品" value={work} onChange={e=>setWork(e.target.value)}>
        <option value="">全部作品</option>
        {works.map(w=><option key={w}>{w}</option>)}
      </select>
      <div className="filter-count">
        <span role="status">共 {list.length} 位角色</span>
        {(work||keyword) && <button onClick={reset}><X size={15} aria-hidden/>清空筛选</button>}
      </div>
    </div>
    <section className="album" aria-label="角色列表">
      {works.map((title,workIndex)=>{
        const entries=list.filter(c=>c.work===title);
        if(!entries.length) return null;
        return <section key={title} className="work-group" aria-label={title}>
          <h2><small>{number(workIndex+1)}</small>{title}</h2>
          <div className="work-grid">
            {entries.map(c=><button type="button" className="entry" key={c.id} style={theme(c)}
              onClick={()=>show(c)} aria-label={'查看'+c.name+'的档案'} aria-haspopup="dialog">
              <div className="photo">
                <span aria-hidden>#{number(allCharacters.indexOf(c)+1)}</span>
                <Portrait character={c} thumbnail priority={list.indexOf(c)<2}/>
              </div>
              <div className="entry-caption">
                <h3>{c.name}</h3>
                <p>{c.archetype}</p>
              </div>
            </button>)}
          </div>
        </section>;
      })}
      {!list.length && <p className="empty-album">没有找到相符的角色。试试更短的名字，或选择全部作品。</p>}
    </section>
    <dialog ref={dialog} className="profile" aria-labelledby="profile-name"
      onKeyDown={e=>{if(e.key==='ArrowRight') step(1); if(e.key==='ArrowLeft') step(-1);}}
      onClick={e=>{if(e.target===dialog.current) dialog.current.close();}}
      onClose={()=>{
        setActive(null);
        if(location.hash) history.replaceState(history.state,'',location.pathname+location.search);
      }}>
      {active && <div className="profile-frame" style={theme(active)}>
        <button className="profile-close" aria-label="关闭档案" onClick={()=>dialog.current?.close()}><X aria-hidden/></button>
        <div ref={scrollArea} className="profile-content" tabIndex={0}>
          <Dossier character={active}/>
        </div>
        <div className="profile-nav">
          <button disabled={list.length<2} onClick={()=>step(-1)}><ArrowLeft size={16} aria-hidden/>上一位</button>
          <small aria-live="polite"><span className="sr-only">{active.name}</span>{index+1} / {list.length}</small>
          <button disabled={list.length<2} onClick={()=>step(1)}>下一位<ArrowRight size={16} aria-hidden/></button>
        </div>
      </div>}
    </dialog>
  </>;
}
