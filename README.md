# xskong 0o0

个人网站 · Photography / Paper Cutting / Mix / Wander

## 本地预览

解压 ZIP，双击 `index.html`。所有字体与图片均为本地独立文件。

也可在本项目目录运行：

```bash
python3 -m http.server 8000
```

浏览器打开 http://localhost:8000/ 。该方式与 GitHub Pages 一样，通过 JSON 动态加载。

## 新增素材

- Photography — `assets/photography/`：图片。
- Paper Cutting — `assets/paper-cutting/`：剪纸图片。
- Mix — `mix/`：独立 HTML 页面（支持子目录）。页面标题、标签、日期从 HTML 自动提取；不需要修改 JS。
- Wander — 自动随机展示其他三个栏目的作品，无需单独维护。

放入素材后，在项目根目录运行：

```bash
python3 scripts/update_catalog.py
```

摄影与剪纸索引脚本自动扫描素材目录，生成 `data/catalog.json` 和本地预览所用的 `data/catalog.js`，
不需要改 HTML、CSS 或 JS。

可选：在 `data/metadata.json` 中以素材相对路径为键，填写 title、alt、date (YYYY-MM-DD)、note、order。
没有配置的图片也会被自动加入。删除素材后运行脚本即可更新索引。
新素材新增前请检查照片隐私和 EXIF 位置等信息。

## GitHub Pages

把 ZIP **解压后的内容**上传到网站仓库根目录，保留文件夹结构；不要整个外层目录套进去。
已有 index.html 用新版替换。更新照片时，将新增素材与重新生成的 data/catalog.json、
data/catalog.js 一并提交。保持现有 Pages 分支部署设置即可。

摄影与剪纸仍采用提交前生成的索引；Mix 在正式网站上会通过公开 GitHub API 自动发现 main 分支 mix/ 下的 HTML 页面，并读取部署后的标题、标签及日期。无需登录、Token 或数据库。

## 目录

```
index.html
css/style.css
js/app.js
fonts/
assets/photography/
assets/paper-cutting/
assets/mix/
data/metadata.json
data/catalog.json
data/catalog.js
scripts/update_catalog.py
```

初始作品是用户提供的 6 张照片和从原始合集精确裁切出的 12 张独立剪纸作品（无损 WebP）。
若 GitHub 仓库仍留有旧版 `assets/paper-cutting/411.jpeg`，可删除它；metadata 中已将该旧路径隐藏，避免重新扫描时重复显示。
图片未在 HTML 或 JavaScript 中编码；摄影标题为暂定描述性标题，可自由修改；剪纸不设可见标题，只保留无障碍描述。

## Mix：HTML 页面索引

直接将独立 .html 或 .htm 文件放进根目录 `mix/`，提交到 GitHub main 分支，等 Pages 部署完成后刷新 Mix。
支持子目录、按日期倒序、分类筛选、搜索、点击打开，以及 Wander 随机发现。
分类取自各页面的实际标签，不在程序里写死。

类似 Merry Muse Explore，可选在页面的 head 内设置：

```html
<title>A quiet day</title>
<meta name="description" content="A small fragment of life.">
<meta name="tags" content="Life, Art">
<meta name="date" content="2026-12-28">
```

日期优先使用页面 metadata 或 YYMMDD / YYYY-MM-DD 文件名前缀；都没有时，线上尝试读取文件在 GitHub 上的首次提交日期。
没有明确标签时，页面仍会出现在 All 中。页面全部从你自己的文件动态发现，未放入虚构的生活文章。

**只在本地预览或需要离线备用索引时**运行：

```bash
python3 scripts/update_mix.py
```

这会自动更新 `mix/pages.json` 与 `mix/pages.js`；线上 API 不可用或限流时也能使用该索引。
因为本地 HTML 无法直接枚举磁盘目录，新增 HTML 后请运行脚本再预览。
可从 `templates/mix-page.html` 复制一个模板到 mix/ 并替换标题和正文。

### Mix 私人页面（仅隐藏入口）

在需要隐藏的 HTML 页面的 `<head>` 中添加：

```html
<meta name="tag" content="private">
```

已有标签时也可以把 `private` 加到逗号分隔的标签列表。普通页面无需改动。

- 进入 Mix，默认不显示 private 页面；搜索、筛选标签和页面数量也不包含它们。
- 连续三击视窗左下角（约 48 × 48 px，1200 ms 内）切换显示，再三击隐藏。手机可直接连点。
- 刷新或重新进入 Mix 默认隐藏。Wander 始终不展示私人页面。
- 线上索引自动读取标签；本地预览或更新备用索引时运行 `python3 scripts/update_mix.py`。

注意：GitHub Pages 是公开静态网站。此功能只是隐藏列表入口，并非身份验证、访问控制或加密。知道直接链接、检查源码或查看公开仓库仍可访问页面。请勿上传真正敏感的内容。
