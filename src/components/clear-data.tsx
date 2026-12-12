'use client';
import { useState } from 'react';
import { clearDraft, clearResult, clearPreviousEdition } from '@/lib/browser-storage';
export function ClearData(){
  const [notice,setNotice] = useState('');
  function clear(){
    if(!confirm('清除本机的答题进度和最近一次测试结果？')) return;
    const draft = clearDraft();
    const result = clearResult();
    const previous = clearPreviousEdition();
    setNotice(draft && result && previous ? '已清除本机进度和结果。' : '无法访问本机存储，请在浏览器设置中清除此站点的数据。');
  }
  return <><button type="button" className="button secondary" onClick={clear}>清除进度和结果</button><p role="status">{notice}</p></>;
}
