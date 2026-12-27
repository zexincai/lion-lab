// Run from any directory with Node.js and Git. No network or npm packages needed.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
  .split('\0').filter(name => /\.(md|markdown)$/i.test(name));
const labs = ['game', 'agent', 'science', 'creative', 'tools', 'data', 'simulation', 'automation', 'startup'];
const errors = [];
const days = [];
let links = 0;

for (const lab of labs) {
  const guide = lab + '-lab/README.md';
  if (!statSync(resolve(root, guide), { throwIfNoEntry: false })?.isFile()) {
    errors.push('缺少实验室说明 ' + guide);
  }
}

function checkTarget(file, line, href) {
  const path = href.split(/[?#]/, 1)[0];
  if (!path || /^(?:[a-z][a-z\d+.-]*:|\/)/i.test(path)) return;
  let target;
  try {
    target = resolve(root, dirname(file), decodeURIComponent(path));
  } catch {
    errors.push(file + ':' + line + ' 无效的路径编码 ' + href);
    return;
  }
  if (!(target + sep).startsWith(root)) return;
  links++;
  const stat = statSync(target, { throwIfNoEntry: false });
  if (!stat || (path.endsWith('/') && !stat.isDirectory())) {
    errors.push(file + ':' + line + ' 找不到 ' + href);
  }
}

for (const file of files) {
  const source = resolve(root, file);
  if (!existsSync(source)) continue; // Unstaged deletion in the working tree.
  let fence;
  const lines = readFileSync(source, 'utf8').split(/\r?\n/);
  for (const [index, raw] of lines.entries()) {
    if (fence) {
      if (fence.test(raw)) fence = null;
      continue;
    }
    const marker = raw.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (marker) {
      fence = new RegExp('^ {0,3}' + marker[0] + '{' + marker.length + ',}\\s*$');
      continue;
    }
    if (/^(?: {4}|\t)/.test(raw)) continue;
    const line = raw.replace(/(`+).*?\1/g, '');
    if (file === 'journal/README.md' && /^[-*+] \[[ xX]\] /.test(line)) {
      days.push(line.match(/第\s*(\d+)\s*天/)?.[1] ?? '?');
    }
    // Inline links and images, plus reference-style definitions.
    const targets = /(?:\]\(\s*|^ {0,3}\[[^\]]+\]:\s*)(?:<([^>]+)>|((?:[^\s()]|\([^()]*\))+))/g;
    for (const match of line.matchAll(targets)) {
      checkTarget(file, index + 1, match[1] ?? match[2]);
    }
  }
}

const expected = Array.from({ length: 30 }, (_, i) => String(i + 1).padStart(2, '0'));
if (days.join() !== expected.join()) {
  errors.push('journal/README.md 应按 01–30 排列，每天一项任务。实际为 ' + days.join(' '));
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('通过 · %d 个相对链接 · %d 个实验室 · %d 天任务', links, labs.length, days.length);
}
