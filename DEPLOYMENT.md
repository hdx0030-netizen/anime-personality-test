# GitHub Pages 发布记录 · V2.0.0

## 仓库与状态

| 项目 | 配置或结果 |
| --- | --- |
| 公开仓库 | [hdx0030-netizen/anime-personality-test](https://github.com/hdx0030-netizen/anime-personality-test) |
| 站点首页 | [https://hdx0030-netizen.github.io/anime-personality-test/](https://hdx0030-netizen.github.io/anime-personality-test/) |
| 分支、标签 | main · v2.0.0 |
| Pages 来源 | 已在 GitHub 保存为 GitHub Actions，强制 HTTPS。工作流见 [deploy.yml](.github/workflows/deploy.yml) |
| 本地正式构建 | 2026-12-12 通过。使用目标网址与子路径，生成静态目录索引 |
| GitHub 托管运行 | 每次推送以 [Actions 运行记录](https://github.com/hdx0030-netizen/anime-personality-test/actions/workflows/deploy.yml) 为准 |
| 公网验收 | 首轮结果在部署完成后补录。复核方法见下方步骤 5 |

## 部署前核对

沿用已验收的五章版本。对照验收包，145 个项目文件与归档一致，含题库、计分、角色档案、静态素材、工作流、测试和更新前说明。发布阶段更新 README、本文和配套截图，未更换应用代码、题库、算法、人物或工作流。

本地已执行安装状态检查、TypeScript、ESLint、22 项单元测试、10 项核心用例、10 万组固定种子模拟、素材解码、生产构建和导出校验。Playwright 在桌面、手机和平板视口通过 36 个用例。另在两种视口复核完整答题、重载恢复、32 个角色资源和下载海报，解码的二维码符合目标首页。以上为本地结果，线上验收单独记录。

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
