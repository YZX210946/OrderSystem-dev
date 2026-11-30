/**
 * 生成演示订单数据，便于截图与演示
 * 用法：node scripts/demo-data.js [baseUrl]
 */
const BASE = process.argv[2] || 'http://127.0.0.1:3000';

async function api(pathname, { method = 'GET', token, body } = {}) {
  const res = await fetch(BASE + pathname, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-token': token } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

async function login(userid) {
  const { data } = await api('/api/auth/login', {
    method: 'POST', body: { userid, password: '123456' }
  });
  return data.token;
}

async function main() {
  const customer = await login('customer');
  const waiter = await login('waiter');
  const { data: menuData } = await api('/api/menu');
  const dishes = menuData.menus[0].dishes;
  const byName = (n) => dishes.find((d) => d.name === n) || dishes[0];

  // 订单 1：停在「制作中」
  const o1 = await api('/api/orders', {
    method: 'POST', token: customer,
    body: {
      tableId: 3,
      items: [
        { dishId: byName('宫保鸡丁').id, amount: 1 },
        { dishId: byName('米饭').id, amount: 2 }
      ],
      remark: '不要香菜'
    }
  });
  await api(`/api/orders/${o1.data.order.id}/status`, {
    method: 'PATCH', token: waiter, body: { status: '制作中' }
  });

  // 订单 2：走到「就餐中」
  const o2 = await api('/api/orders', {
    method: 'POST', token: customer,
    body: {
      tableId: 5,
      items: [
        { dishId: byName('酸梅汤').id, amount: 2 },
        { dishId: byName('鱼香肉丝').id, amount: 1 }
      ]
    }
  });
  for (const s of ['制作中', '待上菜', '就餐中']) {
    await api(`/api/orders/${o2.data.order.id}/status`, {
      method: 'PATCH', token: waiter, body: { status: s }
    });
  }

  // 订单 3：新下单，停在「待接单」
  const o3 = await api('/api/orders', {
    method: 'POST', token: customer,
    body: { tableId: 7, items: [{ dishId: byName('麻婆豆腐').id, amount: 1 }] }
  });

  const { data: orders } = await api('/api/orders', { token: waiter });
  console.log('演示数据就绪：');
  for (const o of orders.orders) {
    console.log(`  ${o.ordernum}  ${o.tableNum}号桌  ${o.status}  ￥${o.total.toFixed(2)}`);
  }
}

main().catch((err) => {
  console.error('生成演示数据失败：', err.message);
  process.exit(1);
});
