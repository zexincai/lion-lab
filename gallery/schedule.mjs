import { readFileSync } from 'node:fs';

const journal = new URL('../journal/README.md', import.meta.url);
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = text => text.trim().replace(/[&<>"']/g, char => entities[char]);
const dayNumber = n => String(n).padStart(2, '0');

// A day in the journal is a checkbox followed by the task and its acceptance check.
export function renderSchedule() {
  const lines = readFileSync(journal, 'utf8').split(/\r?\n/);
  const weeks = [];
  let next = 1;
  for (const [i, line] of lines.entries()) {
    const heading = line.match(/^##\s+.+?·\s*(.+)$/);
    if (heading) weeks.push({ title: escape(heading[1]), days: [] });
    if (!/^-\s+\[[ xX]\]/.test(line)) continue;

    const day = line.match(/^-\s+\[[ xX]\]\s+\*\*第\s*(\d{2})\s*天\s*·\s*(.+)\*\*\s*$/);
    const task = lines[i + 1]?.match(/^\s+-\s+(.+)$/);
    const check = lines[i + 2]?.match(/^\s+-\s+\*\*亲自验证\*\*\s*(.+)$/);
    if (day?.[1] !== dayNumber(next) || !task || !check || weeks.length !== Math.ceil(next / 7)) {
      throw new Error('journal/README.md 第 ' + (i + 1) + ' 行附近缺少第 ' + dayNumber(next) + ' 天的分组、任务或验收内容');
    }
    const [, id, title] = day;
    weeks.at(-1).days.push(
      `<li id="day-${id}"><span>Day ${id}</span><div><h4>${escape(title)}</h4>` +
      `<p>${escape(task[1])}</p><p>亲自验证　${escape(check[1])}</p></div></li>`
    );
    next++;
  }
  if (next !== 31 || weeks.length !== 5) throw new Error('创作日志需要五个分组和 30 天任务');

  return weeks.map(({ title, days }, i) => {
    const range = dayNumber(i * 7 + 1) + '–' + dayNumber(i * 7 + days.length);
    return `<details class="week"><summary><span>Day ${range}</span>${title}</summary>` +
      `<ol>${days.join('\n')}</ol></details>`;
  }).join('\n');
}
