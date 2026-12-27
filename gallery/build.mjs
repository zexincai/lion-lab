// Build a portable gallery straight from the repo. No network requests or npm dependencies.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { renderSchedule } from './schedule.mjs';
import { editions, labs, repo } from './catalog.mjs';

const file = path => new URL(path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const cover = path => 'data:image/' + (path.endsWith('.svg') ? 'svg+xml' : 'webp') +
  ';base64,' + readFileSync(file(path)).toString('base64');
const day = id => String(id).padStart(2, '0');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const schedule = renderSchedule();
const intro = editions[0];
const rooms = [], sheets = [];
assert.equal(new Set(labs.map(lab => lab.id)).size, 9);
assert.equal(labs.length, 9);

for (const { id, title, projects } of labs) {
  assert.match(id, /^[a-z]+$/);
  const name = id[0].toUpperCase() + id.slice(1) + ' Lab';
  const path = id + '-lab';
  const home = repo + '/tree/main/' + path;
  const icon = '<img src="' + cover('assets/' + id + '.svg') + '" width="80" height="80" alt="">';
  const guide = read('../' + path + '/README.md');
  assert(guide.includes(title) && guide.includes(name));
  const status = projects.some(p => p.featured) ? '已上线' : projects.some(p => p.folder) ? '已排期' : '备选';
  const info = projects.map(p => {
    assert(guide.includes(p.name), '实验室说明中缺少 ' + p.name);
    if (p.folder) {
      assert.match(p.folder, /^\d\d-[a-z0-9-]+$/);
      assert(read('../' + path + '/' + p.folder + '/README.md').startsWith('# ' + p.name));
      assert(schedule.includes('id="day-' + day(p.start) + '"'));
      assert(read('../journal/README.md').includes('../' + path + '/' + p.folder + '/'));
    }
    const archive = p.folder ? home + '/' + p.folder : home;
    const source = p.featured ? '查看游戏源码' : p.folder ? '查看实验方案' : '查看启动提示';
    const when = p.start ? 'Day ' + day(p.start) + '–' + day(p.start + 2) : '备选题 · 未排期';
    const date = p.start ? '<a class="under" href="#day-' + day(p.start) + '">查看日程</a>' : '';
    const play = p.featured ? '<a class="button yellow" href="' + intro.href + '">在线试玩</a>' : '';
    return `<article>
      <div class="project"><h4>${escape(p.name)}</h4><span>${when}</span></div>
      <p>${escape(p.note)}</p>
      <div class="actions">${play}<a class="under" href="${archive}">${source}</a>${date}</div>
    </article>`;
  }).join('');
  rooms.push(`<a class="room" data-lab="${id}" href="${home}">
    ${icon}<div><small lang="en">${name}</small><h3>${escape(title)}</h3>
    <span class="caption">${projects.map(p => escape(p.name)).join(' · ')}</span></div>
    <span class="state ${projects.some(p => p.featured) ? 'live' : ''}">${status}</span></a>`);
  sheets.push(`<dialog id="${id}" aria-labelledby="${id}-title"><div class="sheet">
    <form method="dialog"><button aria-label="关闭">×</button></form>
    <div class="sheetTitle">${icon}<div><small lang="en">${name}</small><h3 id="${id}-title">${escape(title)}</h3></div></div>
    ${info}<a class="under" href="${home}">在 GitHub 打开 ${name}</a>
  </div></dialog>`);
}

const gamePath = '../game-lab/01-coffee-physics/assets/';
const entries = editions.map(item => {
  assert.equal(new URL(item.href).protocol, 'https:');
  return `<article class="edition">
    <a href="${item.href}" aria-label="试玩一笔之力第 ${item.day} 天"><img width="1280" height="720" loading="lazy" src="${cover(gamePath + item.cover)}" alt="一笔之力 · ${escape(item.title)}"></a>
    <div><small>一笔之力　/　DAY ${day(item.day)}</small><h3>${escape(item.title)}</h3>
    <p>${escape(item.text)}</p><a class="button yellow" href="${item.href}">试玩 Day ${day(item.day)}</a></div></article>`;
}).join('');

const parts = {
  css: read('styles.css'), js: read('visits.js'), studio: cover('assets/studio.svg'),
  logo: cover('assets/lion.svg'), game: intro.href, repo, schedule,
  rooms: rooms.join('\n'), sheets: sheets.join('\n'), editions: entries
};
const page = read('view.html').replace(/{{(\w+)}}/g, (_,key) => {
  assert(Object.hasOwn(parts, key), '缺少 ' + key);
  return parts[key];
});
const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(ids.length, new Set(ids).size, '展馆中存在重复 ID');
for (const [, target] of page.matchAll(/(?:href="#|data-lab="|aria-labelledby=")([^"]+)"/g)) {
  assert(ids.includes(target), '展馆中缺少目标 ' + target);
}
assert.equal((page.match(/<dialog /g) || []).length, labs.length);
assert.equal((page.match(/id="day-\d\d"/g) || []).length, 30);
mkdirSync(file('dist/'), { recursive: true });
writeFileSync(file('dist/index.html'), page);
console.log('展馆构建通过 · ' + labs.length + ' 个实验室 · ' + editions.length + ' 个试玩版本 · 30 天日程');
