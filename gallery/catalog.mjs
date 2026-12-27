// A numbered folder connects an experiment to its source. Ideas have no assigned days.
export const labs = [
  {
    id: 'game', title: '游戏实验室', projects: [
      { folder: '01-coffee-physics', start: 1, name: '一笔之力', note: '只画一条斜坡，把咖啡豆送进杯里。试试两档弹力，看哪一条轨迹更合心意。', featured: true },
      { folder: '06-last-bus', start: 18, name: '广州末班车', note: '两个人轮流看同一部手机，各自拿到半张线索。末班车发车前，能约好在哪一站见吗？' }
    ]
  },
  {
    id: 'agent', title: 'AI 智能体实验室', projects: [
      { folder: '03-robot-arena', start: 8, name: '机器人竞技场', note: '两名 AI 教练各带一队。一队追最近的豆子，另一队预判对手的路线。让输家看一场回放，再到新地图上复赛。' }
    ]
  },
  {
    id: 'science', title: '科学模拟实验室', projects: [
      { name: '双星引力场', note: '固定总质量和两颗星之间的距离，把质量比从 1∶1 调到 3∶1。观察哪个轨道会缩小，找出两颗星共同绕行的点。' }
    ]
  },
  {
    id: 'creative', title: '创意编程实验室', projects: [
      { folder: '05-air-magic', start: 15, name: '空气魔法师', note: '用指尖拨开一片星尘，松手后让它慢慢拼成一个字。快扫和慢绕会留下怎样不同的笔触？' }
    ]
  },
  {
    id: 'tools', title: '实用工具实验室', projects: [
      { name: '截图拼贴台', note: '把宽窄不同的截图拖进浏览器，换好顺序，拼成一张等宽长图。所有图片都留在本机。' }
    ]
  },
  {
    id: 'data', title: '数据分析实验室', projects: [
      { folder: '02-training-pottery', start: 4, name: '训练的形状', note: '用六组训练数据做一只虚拟陶杯。重量决定杯身的宽窄，次数决定刻纹的疏密。只加重一组，杯子会在哪一圈鼓起来？' }
    ]
  },
  {
    id: 'simulation', title: '虚拟世界实验室', projects: [
      { folder: '04-little-world', start: 11, name: '浮生小镇', note: '把四个人的一天压缩成一分钟。让咖啡店在中午临时关门，重放这一天，看看谁先改变了计划。' }
    ]
  },
  {
    id: 'automation', title: '自动化实验室', projects: [
      { name: '周报整理器', note: '将一周的零散笔记按任务合并，用最近一次记录更新状态。打开每条周报，都能找到它对应的原文。' }
    ]
  },
  {
    id: 'startup', title: '商业产品实验室', projects: [
      { name: '预约小页', note: '给独立摄影师设计一个手机预约页。先用两个虚构档期试验选择、确认和改期，检查连点两次会不会占掉两个名额。' }
    ]
  }
];

export const game = 'https://lion-lab-coffee-drop.zexincaicai345914.chatgpt.site/';
export const repo = 'https://github.com/zexincai/lion-lab';
export const editions = [
  { day: 2, title: '哪种弹力更好玩？', text: '在同一条坡上试试软弹和硬弹，比较两条轨迹的首跳高度。各投三次后，选出你喜欢的手感。', cover: 'compare.webp', href: game },
  { day: 1, title: '一笔接住咖啡豆', text: '从圆点拖到铅笔尖，松手，让豆子顺着画好的斜坡滚进杯口。接到第一颗后，试着找条新路线。', cover: 'preview.webp', href: game + '?day=1' }
];
