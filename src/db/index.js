/**
 * 数据库连接
 * 使用 Node.js 24 内置的 node:sqlite，无需编译原生模块。
 *
 * @author 叶芷欣 (yzx) 学号：2024214387
 */
const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const { SCHEMA } = require('./schema');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data');
const DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, 'order.db');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new DatabaseSync(DB_FILE);
db.exec(SCHEMA);

/** 查询多行 */
function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}

/** 查询单行，没有则返回 null */
function get(sql, ...params) {
  const row = db.prepare(sql).get(...params);
  return row === undefined ? null : row;
}

/** 执行写入，返回 { changes, lastInsertRowid } */
function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}

/** 事务包装：任一语句抛错则整体回滚 */
function transaction(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = { db, all, get, run, transaction, DB_FILE };
