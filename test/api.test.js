/**
 * 接口集成测试：覆盖「点餐 -> 接单 -> 上菜 -> 呼叫结账 -> 收款」全流程
 * 运行：npm test
 *
 * @author 学号 2024214387
 */
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

// 使用独立的临时数据库，避免污染开发数据
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'order-test-'));
process.env.DB_FILE = path.join(tmpDir, 'test.db');
process.env.DATA_DIR = tmpDir;

const app = require('../src/app');
const { seed } = require('../src/db/seed');

let server;
let base;

test.before(async () => {
  seed();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
  server.close();
  // Windows 下数据库文件被占用时无法删除，先关闭连接再清理
  const { db } = require('../src/db');
  try { db.close(); } catch (_) { /* 已关闭 */ }
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch (_) {
    // 临时目录清理失败不影响测试结果
  }
});

async function call(pathname, { method = 'GET', token, body } = {}) {
  const res = await fetch(base + pathname, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-token': token } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test('未登录访问订单接口返回 401', async () => {
  const res = await call('/api/orders');
  assert.strictEqual(res.status, 401);
});

test('登录失败与成功', async () => {
  const bad = await call('/api/auth/login', {
    method: 'POST', body: { userid: 'customer', password: 'wrong' }
  });
  assert.strictEqual(bad.status, 400);

  const ok = await call('/api/auth/login', {
    method: 'POST', body: { userid: 'customer', password: '123456' }
  });
  assert.strictEqual(ok.status, 200);
  assert.strictEqual(ok.data.user.role, 'customer');
  assert.ok(ok.data.token);
});

test('点餐到结账的完整状态流转', async () => {
  const customer = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'customer', password: '123456' }
  })).data;
  const waiter = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'waiter', password: '123456' }
  })).data;

  const { data: menuData } = await call('/api/menu');
  const dishes = menuData.menus[0].dishes;
  assert.ok(dishes.length >= 2, '菜单里应至少有 2 个菜品');

  // 下单
  const created = await call('/api/orders', {
    method: 'POST',
    token: customer.token,
    body: {
      tableId: 1,
      items: [{ dishId: dishes[0].id, amount: 2 }, { dishId: dishes[1].id, amount: 1 }]
    }
  });
  assert.strictEqual(created.status, 201);
  const order = created.data.order;
  assert.strictEqual(order.status, '待接单');
  const expected = dishes[0].price * 2 + dishes[1].price;
  assert.strictEqual(order.total, Number(expected.toFixed(2)));

  // 餐桌应变为占用
  const tables = (await call('/api/tables', { token: customer.token })).data.tables;
  assert.strictEqual(tables.find((t) => t.id === 1).status, '占用');

  // 状态流转：接单 -> 制作完成 -> 上菜
  for (const [next, event] of [['制作中', '接单'], ['待上菜', '制作完成'], ['就餐中', '上菜']]) {
    const moved = await call(`/api/orders/${order.id}/status`, {
      method: 'PATCH', token: waiter.token, body: { status: next }
    });
    assert.strictEqual(moved.status, 200, `${next} 应成功`);
    assert.strictEqual(moved.data.order.status, next);
    assert.strictEqual(moved.data.event, event);
  }

  // 食客呼叫结账
  const checkout = await call(`/api/orders/${order.id}/checkout`, {
    method: 'POST', token: customer.token
  });
  assert.strictEqual(checkout.data.order.status, '待结账');

  // 服务员收款
  const paid = await call(`/api/orders/${order.id}/status`, {
    method: 'PATCH', token: waiter.token, body: { status: '已完成' }
  });
  assert.strictEqual(paid.data.order.status, '已完成');

  // 结账后餐桌释放
  const after = (await call('/api/tables', { token: customer.token })).data.tables;
  assert.strictEqual(after.find((t) => t.id === 1).status, '空闲');
});

test('非法状态流转被拒绝', async () => {
  const customer = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'customer', password: '123456' }
  })).data;
  const waiter = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'waiter', password: '123456' }
  })).data;

  const { data: menuData } = await call('/api/menu');
  const dish = menuData.menus[0].dishes[0];
  const created = await call('/api/orders', {
    method: 'POST', token: customer.token,
    body: { tableId: 2, items: [{ dishId: dish.id, amount: 1 }] }
  });

  // 待接单 不能直接跳到 已完成
  const bad = await call(`/api/orders/${created.data.order.id}/status`, {
    method: 'PATCH', token: waiter.token, body: { status: '已完成' }
  });
  assert.strictEqual(bad.status, 400);
  assert.match(bad.data.error, /不能变更/);
});

test('顾客无权维护菜品', async () => {
  const customer = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'customer', password: '123456' }
  })).data;
  const res = await call('/api/dishes', {
    method: 'POST', token: customer.token,
    body: { menuId: 1, name: '测试菜', price: 10 }
  });
  assert.strictEqual(res.status, 403);
});

test('老板可以新增菜品', async () => {
  const boss = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'boss', password: '123456' }
  })).data;
  const res = await call('/api/dishes', {
    method: 'POST', token: boss.token,
    body: { menuId: 1, name: '干锅花菜', price: 28, category: '热菜' }
  });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.data.dish.name, '干锅花菜');
});

test('顾客可以自助注册并直接登录', async () => {
  const reg = await call('/api/auth/register', {
    method: 'POST',
    body: { userid: 'newcustomer', password: 'abc123456', phone: '13900000002' }
  });
  assert.strictEqual(reg.status, 201);
  assert.strictEqual(reg.data.user.role, 'customer');
  assert.strictEqual(reg.data.user.name, '顾客');
  assert.ok(reg.data.token);

  // 注册后拿到的 token 可直接访问受保护接口
  const me = await call('/api/auth/me', { token: reg.data.token });
  assert.strictEqual(me.status, 200);
  assert.strictEqual(me.data.user.userid, 'newcustomer');
});

test('重复注册与弱密码被拒绝', async () => {
  const dup = await call('/api/auth/register', {
    method: 'POST', body: { userid: 'newcustomer', password: 'abc123456' }
  });
  assert.strictEqual(dup.status, 400);
  assert.match(dup.data.error, /已被注册/);

  const weak = await call('/api/auth/register', {
    method: 'POST', body: { userid: 'ab', password: '123' }
  });
  assert.strictEqual(weak.status, 400);
});

test('老板只能看到并管理服务员账号', async () => {
  const boss = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'boss', password: '123456' }
  })).data;

  const list = await call('/api/users', { token: boss.token });
  assert.strictEqual(list.status, 200);
  assert.ok(list.data.users.every((u) => u.role === 'waiter'), '列表里应只有服务员');
  assert.ok(list.data.users.every((u) => u.password === undefined), '不应返回密码');

  // 拿一个顾客账号的 id 去改，应被拒绝
  const customer = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'customer', password: '123456' }
  })).data;
  const bad = await call(`/api/users/${customer.user.id}`, {
    method: 'PATCH', token: boss.token, body: { active: false }
  });
  assert.strictEqual(bad.status, 400);
  assert.match(bad.data.error, /只能管理服务员/);
});

test('老板可以新增服务员账号，并可停用与恢复', async () => {
  const boss = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'boss', password: '123456' }
  })).data;

  const created = await call('/api/users', {
    method: 'POST', token: boss.token,
    body: { userid: 'waiter2', password: 'abc123456' }
  });
  assert.strictEqual(created.status, 201);
  assert.strictEqual(created.data.user.role, 'waiter');

  // 新账号可登录
  const login1 = await call('/api/auth/login', {
    method: 'POST', body: { userid: 'waiter2', password: 'abc123456' }
  });
  assert.strictEqual(login1.status, 200);

  // 停用后无法登录
  const off = await call(`/api/users/${created.data.user.id}`, {
    method: 'PATCH', token: boss.token, body: { active: false }
  });
  assert.strictEqual(off.data.user.active, 0);
  const login2 = await call('/api/auth/login', {
    method: 'POST', body: { userid: 'waiter2', password: 'abc123456' }
  });
  assert.strictEqual(login2.status, 400);
  assert.match(login2.data.error, /停用/);

  // 恢复后可登录
  await call(`/api/users/${created.data.user.id}`, {
    method: 'PATCH', token: boss.token, body: { active: true }
  });
  const login3 = await call('/api/auth/login', {
    method: 'POST', body: { userid: 'waiter2', password: 'abc123456' }
  });
  assert.strictEqual(login3.status, 200);
});

test('重复的服务员账号被拒绝', async () => {
  const boss = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'boss', password: '123456' }
  })).data;
  const dup = await call('/api/users', {
    method: 'POST', token: boss.token,
    body: { userid: 'waiter2', password: 'abc123456' }
  });
  assert.strictEqual(dup.status, 400);
  assert.match(dup.data.error, /已存在/);
});

test('老板可以删除服务员账号，删除后无法登录', async () => {
  const boss = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'boss', password: '123456' }
  })).data;

  const created = await call('/api/users', {
    method: 'POST', token: boss.token,
    body: { userid: 'waiter_delete', password: 'abc123456' }
  });
  assert.strictEqual(created.status, 201);

  const del = await call(`/api/users/${created.data.user.id}`, {
    method: 'DELETE', token: boss.token
  });
  assert.strictEqual(del.status, 200);
  assert.strictEqual(del.data.ok, true);

  // 列表里不再出现
  const list = await call('/api/users', { token: boss.token });
  assert.ok(!list.data.users.some((u) => u.userid === 'waiter_delete'));

  // 无法再登录
  const login = await call('/api/auth/login', {
    method: 'POST', body: { userid: 'waiter_delete', password: 'abc123456' }
  });
  assert.strictEqual(login.status, 400);
  assert.match(login.data.error, /账号不存在/);
});

test('老板不能删除顾客账号', async () => {
  const boss = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'boss', password: '123456' }
  })).data;
  const customer = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'customer', password: '123456' }
  })).data;
  const del = await call(`/api/users/${customer.user.id}`, {
    method: 'DELETE', token: boss.token
  });
  assert.strictEqual(del.status, 400);
  assert.match(del.data.error, /只能删除服务员/);
});

test('顾客无权访问账号管理接口', async () => {
  const customer = (await call('/api/auth/login', {
    method: 'POST', body: { userid: 'customer', password: '123456' }
  })).data;
  assert.strictEqual((await call('/api/users', { token: customer.token })).status, 403);
  assert.strictEqual((await call('/api/users', {
    method: 'POST', token: customer.token, body: { userid: 'x1', password: 'abc123456' }
  })).status, 403);
});
