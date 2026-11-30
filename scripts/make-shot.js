/**
 * 把命令真实输出渲染成终端风格图片，作为实验报告的过程记录。
 * 用法：node scripts/make-shot.js
 */
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = path.join(__dirname, '..', 'docs', 'screenshots');

function html(title, command, output) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
body { margin:0; background:#1e1e1e; font-family: Consolas, 'Microsoft YaHei', monospace; }
.bar { background:#2d2d2d; color:#cccccc; padding:10px 16px; font-size:13px; border-bottom:1px solid #3c3c3c; }
.bar span { color:#7ec699; }
pre { color:#d4d4d4; font-size:14px; line-height:1.55; padding:18px 22px; margin:0; white-space:pre-wrap; }
</style></head><body>
<div class="bar">${esc(title)} <span>${esc(command)}</span></div>
<pre>${esc(output)}</pre>
</body></html>`;
}

function shot(name, title, command, output) {
  const htmlFile = path.join(os.tmpdir(), `shot-${Date.now()}.html`);
  fs.writeFileSync(htmlFile, html(title, command, output), 'utf8');
  const out = path.join(OUT_DIR, name);
  const profile = path.join(os.tmpdir(), `chrome-${Date.now()}`);
  execSync(
    `"${CHROME}" --headless=new --disable-gpu --hide-scrollbars --window-size=1100,720 ` +
    `--virtual-time-budget=3000 --user-data-dir="${profile}" --screenshot="${out}" ` +
    `"file:///${htmlFile.replace(/\\/g, '/')}"`,
    { stdio: 'ignore' }
  );
  fs.rmSync(htmlFile, { force: true });
  fs.rmSync(profile, { recursive: true, force: true });
  console.log(`${name}  ${Math.round(fs.statSync(out).size / 1024)} KB`);
}

function run(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    // 命令以非零退出时仍取输出（测试报告需要）
    return (err.stdout || '') + (err.stderr || '');
  }
}

fs.mkdirSync(OUT_DIR, { recursive: true });

module.exports = { shot, run, OUT_DIR };

if (require.main === module) {
  shot(
    '05-git-提交历史.png',
    '订单系统 · Git 提交历史',
    'git log --graph --oneline --decorate --all',
    run('git log --graph --oneline --decorate --all')
  );

  shot(
    '06-接口测试结果.png',
    '订单系统 · 接口集成测试',
    'node --test test/api.test.js',
    run('node --test test/api.test.js')
  );
}
