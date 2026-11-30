/**
 * 初始化演示数据：三类账号、菜单、菜品、餐桌
 * 用法：npm run seed
 *
 * @author 叶芷欣 (yzx) 学号：2024214387
 */
const { db, run, all, transaction } = require('./index');
const { ROLE, TABLE_STATUS } = require('../domain/constants');

function clear() {
  // 先删子表，避免外键冲突
  db.exec(`
    DELETE FROM order_detail;
    DELETE FROM orders;
    DELETE FROM dish;
    DELETE FROM menu;
    DELETE FROM dining_table;
    DELETE FROM user;
    DELETE FROM sqlite_sequence WHERE name IN
      ('order_detail','orders','dish','menu','dining_table','user');
  `);
}

function seed() {
  clear();

  transaction(() => {
    const accounts = [
      ['customer', '123456', '叶芷欣', ROLE.CUSTOMER, '13800000001', '金卡'],
      ['waiter', '123456', '王小二', ROLE.WAITER, null, null],
      ['boss', '123456', '李大厨', ROLE.BOSS, null, null]
    ];
    for (const [userid, password, name, role, phone, level] of accounts) {
      run(
        'INSERT INTO user (userid, password, name, role, phone, level) VALUES (?, ?, ?, ?, ?, ?)',
        userid, password, name, role, phone, level
      );
    }

    const menuId = run(
      'INSERT INTO menu (name, description) VALUES (?, ?)',
      '正餐菜单', '门店常规供应的菜品'
    ).lastInsertRowid;

    const dishes = [
      ['宫保鸡丁', 38.0, '热菜', '川味，微辣'],
      ['鱼香肉丝', 32.0, '热菜', '酸甜适口'],
      ['麻婆豆腐', 26.0, '热菜', '麻辣鲜香'],
      ['清炒时蔬', 18.0, '素菜', '当季蔬菜'],
      ['西红柿鸡蛋汤', 16.0, '汤品', '家常口味'],
      ['米饭', 2.0, '主食', '东北大米'],
      ['酸梅汤', 8.0, '饮品', '冰镇'],
      ['糖醋里脊', 42.0, '热菜', '酸甜，适合儿童']
    ];
    for (const [name, price, category, picture] of dishes) {
      run(
        'INSERT INTO dish (menu_id, name, price, category, picture) VALUES (?, ?, ?, ?, ?)',
        menuId, name, price, category, picture
      );
    }

    for (let num = 1; num <= 8; num += 1) {
      run('INSERT INTO dining_table (num, status) VALUES (?, ?)', num, TABLE_STATUS.FREE);
    }
  });

  const users = all('SELECT userid, role FROM user');
  const dishCount = all('SELECT COUNT(*) AS c FROM dish')[0].c;
  console.log(`初始化完成：${users.length} 个账号，${dishCount} 个菜品，8 张餐桌`);
  users.forEach((u) => console.log(`  ${u.userid} (${u.role})`));
}

if (require.main === module) {
  seed();
}

module.exports = { seed };
