// Package one file for offline play. No npm dependencies.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const scripts = [];
let page = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + read('style.css') + '</style>')
  .replace(/<script defer src="([^"]+)"><\/script>/g, (_, name) => {
    scripts.push('<script>' + read(name) + '</script>');
    return '';
  })
  .replace(/assets\/[\w-]+\.(svg|webp)/g, (file, ext) => {
    const mime = ext === 'svg' ? 'image/svg+xml' : 'image/webp';
    return 'data:' + mime + ';base64,' + fs.readFileSync(path.join(root, file)).toString('base64');
  })
  .replace('</body>', () => scripts.join('\n') + '\n</body>');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'index.html'), page);
console.log('Offline game written to dist/index.html');
