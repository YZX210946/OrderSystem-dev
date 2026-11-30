/**
 * 登录与会话
 * 课程项目使用内存会话表，避免引入额外依赖；生产环境可替换为 JWT。
 *
 * @author 学号 2024214387
 */
const crypto = require('node:crypto');
const { get, run } = require('../db');

const sessions = new Map(); // token -> userId

function login(userid, password) {
  const user = get(
    'SELECT id, userid, name, role, phone, level, active FROM user WHERE userid = ?',
    userid
  );
  if (!user) {
    return { error: '账号不存在' };
  }
  if (!user.active) {
    return { error: '账号已停用，请联系餐厅老板' };
  }
  const record = get('SELECT password FROM user WHERE id = ?', user.id);
  if (!record || record.password !== password) {
    return { error: '密码错误' };
  }
  const token = crypto.randomBytes(16).toString('hex');
  sessions.set(token, user.id);
  return { token, user };
}

function userIdOf(token) {
  return sessions.get(token) || null;
}

/**
 * 顾客自助注册
 * 只允许注册顾客角色；服务员与老板账号由餐厅老板在后台创建。
 */
function register({ userid, password, phone = null }) {
  const account = String(userid || '').trim();
  const pwd = String(password || '');

  if (!/^[A-Za-z0-9_]{3,20}$/.test(account)) {
    return { error: '账号需为 3~20 位字母、数字或下划线' };
  }
  if (pwd.length < 6) {
    return { error: '密码至少 6 位' };
  }
  if (get('SELECT id FROM user WHERE userid = ?', account)) {
    return { error: '该账号已被注册' };
  }

  const result = run(
    'INSERT INTO user (userid, password, name, role, phone, level) VALUES (?, ?, ?, ?, ?, ?)',
    account, pwd, '顾客', 'customer', phone, '普通'
  );
  const user = get(
    'SELECT id, userid, name, role, phone, level FROM user WHERE id = ?',
    Number(result.lastInsertRowid)
  );
  const token = crypto.randomBytes(16).toString('hex');
  sessions.set(token, user.id);
  return { token, user };
}

function logout(token) {
  sessions.delete(token);
}

function currentUser(req) {
  const token = req.headers['x-token'] || '';
  const uid = userIdOf(token);
  if (!uid) return null;
  return get('SELECT id, userid, name, role, phone, level FROM user WHERE id = ?', uid);
}

module.exports = { login, register, logout, userIdOf, currentUser };
