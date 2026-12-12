import type { Metadata } from 'next';
import { Header,Footer } from '@/components/shell';
import './globals.css';
export const metadata:Metadata={title:{default:'测测你是哪个动漫人物 · 动漫人格物语',template:'%s · 动漫人格物语'},description:'在动漫的世界里，总有一个与你灵魂相似的人。32道原创剧情选择题，开启你的动漫人格之旅。',robots:{index:true,follow:true}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="zh-CN" data-scroll-behavior="smooth"><body><a className="skip-link" href="#main">跳至内容</a><Header/>{children}<Footer/></body></html>;}
