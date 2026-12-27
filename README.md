# 🦁 Lion Lab · 一个人的造物实验室

一个仓库，九个实验室。第一季用 30 天做 6 个小实验，选出一件代表作，办一场线上作品展。

[🏛️ 作品展览馆](gallery/) · [30 天创作日志](journal/) · [代表作](masterpiece/) · [给 Codex 的协作说明](AGENTS.md)

## 正在展出 · 一笔之力

[![软弹贴着斜坡滚动，硬弹跳出三段弧线。两颗咖啡豆都落入杯中。](game-lab/01-coffee-physics/assets/compare.webp)](https://lion-lab-coffee-drop.zexincaicai345914.chatgpt.site/)

[试玩 Day 02 · 弹力实验](https://lion-lab-coffee-drop.zexincaicai345914.chatgpt.site/) · [试玩 Day 01 · 经典版](https://lion-lab-coffee-drop.zexincaicai345914.chatgpt.site/?day=1) · [源码与测试](game-lab/01-coffee-physics/)

**下一步是 Day 03。** 在同一关里加一块挡板，留下一次能重放的险胜。可直接对 Codex 说「进入 Day 03」，从[游戏实验室](game-lab/)继续。

## 九个实验室

| 入口 | 方向 | 已排期的实验或备选题 |
| --- | --- | --- |
| 🎮 [Game Lab](game-lab/) | 游戏实验室 | [一笔之力](game-lab/01-coffee-physics/) 01–03 · [广州末班车](game-lab/06-last-bus/) 18–20 |
| 🤖 [Agent Lab](agent-lab/) | AI 智能体实验室 | [机器人竞技场](agent-lab/03-robot-arena/) 08–10 |
| 🧪 [Science Lab](science-lab/) | 科学模拟实验室 | 双星引力场 · 备选 |
| 🎨 [Creative Lab](creative-lab/) | 创意编程实验室 | [空气魔法师](creative-lab/05-air-magic/) 15–17 |
| 🛠️ [Tools Lab](tools-lab/) | 实用工具实验室 | 截图拼贴台 · 备选 |
| 📊 [Data Lab](data-lab/) | 数据分析实验室 | [训练的形状](data-lab/02-training-pottery/) 04–06 |
| 🌍 [Simulation Lab](simulation-lab/) | 虚拟世界实验室 | [浮生小镇](simulation-lab/04-little-world/) 11–13 |
| ⚡ [Automation Lab](automation-lab/) | 自动化实验室 | 周报整理器 · 备选 |
| 🚀 [Startup Lab](startup-lab/) | 商业产品实验室 | 预约小页 · 备选 |

每间实验室都放了一道可以动手验证的问题和启动提示。四个备选题可以单独启动，暂时不占用第一季的天数。第 7、14、21 天复盘，第 22–28 天打磨代表作，最后两天布展与演示。是否亲自体验由你在[日程](journal/)里勾选。

## 本地打开

无需安装仓库级依赖。使用 Node.js 20 或更高版本运行下列命令，双击生成的 `gallery/dist/index.html` 即可浏览展馆。在线试玩与 GitHub 链接需要网络。

```sh
node scripts/check-links.mjs
node gallery/build.mjs
```

每个实验的启动、测试与素材说明在自己的目录里。新项目沿用全仓库递增的实验编号。举例来说，决定做双星引力场后，可从根目录执行

```sh
cp -R templates/experiment science-lab/07-binary-stars
```

填写[实验模板](templates/experiment/)，在所属实验室加入口并更新[展馆目录](gallery/catalog.mjs)。每天的记录可以从[日志模板](templates/day.md)复制到 `journal/day-03.md`。私有样本放在实验内已忽略的 `data/local/`，展馆只使用可公开的素材。
