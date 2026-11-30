/**
 * 用户与权限管理（餐厅老板）
 * 对应 UML 用例：分配权限
 *
 * @author 学号 2024214387
 */
const { all, get, run } = require('../db');
const { ROLE } = require('../domain/constants');

/** 账号列表（不含密码） */
function listUsers() {
  return all(
    `SELECT id, userid, name, role, phone, level, active
       FROM user
      ORDER BY CASE role WHEN 'boss' THEN 3 WHEN 'waiter' THEN 2 ELSE 1 END, id`
  );
}

/**
 * 修改账号的角色或启用状态
 * 规则：不能停用自己；不能把别人的角色改成老板（老板唯一）。
 */
function updateUser(id, payload, operator) {
  const user = get('SELECT * FROM user WHERE id = ?', id);
  if (!user) return { error: '账号不存在' };

  const role = payload.role === undefined ? user.role : payload.role;
  const active = payload.active === undefined ? user.active : (payload.active ? 1 : 0);

  if (![ROLE.CUSTOMER, ROLE.WAITER, ROLE.BOSS].includes(role)) {
    return { error: '角色只能是顾客、服务员或餐厅老板' };
  }
  if (role === ROLE.BOSS && user.role !== ROLE.BOSS) {
    return { error: '不能新增餐厅老板账号' };
  }
  if (id === operator.id && active === 0) {
    return { error: '不能停用自己的账号' };
  }

  run('UPDATE user SET role = ?, active = ? WHERE id = ?', role, active, id);
  return {
    user: get('SELECT id, userid, name, role, phone, level, active FROM user WHERE id = ?', id)
  };
}

module.exports = { listUsers, updateUser };
