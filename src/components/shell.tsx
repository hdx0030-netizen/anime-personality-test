import Link from 'next/link';
import { BookOpen } from 'lucide-react';

export function Header(){
  return <header className="site-header wrap">
    <Link href="/" className="brand" aria-label="动漫人格物语首页">
      <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden>
        <circle cx="24" cy="24" r="19" fill="#7964b9"/>
        <path d="M3 34Q29 33 44 12Q35 34 3 34Z" fill="#fff" />
        <path d="M17 26Q10 29 3 34Q23 36 42 18" stroke="#baade5" strokeWidth="2" strokeLinecap="round"/>
        <path d="M22 9Q23 19 32 19Q23 20 22 30Q21 20 12 19Q21 18 22 9" fill="#ffefd3" />
        <circle cx="38" cy="9" r="3.8" fill="#ffbc68" />
      </svg>
      <span>动漫人格物语<small>ANIME SOUL ARCHIVE</small></span>
    </Link>
    <nav aria-label="网站导航">
      <Link href="/gallery/" prefetch={false}><BookOpen size={16} aria-hidden/>角色图鉴</Link>
      <Link href="/about/" prefetch={false}>关于测试</Link>
    </nav>
  </header>;
}
export function Footer(){
  return <footer className="site-footer wrap"><span>✧　动漫人格物语　/　Vol. 02</span>
    <div><Link href="/privacy/" prefetch={false}>本机数据</Link><Link href="/about/" prefetch={false}>计分说明</Link></div>
    <small>原创娱乐测试 · 非心理诊断 · 非官方联名</small>
  </footer>;
}
