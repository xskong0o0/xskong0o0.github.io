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
- Mix — `assets/mix/`：图片或 UTF-8 的 .txt / .md 随记（按纯文本呈现）。
- Wander — 自动随机展示其他三个栏目的作品，无需单独维护。

放入素材后，在项目根目录运行：

```bash
python3 scripts/update_catalog.py
```

脚本自动扫描目录，生成 `data/catalog.json` 和本地预览所用的 `data/catalog.js`，
不需要改 HTML、CSS 或 JS。

可选：在 `data/metadata.json` 中以素材相对路径为键，填写 title、alt、date (YYYY-MM-DD)、note、order。
没有配置的图片也会被自动加入。删除素材后运行脚本即可更新索引。
新素材新增前请检查照片隐私和 EXIF 位置等信息。

## GitHub Pages

把 ZIP **解压后的内容**上传到网站仓库根目录，保留文件夹结构；不要整个外层目录套进去。
已有 index.html 用新版替换。更新照片时，将新增素材与重新生成的 data/catalog.json、
data/catalog.js 一并提交。保持现有 Pages 分支部署设置即可。

GitHub Pages 是静态站点，不提供目录自动枚举，因此目录扫描在提交之前执行。
不建议依赖 GitHub API：本网站无需登录、Token、数据库或第三方服务。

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
