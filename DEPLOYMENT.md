# GitHub Pages 发布记录 · V2.0.0

## 仓库与状态

| 项目 | 配置或结果 |
| --- | --- |
| 公开仓库 | [hdx0030-netizen/anime-personality-test](https://github.com/hdx0030-netizen/anime-personality-test) |
| 站点首页 | [https://hdx0030-netizen.github.io/anime-personality-test/](https://hdx0030-netizen.github.io/anime-personality-test/) |
| 分支、标签 | main · v2.0.0 |
| Pages 来源 | 已在 GitHub 保存为 GitHub Actions，强制 HTTPS。工作流见 [deploy.yml](.github/workflows/deploy.yml) |
| 本地正式构建 | 2026-12-12 通过。使用目标网址与子路径，生成静态目录索引 |
| GitHub 托管运行 | [首次运行 #1](https://github.com/hdx0030-netizen/anime-personality-test/actions/runs/48985961100) 成功，build 47 秒，deploy 9 秒 |
| 公网验收 | 2026-12-12 22:33–22:37（北京时间），桌面和移动视口均通过 |

## 部署前核对

沿用已验收的五章版本。对照验收包，145 个项目文件与归档一致，含题库、计分、角色档案、静态素材、工作流、测试和更新前说明。发布阶段更新 README、本文和配套截图，未更换应用代码、题库、算法、人物或工作流。

本地已执行安装状态检查、TypeScript、ESLint、22 项单元测试、10 项核心用例、10 万组固定种子模拟、素材解码、生产构建和导出校验。Playwright 在桌面、手机和平板视口通过 36 个用例。另在两种视口复核完整答题、重载恢复、32 个角色资源和下载海报，解码的二维码符合目标首页。以上为本地结果，线上验收单独记录。

## 公网验收记录

2026-12-12 22:32（北京时间）GitHub Actions 为 [af0affb](https://github.com/hdx0030-netizen/anime-personality-test/commit/af0affb96a9b330ae899d73e17da24477e1d44d4) 发布了首次静态站点。远端 [v2.0.0](https://github.com/hdx0030-netizen/anime-personality-test/tree/v2.0.0) 指向相同提交。构建日志确认 22 项单元、10 项核心测试、角色模拟、立绘检查与静态导出通过。首次部署后只更新验收记录与运行截图。

使用 Chromium 159.0.8154.6，分别以 1366 × 940 桌面和 390 × 844 触控视口直接访问公开 HTTPS 地址。两次使用独立浏览器上下文，从首页开始，对照题库逐题选择。无请求替换或预设结果。下载图片由本地解码器检查。

| 检查 | 两种视口的结果 |
| --- | --- |
| 首页、五章与进度 | 首页 HTTP 200，核对 32 个题干和 128 个选项。刷新后恢复并回看修改。未发现横向溢出 |
| 人格结果 | 一条乐 75.5%，菲伦 74.6%，四宫辉夜 73.9%。主匹配、两名跨番角色、六维雷达和结果重载通过 |
| 图鉴 | 8 部作品。逐张解码 32 张 280 × 420 缩略图、32 张 768 × 1152 立绘，核对姓名、作品和路径，档案刷新通过 |
| 下载与分享 | 两份 1080 × 1920 PNG 均下载成功。抽取人物区域，与一条乐源图不透明像素比对，95.72% 在预设容差内。两份二维码均解码为 https://hdx0030-netizen.github.io/anime-personality-test/ |
| 资源和网络 | 桌面和移动各观察到 225、228 个响应，无 404、页面异常或控制台错误。刷新与跳转时 5 次请求被取消，涉及的 4 个不同 URL 单独复查均为 HTTP 200。只观察到同站点的资源读取 |
| 实测范围 | 移动视口为 Chromium 模拟。iOS Safari、安卓真机及微信、QQ 内置浏览器未实测 |

[查看首页](docs/release/01-home.png) · [查看题目](docs/release/02-01.png) · [查看结果](docs/release/03-result.png) · [查看图鉴](docs/release/06-gallery.png)

**依赖维护提醒**　构建日志和本地 npm audit 提示 4 项依赖告警，涉及 Vitest、@vitest/mocker、Tinypool、Sharp，合计 2 严重、1 高、1 中。npm audit --omit=dev 在此次锁文件上返回 0 项。ESLint 9 另有维护期提示。发布产物仅为静态目录。本次保留验收版本的依赖锁定，建议单独评估工具链升级并回归测试，再处理外部提交或不受信任的图像。

## 流程与路径

1. 在仓库 Settings → Pages → Build and deployment 将 Source 设为 GitHub Actions。无需选择 gh-pages 分支。
2. 通过正常提交推送至仓库默认分支。也可以在 Actions → Deploy GitHub Pages → Run workflow 选择默认分支运行。
3. 构建任务在 Ubuntu 上安装 Node.js 24，从 configure-pages 读取 `base_path` 和 `base_url`，运行 `npm ci` 与 `npm run check`。检查或构建失败时不会进入部署任务。
4. 上传 `out/` 并通过 GitHub Pages 官方部署步骤发布。检查部署任务给出的 page_url，确认与页面链接和海报 QR 相同。更换域名或仓库名后重新构建。
5. 访问首页及 quiz/、gallery/、result/。完成一轮测试后刷新结果，确认跨番图片和六维图谱可用。下载 PNG，在另一设备扫码并验证打开首页。

Next.js 使用静态导出、尾随斜杠和本地图像。无需服务端运行时、数据库或客户端密钥。下方命令用于在 Windows PowerShell 按本仓库路径复现。

```powershell
npm.cmd ci
$env:NEXT_PUBLIC_BASE_PATH = '/anime-personality-test'
$env:NEXT_PUBLIC_SITE_URL = 'https://hdx0030-netizen.github.io/anime-personality-test/'
npm.cmd run check
npx.cmd playwright install chromium
npm.cmd run test:e2e
npm.cmd start
```

预览地址为 [本机项目页](http://127.0.0.1:4173/anime-personality-test/)。本机从根路径开发时可清除这两个环境变量。无正式地址时，海报不生成二维码。

## 后续更新

从远程仓库克隆或进入已有克隆，先同步默认分支。修改后执行 `npm run check`，检查 `git status` 和 `git diff`，只添加预期文件。正常提交后执行 `git push origin main`。在 [Actions](https://github.com/hdx0030-netizen/anime-personality-test/actions/workflows/deploy.yml) 检查 build 和 deploy。保留既有版本标签，后续正式版本另建新标签。若需回退，使用新提交还原改动。

不得提交本地密钥、环境文件、缓存、开发日志、历史归档或未经筛选的原始素材。不要在仓库中提交编译结果。
