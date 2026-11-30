/**
 * 在临时克隆里复现一次合并冲突，并截取冲突现场。
 * 不会影响当前仓库的提交历史。
 * 用法：node scripts/conflict-demo.js
 */
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { shot } = require('./make-shot');

const REPO = path.join(__dirname, '..');
const MAIN_BEFORE_MERGE = '7ccf9b7';   // 合并前的主干
const FEATURE = 'ac697b9';             // 功能分支的提交

function git(cwd, cmd, allowFail = false) {
  try {
    return execSync(`git ${cmd}`, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    if (!allowFail) throw err;
    return (err.stdout || '') + (err.stderr || '');
  }
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'conflict-demo-'));
try {
  execSync(`git clone -q "${REPO}" "${tmp}/repo"`, { stdio: 'ignore' });
  const dir = path.join(tmp, 'repo');
  git(dir, `checkout -q ${MAIN_BEFORE_MERGE}`);

  const log = [];
  log.push(`$ git checkout ${MAIN_BEFORE_MERGE}`);
  log.push(git(dir, 'log -1 --oneline'));
  log.push(`$ git merge ${FEATURE}`);
  const mergeOut = git(dir, `merge ${FEATURE}`, true);
  log.push(mergeOut);
  log.push('$ git status --short');
  log.push(git(dir, 'status --short', true));
  log.push('--- src/services/orderService.js 冲突片段 ---');
  const conflicted = fs.readFileSync(path.join(dir, 'src/services/orderService.js'), 'utf8');
  log.push(conflicted.split('\n').slice(117, 149).join('\n'));

  shot(
    '07-合并冲突现场.png',
    '订单系统 · 合并冲突现场（临时克隆复现）',
    'git merge feature/order-search',
    log.join('\n')
  );
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
