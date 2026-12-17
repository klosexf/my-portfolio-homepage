# Xiaofeng 作品展厅

本目录保留上一版展厅的实现。新版[日常发明室](../atelier-preview/DEPLOY.md)沿用产品目录 `products.js` 和部分资源。旧入口 `portfolio-demos/demo-a-macos-desktop.html` 会自动前往新版首页。

访客点击进入后经过走廊过渡，横向浏览六款产品。当前顺序为 Repaste、WidgetToDo、UIpicks、Timeglow、Readless、MindMap AI，展厅、总览、详情切换和底部导航共用此顺序。当前作品自动演示，展开和返回共用同一个播放层。展签展示产品名称、类别和一句话简介。底部导航整合箭头、产品切换、位置与全部作品入口，总览采用响应式网格并保留当前作品位置。

2026-11-13 加入 Timeglow，产品页为 `products/timeglow/index.html`（已确定的浅色 A 版），展厅复用其四段首屏演示。窄屏作品导航可以横向滚动，当前作品会自动进入可见区域。产品来源与副本维护方式见 `products/timeglow/README.md`。

墙面、地面及画框使用当前产品的品牌色。

资源从脚本自身地址计算站点根目录，兼容 GitHub Pages 项目路径。
