/**
 * 服务员账号与权限管理（餐厅老板）
 * 对应 UML 用例：分配权限
 *
 * 规则：
 *   - 老板只能管理服务员账号（新增、停用、启用）
 *   - 顾客账号由顾客自助注册，老板无权改动
 *   - 老板账号唯一，不在此处管理
 *
 * @author 学号 2024214387
 */
const { all, get, run, transaction } = require('../db');
const { ROLE } = require('../domain/constants');

const SAFE_FIELDS = 'id, userid, name, role, phone, level, active';

/** 服务员账号列表（不含密码） */
function listWaiters() {
  return all(
    `SELECT ${SAFE_FIELDS} FROM user WHERE role = ? ORDER BY id`,
    ROLE.WAITER
  );
}

/** 老板新增服务员账号 */
function createWaiter({ userid, password }) {
  const account = String(userid || '').trim();
  const pwd = String(password || '');

  if (!/^[A-Za-z0-9_]{3,20}$/.test(account)) {
    return { error: '账号需为 3~20 位字母、数字或下划线' };
  }
  if (pwd.length < 6) {
    return { error: '密码至少 6 位' };
  }
  if (get('SELECT id FROM user WHERE userid = ?', account)) {
    return { error: '该账号已存在' };
  }

  const result = run(
    'INSERT INTO user (userid, password, name, role, phone, level) VALUES (?, ?, ?, ?, ?, ?)',
    account, pwd, '服务员', ROLE.WAITER, null, null
  );
  return { user: get(`SELECT ${SAFE_FIELDS} FROM user WHERE id = ?`, Number(result.lastInsertRowid)) };
}

/** 停用 / 启用服务员账号 */
function setWaiterActive(id, active) {
  const user = get('SELECT * FROM user WHERE id = ?', id);
  if (!user) return { error: '账号不存在' };
  if (user.role !== ROLE.WAITER) {
    return { error: '只能管理服务员账号' };
  }
  run('UPDATE user SET active = ? WHERE id = ?', active ? 1 : 0, id);
  return { user: get(`SELECT ${SAFE_FIELDS} FROM user WHERE id = ?`, id) };
}

/**
 * 删除服务员账号
 * 历史订单的 waiter_id 置空以保留订单记录，再删除账号本身。
 */
function deleteWaiter(id) {
  const user = get('SELECT * FROM user WHERE id = ?', id);
  if (!user) return { error: '账号不存在' };
  if (user.role !== ROLE.WAITER) {
    return { error: '只能删除服务员账号' };
  }
  transaction(() => {
    run('UPDATE orders SET waiter_id = NULL WHERE waiter_id = ?', id);
    run('DELETE FROM user WHERE id = ?', id);
  });
  return { ok: true, userid: user.userid };
}

module.exports = { listWaiters, createWaiter, setWaiterActive, deleteWaiter };
