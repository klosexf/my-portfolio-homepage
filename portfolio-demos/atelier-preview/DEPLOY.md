# 日常发明室

本目录的 `index.html` 是模板。仓库根目录的 `index.html` 由同步脚本生成，适配 GitHub Pages 的项目路径。产品地址在 `../gallery/products.js` 中维护。

修改脚本、嵌入的演示或音频后，在本目录运行以下命令。构建产物和源码一起提交。

```sh
npm ci
npm run build
for check in scripts/check-*.mjs; do node "$check"; done
```

修改页面或资源后，在仓库根目录同步首页并检查公开文件。

```sh
python3 scripts/sync-homepage.py
preview="$(mktemp -d)"
python3 scripts/sync-homepage.py --check --publish-dir "$preview/my-portfolio-homepage"
python3 scripts/check-gallery-assets.py "$preview/my-portfolio-homepage"
python3 -m http.server 4290 --bind 127.0.0.1 --directory "$preview"
```

本地访问 http://127.0.0.1:4290/my-portfolio-homepage/ 。推送到 main 后，GitHub Actions 只发布生成的公开目录。旧网址会跳到新首页。
