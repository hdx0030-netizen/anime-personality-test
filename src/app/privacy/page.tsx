import { ClearData } from '@/components/clear-data';

export const metadata={title:'本机数据'};
export default function Privacy(){
  return <main id="main" className="wrap narrow"><article className="paper prose">
    <span className="eyebrow">ON THIS DEVICE</span><h1>你的答题记录</h1>
    <p>测试在这个浏览器里完成。网站只在本机保存选填昵称、进度、选择和最近一次完成时间，不向测试创建者发送答题记录。</p>
    <h2>谁能看到结果？</h2>
    <p>同一浏览器资料中的其他使用者也能看到。共享设备上建议测试后清除。浏览器可能禁用或清理本地存储，届时进度可能丢失。新结果会覆盖旧结果。新版题目已调整，不会读取旧版答卷。下方按钮也会清除本站上一静态版的进度和结果。</p>
    <p>站点托管服务会收到加载网页和图片所需的网络请求。访问同一个域名的其他站点项目时，请留意它们可能共用同一浏览器存储空间。</p>
    <h2>分享时会发送什么？</h2>
    <p>分享卡上只有角色与性格摘要。复制链接只会复制测试首页地址，朋友看不到你的选择。自行下载或分享的文件需在相应设备或应用中另行删除。</p>
    <ClearData/>
  </article></main>;
}
