/**
 * 菜单与菜品业务
 * 对应 UML 用例：编辑菜单（餐厅老板）
 *
 * @author 叶芷欣 (yzx) 学号：2024214387
 */
const { all, get, run } = require('../db');

/** 查询菜单及其菜品（只返回上架中的） */
function listMenus({ includeInactive = false } = {}) {
  const menus = includeInactive
    ? all('SELECT * FROM menu ORDER BY id')
    : all('SELECT * FROM menu WHERE active = 1 ORDER BY id');

  return menus.map((menu) => ({
    ...menu,
    dishes: includeInactive
      ? all('SELECT * FROM dish WHERE menu_id = ? ORDER BY category, id', menu.id)
      : all(
          'SELECT * FROM dish WHERE menu_id = ? AND active = 1 ORDER BY category, id',
          menu.id
        )
  }));
}

function getDish(id) {
  return get('SELECT * FROM dish WHERE id = ?', id);
}

function createDish({ menuId, name, price, picture = null, category = null }) {
  if (!name || !Number.isFinite(Number(price))) {
    return { error: '菜品名称与价格不能为空' };
  }
  if (Number(price) < 0) {
    return { error: '价格不能为负数' };
  }
  const menu = get('SELECT id FROM menu WHERE id = ?', menuId);
  if (!menu) {
    return { error: '菜单不存在' };
  }
  const result = run(
    'INSERT INTO dish (menu_id, name, price, picture, category) VALUES (?, ?, ?, ?, ?)',
    menuId, String(name).trim(), Number(price), picture, category
  );
  return { dish: getDish(result.lastInsertRowid) };
}

function updateDish(id, payload) {
  const dish = getDish(id);
  if (!dish) return { error: '菜品不存在' };

  const name = payload.name === undefined ? dish.name : String(payload.name).trim();
  const price = payload.price === undefined ? dish.price : Number(payload.price);
  const category = payload.category === undefined ? dish.category : payload.category;
  const active = payload.active === undefined ? dish.active : (payload.active ? 1 : 0);

  if (!name) return { error: '菜品名称不能为空' };
  if (!Number.isFinite(price) || price < 0) return { error: '价格不合法' };

  run(
    'UPDATE dish SET name = ?, price = ?, category = ?, active = ? WHERE id = ?',
    name, price, category, active, id
  );
  return { dish: getDish(id) };
}

/** 软删除：菜品可能已被历史订单引用 */
function removeDish(id) {
  const dish = getDish(id);
  if (!dish) return { error: '菜品不存在' };
  run('UPDATE dish SET active = 0 WHERE id = ?', id);
  return { dish: getDish(id) };
}

module.exports = { listMenus, getDish, createDish, updateDish, removeDish };
