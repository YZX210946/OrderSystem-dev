/**
 * 订单业务：点餐下单、状态流转、结账
 * 对应 UML 用例：点餐、查询订单、呼叫结账
 * 状态机见 src/domain/constants.js，与状态图一致。
 *
 * @author 叶芷欣 (yzx) 学号：2024214387
 */
const { all, get, run, transaction } = require('../db');
const {
  ORDER_STATUS,
  STATUS_FLOW,
  STATUS_EVENT,
  TABLE_STATUS
} = require('../domain/constants');

function nowText() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** 生成当天流水号，如 20261130-0007 */
function nextOrderNum() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const row = get(
    "SELECT COUNT(*) AS c FROM orders WHERE ordernum LIKE ?",
    `${day}-%`
  );
  const seq = String(row.c + 1).padStart(4, '0');
  return `${day}-${seq}`;
}

/**
 * 下单：items = [{ dishId, amount }]
 * 校验菜品、计算金额、写订单与明细，并把餐桌置为占用。
 */
function createOrder({ customerId, tableId, items, remark = null }) {
  if (!Array.isArray(items) || items.length === 0) {
    return { error: '请至少选择一个菜品' };
  }
  const table = get('SELECT * FROM dining_table WHERE id = ?', tableId);
  if (!table) {
    return { error: '餐桌不存在' };
  }
  if (table.status === TABLE_STATUS.BUSY) {
    return { error: `餐桌 ${table.num} 号正在使用中` };
  }

  const lines = [];
  for (const item of items) {
    const dish = get('SELECT * FROM dish WHERE id = ? AND active = 1', item.dishId);
    if (!dish) {
      return { error: `菜品 ${item.dishId} 不存在或已下架` };
    }
    const amount = Number(item.amount || 0);
    if (!Number.isInteger(amount) || amount <= 0) {
      return { error: `菜品「${dish.name}」的数量必须是正整数` };
    }
    lines.push({
      dishId: dish.id,
      amount,
      unitPrice: dish.price,
      subtotal: Number((dish.price * amount).toFixed(2))
    });
  }

  const total = Number(lines.reduce((s, l) => s + l.subtotal, 0).toFixed(2));
  const ordernum = nextOrderNum();
  const ts = nowText();

  const orderId = transaction(() => {
    const result = run(
      `INSERT INTO orders (ordernum, customer_id, table_id, status, total, remark, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ordernum, customerId, tableId, ORDER_STATUS.PENDING, total, remark, ts, ts
    );
    const oid = Number(result.lastInsertRowid);
    for (const line of lines) {
      run(
        'INSERT INTO order_detail (order_id, dish_id, amount, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)',
        oid, line.dishId, line.amount, line.unitPrice, line.subtotal
      );
    }
    run('UPDATE dining_table SET status = ? WHERE id = ?', TABLE_STATUS.BUSY, tableId);
    return oid;
  });

  return { order: getOrder(orderId) };
}

function getOrder(id) {
  const order = get(
    `SELECT o.*, t.num AS tableNum, u.name AS customerName, w.name AS waiterName
       FROM orders o
       LEFT JOIN dining_table t ON t.id = o.table_id
       LEFT JOIN user u ON u.id = o.customer_id
       LEFT JOIN user w ON w.id = o.waiter_id
      WHERE o.id = ?`,
    id
  );
  if (!order) return null;
  order.details = all(
    `SELECT d.id, d.dish_id AS dishId, d.amount, d.unit_price AS unitPrice,
            d.subtotal, dish.name AS dishName
       FROM order_detail d
       JOIN dish ON dish.id = d.dish_id
      WHERE d.order_id = ?
      ORDER BY d.id`,
    id
  );
  return order;
}

/**
 * 查询订单
 * 食客只看自己的；服务员与老板可看全部，
 * 支持按状态、桌号过滤，也支持按订单号关键字搜索。
 */
function listOrders({ user, status, tableId, keyword }) {
  const where = [];
  const params = [];
  if (user.role === 'customer') {
    where.push('o.customer_id = ?');
    params.push(user.id);
  }
  if (status) {
    where.push('o.status = ?');
    params.push(status);
  }
  if (tableId) {
    where.push('o.table_id = ?');
    params.push(Number(tableId));
  }
  if (keyword) {
    where.push('o.ordernum LIKE ?');
    params.push(`%${String(keyword).trim()}%`);
  }
  const sql = `SELECT o.id FROM orders o
               ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
               ORDER BY o.id DESC`;
  return all(sql, ...params).map((row) => getOrder(row.id));
}

/**
 * 状态流转：按 STATUS_FLOW 校验合法性
 * 接单时记录接单服务员；结账完成时释放餐桌。
 */
function transitStatus(orderId, nextStatus, operator) {
  const order = getOrder(orderId);
  if (!order) return { error: '订单不存在' };

  const allowed = STATUS_FLOW[order.status] || [];
  if (!allowed.includes(nextStatus)) {
    return {
      error: `订单当前为「${order.status}」，不能变更为「${nextStatus}」`
    };
  }
  const event = STATUS_EVENT[`${order.status}->${nextStatus}`] || '变更状态';

  transaction(() => {
    run(
      'UPDATE orders SET status = ?, updated_at = ?, waiter_id = COALESCE(waiter_id, ?) WHERE id = ?',
      nextStatus, nowText(), operator.role === 'waiter' ? operator.id : null, orderId
    );
    if (nextStatus === ORDER_STATUS.DONE || nextStatus === ORDER_STATUS.CANCELED) {
      run(
        'UPDATE dining_table SET status = ? WHERE id = ?',
        TABLE_STATUS.FREE, order.table_id
      );
    }
  });

  return { order: getOrder(orderId), event };
}

module.exports = { createOrder, getOrder, listOrders, transitStatus, nextOrderNum };
