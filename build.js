// Builds public/index.html from data/template.html + data/data.json.
// node build.js          -> full report 
// node build.js --board  -> board version flag (the target and commission page is no longer part of any build)
const fs = require('fs'), path = require('path');
const board = process.argv.includes('--board') || process.env.REPORT_BOARD === '1';
let t = fs.readFileSync(path.join(__dirname, 'data/template.html'), 'utf8');
const data = fs.readFileSync(path.join(__dirname, 'data/data.json'), 'utf8').replace(/<\//g, '<\\/');
if (!t.includes('__DATA__')) throw new Error('template.html has no __DATA__ placeholder');
if (board) {
  if (!t.includes('const BOARD=false;/*BOARD*/')) throw new Error('BOARD flag not found in template');
  t = t.replace('const BOARD=false;/*BOARD*/', 'const BOARD=true;/*BOARD*/');
  }
for (const secret of ['PKR 300,000', '0.01327', 'SD=8000', 'Target and commission']) if (t.includes(secret)) throw new Error('build still contains: ' + secret);
fs.mkdirSync(path.join(__dirname, 'public'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'public/index.html'), t.replace('__DATA__', () => data));
console.log('built public/index.html', board ? '(board version)' : '(full version)', Math.round(fs.statSync(path.join(__dirname, 'public/index.html')).size / 1024) + ' KB');
