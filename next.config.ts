import type { NextConfig } from 'next';

const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').trim().replace(/\/+$/, '');
if (basePath && !/^(?:\/(?!\.{1,2}(?:\/|$))[\w.-]+)+$/.test(basePath)) {
  throw new Error('NEXT_PUBLIC_BASE_PATH 须留空或采用 /仓库名 形式（仓库名使用英文字母、数字、点、下划线或短横线）');
}

const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
let siteUrl = '';
if (configured) {
  const url = new URL(configured);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
      url.pathname.replace(/\/+$/, '') !== basePath || !url.hostname.includes('.') ||
      /(?:^|\.)(?:localhost|local|invalid|test|example)$|^\d+\.\d+\.\d+\.\d+$/i.test(url.hostname)) {
    throw new Error('NEXT_PUBLIC_SITE_URL 需要使用与站点路径一致的公开 HTTPS 地址');
  }
  siteUrl = url.origin + basePath + '/';
}

const config: NextConfig = {
  output: 'export',
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_SITE_URL: siteUrl },
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
  poweredByHeader: false,
};
export default config;
