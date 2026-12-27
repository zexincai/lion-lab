# 🏛️ Gallery · 在线作品展览馆

[九个实验室](../README.md) · [30 天创作日志](../journal/) · [代表作](../masterpiece/)

![Lion Lab 狮子工作台](assets/studio.svg)

## 现在可以玩

- [一笔之力 · Day 02](https://lion-lab-coffee-drop.zexincaicai345914.chatgpt.site/)　软弹和硬弹沿同一条斜坡出发，比较哪一颗跳得高。
- [一笔之力 · Day 01](https://lion-lab-coffee-drop.zexincaicai345914.chatgpt.site/?day=1)　画一条线，把咖啡豆送进杯子。

九张实验室卡片可以展开，查看实验问题、项目方案和对应的挑战日。已上线、已排期和备选分别标记。展柜只列出已发布的可玩版本。

## 打开展馆

在仓库根目录运行以下命令。需要 Git 和 Node.js 20 或更高版本，无需安装 npm 依赖。

```sh
node scripts/check-links.mjs
node --check gallery/visits.js
node gallery/build.mjs
```

双击生成的 `gallery/dist/index.html`。也可以用 `python3 -m http.server 3000 --bind 127.0.0.1 --directory gallery/dist` 启动本地服务，然后访问 [本地展馆](http://localhost:3000/)。

展馆单文件内含插图、截图、交互代码和日程，可以离线浏览。试玩和源码分别链接到已发布的游戏与 GitHub，需要联网。构建时会检查实验目录、编号、图标、站内跳转目标、日程及验收项。构建不检测外部站点的可用性。

## 上架作品

1. 在对应实验室目录保留项目源码、测试和封面。先更新实验室的 README 与根索引。
2. 在 [目录数据](catalog.mjs) 的对应条目填入项目名和简介。日程中的三日项目另填 `folder` 和起始日 `start`。未排期的备选题省略这两项。
3. 当前展柜展示[一笔之力](../game-lab/01-coffee-physics/)的两个版本。为这款游戏增加版本时，将日号、标题、描述、截图文件名和可玩地址加到 `editions` 首位。新游戏上架时还需在 [构建脚本](build.mjs) 中添加对应作品的封面目录和入口。
4. 日程从[创作日志](../journal/README.md)生成，保留标题、任务、亲自验证三行结构。再次构建，检查手机窄屏、弹窗关闭、日程定位和每个试玩链接。发布时仅使用 `gallery/dist/` 下的构建结果。

第 29 天更新六个原型和代表作的展位。第 30 天按一分钟的节奏演示，留下最有趣的一次失败和调整前后的对比。
