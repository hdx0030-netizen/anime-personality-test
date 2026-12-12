# 测测你是哪个动漫人物 · V2.0.0

**如果你的青春是一部动漫，你会是怎样的角色？**

从教室里的最后几个座位，到毕业那天再走一次熟悉的校园。用 7–10 分钟，做 32 道生活情境选择题，看看自己和哪位动漫角色最像。

[在线测试](https://hdx0030-netizen.github.io/anime-personality-test/) · [部署记录](DEPLOYMENT.md) · [Actions](https://github.com/hdx0030-netizen/anime-personality-test/actions/workflows/deploy.yml)

## 运行画面

下图来自 2026-12-12 正式站点的 Chromium 实测。查看[生产环境验收记录](DEPLOYMENT.md#公网验收记录)和[首次部署](https://github.com/hdx0030-netizen/anime-personality-test/actions/runs/48985961100)。

![首页](docs/release/01-home.png)

| 青春校园 | 人格报告 | 角色图鉴 |
| --- | --- | --- |
| ![答题](docs/release/02-01.png) | ![一条乐](docs/release/03-result.png) | ![图鉴](docs/release/06-gallery.png) |

## 你会经历什么

- 五章故事依次讲述青春校园、友情与羁绊、悄悄心动、一个人的小宇宙、正在长大的我们。选最接近自己真实想法的选项，可以回看改答和刷新续答。
- 根据六维倾向、行为动机与情境选择匹配一个角色，再从另外两部作品中各推荐一位相似角色。相同答案给出相同结果。
- 查看雷达图、实际选择对应的分析、社交与情感倾向、成长建议和毕业结局，按作品或名字浏览图鉴。
- 保存 1080 × 1920 PNG 海报，分享图片或复制首页链接。二维码只编码站点首页，不包含答卷或昵称。

## 8 部作品与 32 位角色

| 作品 | 角色 |
| --- | --- |
| 败犬女主太多了！ | 八奈见杏菜、烧盐柠檬、小鞠知花、温水和彦 |
| Re：从零开始的异世界生活 | 爱蜜莉雅、雷姆、拉姆、菜月昴 |
| 伪恋 | 桐崎千棘、小野寺小咲、橘万里花、一条乐 |
| 孤独摇滚！ | 后藤一里、喜多郁代、伊地知虹夏、山田凉 |
| 辉夜大小姐想让我告白 | 四宫辉夜、白银御行、藤原千花、石上优 |
| 葬送的芙莉莲 | 芙莉莲、菲伦、休塔尔克、辛美尔 |
| 我的青春恋爱物语果然有问题 | 比企谷八幡、雪之下雪乃、由比滨结衣、一色彩羽 |
| 你的名字。 | 宫水三叶、立花泷、奥寺美纪、敕使河原克彦 |

## 本地开发

Next.js 16 App Router、React 19、TypeScript、CSS、Tailwind CSS、Canvas 和本地 WebP。推荐 Node.js 24。Windows 可直接双击 `start-windows.cmd`，也可以在项目根目录运行以下命令。

```sh
npm ci
npm run dev
```

访问 [本机首页](http://127.0.0.1:3000/)。结束开发服务后，运行以下命令测试生产导出。

```sh
npm run check
npx playwright install chromium
npm run test:e2e
npm run test:qr
npm start
```

默认预览 [静态首页](http://127.0.0.1:4173/)。配置子路径后使用终端给出的地址。Windows PowerShell 若限制 npm.ps1，使用 npm.cmd 和 npx.cmd。

## GitHub Pages

在仓库 Settings → Pages 中选择 GitHub Actions。推送到默认分支或在 Actions 手动运行 Deploy GitHub Pages。工作流读取站点的实际基础路径和网址，执行检查和正式构建，只发布 `out/`。详见[部署步骤与更新方法](DEPLOYMENT.md)。

## 隐私和测试边界

昵称选填，不参与匹配。答题和计算在本机浏览器完成，无需登录或数据库。草稿与最近一次结果保存在当前浏览器，可在「本机数据」中清除。持久化被禁用时，刷新可能丢失进度。静态托管服务仍会收到页面和资源请求。

本项目仅供娱乐和自我探索。角色人格参数是本项目的解读，匹配度不能视作心理诊断、科学量表分数或概率。本项目与所列作品无官方合作关系。角色和作品权利归相应权利人。
