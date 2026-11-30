/**
 * 数据库表结构
 * 与 UML 类图保持一致：
 *   用户类 User、食客类 Customer、服务员类 Waiter、餐厅老板类 Boss
 *   菜单类 Menu、菜品类 Dish、餐桌类 Table
 *   订单类 Order、订单明细类 OrderDetail
 *
 * @author 叶芷欣 (yzx) 学号：2024214387
 */
const SCHEMA = `
PRAGMA foreign_keys = ON;

-- 用户类：三类角色共用的账号基础信息（对应类图中的继承根）
CREATE TABLE IF NOT EXISTS user (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  userid   TEXT NOT NULL UNIQUE,          -- 账号
  password TEXT NOT NULL,                 -- 密码
  name     TEXT NOT NULL,                 -- 姓名
  role     TEXT NOT NULL CHECK (role IN ('customer', 'waiter', 'boss')),
  phone    TEXT,                          -- 食客：联系电话
  level    TEXT,                          -- 食客：会员等级
  active   INTEGER NOT NULL DEFAULT 1     -- 老板可停用账号
);

-- 菜单类：一家店可以有多份菜单（早市/午市等）
CREATE TABLE IF NOT EXISTS menu (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  description TEXT,
  active      INTEGER NOT NULL DEFAULT 1
);

-- 菜品类：菜单 1 —— N 菜品
CREATE TABLE IF NOT EXISTS dish (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  menu_id  INTEGER NOT NULL REFERENCES menu(id) ON DELETE CASCADE,
  name     TEXT NOT NULL,
  price    REAL NOT NULL,
  picture  TEXT,
  category TEXT,
  active   INTEGER NOT NULL DEFAULT 1
);

-- 餐桌类
CREATE TABLE IF NOT EXISTS dining_table (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  num    INTEGER NOT NULL UNIQUE,         -- 桌号
  status TEXT NOT NULL DEFAULT '空闲'      -- 空闲 / 占用
);

-- 订单类：餐桌 1 —— N 订单，食客 1 —— N 订单
CREATE TABLE IF NOT EXISTS orders (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ordernum    TEXT NOT NULL UNIQUE,       -- 订单号，如 20261130-0001
  customer_id INTEGER REFERENCES user(id),
  waiter_id   INTEGER REFERENCES user(id),
  table_id    INTEGER REFERENCES dining_table(id),
  status      TEXT NOT NULL,              -- 见 domain/constants.js
  total       REAL NOT NULL DEFAULT 0,
  remark      TEXT,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

-- 订单明细类：订单 1 —— N 明细，明细 N —— 1 菜品
CREATE TABLE IF NOT EXISTS order_detail (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  dish_id    INTEGER NOT NULL REFERENCES dish(id),
  amount     INTEGER NOT NULL DEFAULT 1,  -- 数量
  unit_price REAL NOT NULL,               -- 单价（下单时快照）
  subtotal   REAL NOT NULL                -- 小计
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_detail_order ON order_detail(order_id);
`;

module.exports = { SCHEMA };
