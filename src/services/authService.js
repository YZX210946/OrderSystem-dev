/**
 * 登录与会话
 * 课程项目使用内存会话表，避免引入额外依赖；生产环境可替换为 JWT。
 *
 * @author 叶芷欣 (yzx) 学号：2024214387
 */
const crypto = require('node:crypto');
const { get } = require('../db');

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

function logout(token) {
  sessions.delete(token);
}

function currentUser(req) {
  const token = req.headers['x-token'] || '';
  const uid = userIdOf(token);
  if (!uid) return null;
  return get('SELECT id, userid, name, role, phone, level FROM user WHERE id = ?', uid);
}

module.exports = { login, logout, userIdOf, currentUser };
