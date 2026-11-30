/**
 * 餐桌业务
 * 对应 UML 用例：查询餐桌状态
 *
 * @author 叶芷欣 (yzx) 学号：2024214387
 */
const { all, get, run } = require('../db');
const { TABLE_STATUS } = require('../domain/constants');

/** 餐桌列表，附带当前未完成的订单，便于服务员一眼看到进度 */
function listTables() {
  const tables = all('SELECT * FROM dining_table ORDER BY num');
  const activeOrders = all(
    `SELECT id, ordernum, table_id AS tableId, status, total
       FROM orders
      WHERE status NOT IN ('已完成', '已取消')
      ORDER BY id DESC`
  );
  return tables.map((t) => ({
    ...t,
    currentOrder: activeOrders.find((o) => o.tableId === t.id) || null
  }));
}

function setTableStatus(id, status) {
  const table = get('SELECT * FROM dining_table WHERE id = ?', id);
  if (!table) return { error: '餐桌不存在' };
  if (![TABLE_STATUS.FREE, TABLE_STATUS.BUSY].includes(status)) {
    return { error: '餐桌状态只能是「空闲」或「占用」' };
  }
  run('UPDATE dining_table SET status = ? WHERE id = ?', status, id);
  return { table: get('SELECT * FROM dining_table WHERE id = ?', id) };
}

module.exports = { listTables, setTableStatus };
