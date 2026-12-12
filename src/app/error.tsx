'use client';
export default function ErrorPage({reset}:{reset:()=>void}){return <main id="main" className="wrap narrow paper prose"><h1>这一页暂时没能打开</h1><p>请稍后重试；答题时已保存的本地进度仍可恢复。</p><button className="button primary" onClick={reset}>重新加载</button></main>;}
