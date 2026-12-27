# Lion Lab · 一个人的造物实验室

30 天，用 Codex 做 6 个小实验，挑 1 个继续打磨，最后办一场个人作品展。

[从第 1 天开始](experiments/01-coffee-physics/) · [30 天任务清单](journal/) · [代表作](masterpiece/) · [作品展](gallery/)

## 实验索引

| 天数 | 实验 | 要试的一个想法 |
| --- | --- | --- |
| 01–03 | [一笔之力](experiments/01-coffee-physics/) | 只画一条斜坡，能把咖啡豆送进杯子吗？ |
| 04–06 | [训练的形状](experiments/02-training-pottery/) | 用六组训练数据塑造一只杯子。 |
| 08–10 | [机器人竞技场](experiments/03-robot-arena/) | 两个教练各写一队，看过败局后能否赢下新地图？ |
| 11–13 | [浮生小镇](experiments/04-little-world/) | 咖啡店临时关门，最先改变行程的是谁？ |
| 15–17 | [空气魔法师](experiments/05-air-magic/) | 挥手吹散一行字，松手让它重新聚拢。 |
| 18–20 | [广州末班车](experiments/06-last-bus/) | 两个人各看半张线索，找到唯一的会合站。 |

第 7、14、21 天回看作品。第 22–28 天打磨代表作，第 29、30 天布展和演示。每天的任务、验收条件和进度都放在 [创作日志](journal/)。

## 怎么开始

这里先放实验方案。每个实验的 README 都有第一条提示词。开始第一天时，可以直接对 Codex 说：

> 读 AGENTS.md、journal/README.md 和 experiments/01-coffee-physics/README.md。只做第 1 天，先让我能画一条线，把一颗咖啡豆送进杯子里。试过成功、出界和重玩后，告诉我怎么运行，还有哪些地方需要我亲自试。

各实验独立选择开发工具，依赖清单、锁文件、启动和测试命令都跟着各自的目录走。根目录无需安装依赖。

## 目录约定

```text
lion-lab/
├── experiments/      六个独立原型，保留原版供回看
├── masterpiece/      选中原型的打磨版
├── gallery/          展览入口、封面和演示
├── journal/          按天记录任务、发现和下一步
├── templates/        新实验和单日记录模板
└── AGENTS.md         Codex 在本仓库的工作方式
```

新实验按编号递增，例如在仓库根目录执行以下命令，再改标题、补计划并更新上方索引。

```sh
cp -R templates/experiment experiments/07-paper-pinball
```

每个实验需要时再建 `src/`、`assets/` 和 `tests/`。可公开的演示素材放在实验内，私有样本放在已忽略的 `data/local/`。日常记录可复制 [日志模板](templates/day.md) 到 `journal/day-01.md`。
