/**
 * 订单系统前端逻辑
 * @author 学号 2024214387
 */
const state = {
  token: localStorage.getItem('token') || '',
  user: null,
  menus: [],
  tables: [],
  orders: [],
  users: [],
  cart: new Map() // dishId -> { dish, amount }
};

const $ = (id) => document.getElementById(id);

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), 2200);
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers['x-token'] = state.token;
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `请求失败（${res.status}）`);
  }
  return data;
}

// ---------------- 登录 ----------------
async function login() {
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userid: $('userid').value.trim(), password: $('password').value })
    });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem('token', data.token);
    await enterApp();
  } catch (err) {
    toast(err.message);
  }
}

async function logout() {
  try { await api('/api/auth/logout', { method: 'POST' }); } catch (_) { /* 忽略 */ }
  state.token = '';
  state.user = null;
  localStorage.removeItem('token');
  $('app').classList.add('hidden');
  $('topbar').classList.add('hidden');
  $('login').classList.remove('hidden');
}

async function restore() {
  if (!state.token) return;
  try {
    const { user } = await api('/api/auth/me');
    state.user = user;
    await enterApp();
  } catch (_) {
    state.token = '';
    localStorage.removeItem('token');
  }
}

/**
 * 演示模式：访问 /?demo=customer|waiter|boss 自动以演示账号登录。
 * 仅供课程演示与截图使用，正式环境应移除。
 */
async function demoLogin(role) {
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userid: role, password: '123456' })
    });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem('token', data.token);
    history.replaceState({}, '', '/');
    await enterApp();
  } catch (err) {
    toast(err.message);
  }
}

// ---------------- 进入主界面 ----------------
async function enterApp() {
  $('login').classList.add('hidden');
  $('topbar').classList.remove('hidden');
  $('app').classList.remove('hidden');
  $('who').textContent = roleName(state.user.role);

  ['customerView', 'waiterView', 'bossView'].forEach((id) => $(id).classList.add('hidden'));
  if (state.user.role === 'customer') {
    $('customerView').classList.remove('hidden');
    await loadMenus();
    await loadCustomerData();
  } else if (state.user.role === 'waiter') {
    $('waiterView').classList.remove('hidden');
    await loadWaiterData();
  } else {
    $('bossView').classList.remove('hidden');
    await loadMenus();
    await loadBossData();
  }
}

function roleName(role) {
  return { customer: '顾客', waiter: '服务员', boss: '餐厅老板' }[role] || role;
}

// ---------------- 食客 ----------------
async function loadMenus() {
  const { menus } = await api('/api/menu');
  state.menus = menus;
  if (state.user.role === 'boss') renderBossDishes();
  else renderMenuList();
}

function renderMenuList() {
  const box = $('menuList');
  const dishes = state.menus.flatMap((m) => m.dishes);
  if (!dishes.length) {
    box.innerHTML = '<div class="empty">菜单为空</div>';
    return;
  }
  box.innerHTML = dishes.map((d) => `
    <div class="dish">
      <div>
        <div class="name">${d.name}</div>
        <div class="meta">${d.category || '未分类'} · ${d.picture || ''}</div>
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        <span class="price">￥${d.price.toFixed(2)}</span>
        <button class="ghost tiny" data-add="${d.id}">加入</button>
      </div>
    </div>`).join('');
  box.querySelectorAll('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => addToCart(Number(btn.dataset.add)));
  });
}

function addToCart(dishId) {
  const dish = state.menus.flatMap((m) => m.dishes).find((d) => d.id === dishId);
  if (!dish) return;
  const line = state.cart.get(dishId) || { dish, amount: 0 };
  line.amount += 1;
  state.cart.set(dishId, line);
  renderCart();
}

function renderCart() {
  const box = $('cart');
  if (!state.cart.size) {
    box.className = 'empty';
    box.textContent = '还没有选择菜品';
    $('orderBtn').disabled = true;
    return;
  }
  box.className = '';
  let total = 0;
  const rows = [...state.cart.values()].map(({ dish, amount }) => {
    total += dish.price * amount;
    return `<div class="cart-line">
      <span>${dish.name} × ${amount}</span>
      <span>￥${(dish.price * amount).toFixed(2)}
        <button class="ghost tiny" data-minus="${dish.id}">−</button>
      </span>
    </div>`;
  });
  rows.push(`<div class="cart-line"><span>合计</span><span class="total">￥${total.toFixed(2)}</span></div>`);
  box.innerHTML = rows.join('');
  box.querySelectorAll('[data-minus]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.minus);
      const line = state.cart.get(id);
      line.amount -= 1;
      if (line.amount <= 0) state.cart.delete(id);
      renderCart();
    });
  });
  $('orderBtn').disabled = false;
}

async function loadCustomerData() {
  const [{ tables }, { orders }] = await Promise.all([
    api('/api/tables'), api('/api/orders')
  ]);
  state.tables = tables;
  state.orders = orders;
  $('tableSelect').innerHTML = tables
    .map((t) => `<option value="${t.id}" ${t.status === '占用' ? 'disabled' : ''}>
      ${t.num} 号桌${t.status === '占用' ? '（占用中）' : ''}</option>`).join('');
  renderMyOrders();
}

function renderMyOrders() {
  const box = $('myOrders');
  if (!state.orders.length) {
    box.className = 'empty';
    box.textContent = '暂无订单';
    return;
  }
  box.className = '';
  box.innerHTML = state.orders.map((o) => `
    <div class="dish" style="align-items:flex-start">
      <div>
        <div class="name">${o.ordernum} · ${o.tableNum} 号桌</div>
        <div class="meta">${o.details.map((d) => `${d.dishName}×${d.amount}`).join('、')}</div>
        <div class="meta">￥${o.total.toFixed(2)} · ${o.created_at}</div>
      </div>
      <div style="text-align:right">
        <div class="status ${statusClass(o.status)}">${o.status}</div>
        ${o.status === '就餐中' ? `<button class="ghost tiny" data-checkout="${o.id}" style="margin-top:6px">呼叫结账</button>` : ''}
      </div>
    </div>`).join('');
  box.querySelectorAll('[data-checkout]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/orders/${btn.dataset.checkout}/checkout`, { method: 'POST' });
        toast('已通知服务员结账');
        await loadCustomerData();
      } catch (err) { toast(err.message); }
    });
  });
}

async function submitOrder() {
  const items = [...state.cart.values()].map(({ dish, amount }) => ({
    dishId: dish.id, amount
  }));
  try {
    await api('/api/orders', {
      method: 'POST',
      body: JSON.stringify({ tableId: Number($('tableSelect').value), items })
    });
    state.cart.clear();
    renderCart();
    toast('下单成功，等待服务员接单');
    await loadCustomerData();
  } catch (err) {
    toast(err.message);
  }
}

// ---------------- 服务员 ----------------
const NEXT_ACTIONS = {
  待接单: ['制作中', '取消'],
  制作中: ['待上菜', '取消'],
  待上菜: ['就餐中'],
  待结账: ['已完成']
};

async function loadWaiterData() {
  const [{ orders }, { tables }] = await Promise.all([
    api('/api/orders'), api('/api/tables')
  ]);
  state.orders = orders;
  state.tables = tables;
  renderWaiterOrders();
  renderTableBoard();
}

function renderWaiterOrders() {
  const box = $('waiterOrders');
  const active = state.orders.filter((o) => o.status !== '已完成' && o.status !== '已取消');
  if (!active.length) {
    box.className = 'empty';
    box.textContent = '暂无进行中的订单';
    return;
  }
  box.className = '';
  box.innerHTML = active.map((o) => {
    const actions = NEXT_ACTIONS[o.status] || [];
    return `<div class="dish" style="align-items:flex-start">
      <div>
        <div class="name">${o.ordernum} · ${o.tableNum} 号桌</div>
        <div class="meta">${o.details.map((d) => `${d.dishName}×${d.amount}`).join('、')}</div>
        <div class="meta">￥${o.total.toFixed(2)} · ${o.customerName || '顾客'} · ${o.created_at}</div>
      </div>
      <div style="text-align:right">
        <div class="status ${statusClass(o.status)}">${o.status}</div>
        <div style="margin-top:6px">
          ${actions.map((s) => `<button class="ghost tiny" data-move="${o.id}" data-to="${s === '取消' ? '已取消' : s}">${s === '取消' ? '取消订单' : s}</button>`).join(' ')}
        </div>
      </div>
    </div>`;
  }).join('');
  box.querySelectorAll('[data-move]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/orders/${btn.dataset.move}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: btn.dataset.to })
        });
        toast('订单状态已更新');
        await loadWaiterData();
      } catch (err) { toast(err.message); }
    });
  });
}

function renderTableBoard() {
  $('tableBoard').innerHTML = state.tables.map((t) => `
    <div class="dish" style="flex-direction:column;align-items:flex-start">
      <div class="name">${t.num} 号桌</div>
      <div class="meta">
        <span class="status ${t.status === '占用' ? 'paying' : 'done'}">${t.status}</span>
        ${t.currentOrder ? `<br/>${t.currentOrder.ordernum} · ${t.currentOrder.status}` : ''}
      </div>
    </div>`).join('');
}

// ---------------- 餐厅老板 ----------------
async function loadBossData() {
  const [{ orders }, { users }] = await Promise.all([
    api('/api/orders'), api('/api/users')
  ]);
  state.orders = orders;
  state.users = users;
  renderUserTable();
  renderBossOrders();
}

/** 服务员账号管理（对应用例：分配权限） */
function renderUserTable() {
  const box = $('userTable');
  if (!state.users || !state.users.length) {
    box.className = 'empty';
    box.textContent = '暂无服务员账号，可在上方新增';
    return;
  }
  box.className = '';
  box.innerHTML = `<table>
    <thead><tr><th>账号</th><th>身份</th><th>状态</th><th>操作</th></tr></thead>
    <tbody>
    ${state.users.map((u) => `<tr>
        <td>${u.userid}</td>
        <td>服务员</td>
        <td><span class="status ${u.active ? 'done' : 'canceled'}">${u.active ? '启用' : '停用'}</span></td>
        <td>
          <button class="ghost tiny" data-toggle="${u.id}" data-active="${u.active}">
            ${u.active ? '停用' : '启用'}
          </button>
          <button class="ghost tiny danger" data-del="${u.id}" data-name="${u.userid}">删除</button>
        </td>
      </tr>`).join('')}
    </tbody></table>`;

  box.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm(`确定删除服务员账号「${btn.dataset.name}」？\n删除后该账号无法登录，历史订单仍保留。`)) {
        return;
      }
      try {
        await api(`/api/users/${btn.dataset.del}`, { method: 'DELETE' });
        toast('账号已删除');
        await loadBossData();
      } catch (err) { toast(err.message); }
    });
  });

  box.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextActive = btn.dataset.active === '1' ? false : true;
      try {
        await api(`/api/users/${btn.dataset.toggle}`, {
          method: 'PATCH', body: JSON.stringify({ active: nextActive })
        });
        toast(nextActive ? '账号已启用' : '账号已停用');
        await loadBossData();
      } catch (err) { toast(err.message); }
    });
  });
}

function renderBossDishes() {
  const box = $('bossDishes');
  const dishes = state.menus.flatMap((m) => m.dishes);
  if (!dishes.length) {
    box.innerHTML = '<div class="empty">菜单为空，请先新增菜品</div>';
    return;
  }
  box.innerHTML = `<table>
    <thead><tr><th>名称</th><th>分类</th><th>价格</th><th>操作</th></tr></thead>
    <tbody>
    ${dishes.map((d) => `<tr>
      <td>${d.name}</td>
      <td>${d.category || '-'}</td>
      <td>￥${d.price.toFixed(2)}</td>
      <td>
        <button class="ghost tiny" data-price="${d.id}" data-old="${d.price}">改价</button>
        <button class="ghost tiny" data-del="${d.id}">下架</button>
      </td>
    </tr>`).join('')}
    </tbody></table>`;
  box.querySelectorAll('[data-price]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const price = prompt('新的价格', btn.dataset.old);
      if (price === null) return;
      try {
        await api(`/api/dishes/${btn.dataset.price}`, {
          method: 'PUT', body: JSON.stringify({ price: Number(price) })
        });
        toast('价格已更新');
        await loadMenus();
      } catch (err) { toast(err.message); }
    });
  });
  box.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('确定下架该菜品？')) return;
      try {
        await api(`/api/dishes/${btn.dataset.del}`, { method: 'DELETE' });
        toast('菜品已下架');
        await loadMenus();
      } catch (err) { toast(err.message); }
    });
  });
}

function renderBossOrders() {
  const box = $('bossOrders');
  if (!state.orders.length) {
    box.className = 'empty';
    box.textContent = '暂无订单';
    return;
  }
  box.className = '';
  const revenue = state.orders
    .filter((o) => o.status === '已完成')
    .reduce((s, o) => s + o.total, 0);
  box.innerHTML = `<p class="meta" style="color:#857a6d;font-size:13px">
      已完成订单营业额：<span class="total">￥${revenue.toFixed(2)}</span>
    </p>
    <table>
    <thead><tr><th>订单号</th><th>桌号</th><th>顾客</th><th>金额</th><th>状态</th><th>时间</th></tr></thead>
    <tbody>
    ${state.orders.map((o) => `<tr>
      <td>${o.ordernum}</td><td>${o.tableNum}</td><td>${o.customerName || '-'}</td>
      <td>￥${o.total.toFixed(2)}</td>
      <td><span class="status ${statusClass(o.status)}">${o.status}</span></td>
      <td>${o.created_at}</td>
    </tr>`).join('')}
    </tbody></table>`;
}

function statusClass(status) {
  if (status === '已完成') return 'done';
  if (status === '已取消') return 'canceled';
  if (status === '待结账') return 'paying';
  return '';
}

// ---------------- 事件绑定 ----------------
$('loginBtn').addEventListener('click', login);

// 注册顾客账号
$('showRegister').addEventListener('click', (e) => {
  e.preventDefault();
  $('login').classList.add('hidden');
  $('register').classList.remove('hidden');
});
$('backToLogin').addEventListener('click', (e) => {
  e.preventDefault();
  $('register').classList.add('hidden');
  $('login').classList.remove('hidden');
});

$('registerBtn').addEventListener('click', async () => {
  const userid = $('regUserid').value.trim();
  const password = $('regPassword').value;
  const password2 = $('regPassword2').value;
  if (password !== password2) {
    toast('两次输入的密码不一致');
    return;
  }
  try {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ userid, password, phone: $('regPhone').value.trim() })
    });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem('token', data.token);
    $('register').classList.add('hidden');
    toast(`注册成功，欢迎你，${data.user.name}`);
    await enterApp();
  } catch (err) {
    toast(err.message);
  }
});

// 身份快捷选择：只填充账号密码，不自动登录
document.querySelectorAll('.role-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    $('userid').value = btn.dataset.role;
    $('password').value = '123456';
    document.querySelectorAll('.role-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    $('password').focus();
    toast(`已填入「${roleName(btn.dataset.role)}」账号，点击登录进入`);
  });
});
$('logout').addEventListener('click', logout);
$('orderBtn').addEventListener('click', submitOrder);
$('addWaiterBtn').addEventListener('click', async () => {
  try {
    await api('/api/users', {
      method: 'POST',
      body: JSON.stringify({
        userid: $('newWaiterUserid').value.trim(),
        password: $('newWaiterPassword').value
      })
    });
    $('newWaiterUserid').value = '';
    $('newWaiterPassword').value = '';
    toast('服务员账号已创建');
    await loadBossData();
  } catch (err) { toast(err.message); }
});

$('addDishBtn').addEventListener('click', async () => {
  const menuId = state.menus[0] && state.menus[0].id;
  try {
    await api('/api/dishes', {
      method: 'POST',
      body: JSON.stringify({
        menuId,
        name: $('newDishName').value.trim(),
        price: Number($('newDishPrice').value),
        category: $('newDishCategory').value.trim()
      })
    });
    $('newDishName').value = '';
    $('newDishPrice').value = '';
    $('newDishCategory').value = '';
    toast('菜品已新增');
    await loadMenus();
  } catch (err) { toast(err.message); }
});

const demoRole = new URLSearchParams(location.search).get('demo');
if (demoRole) {
  demoLogin(demoRole);
} else if (location.hash === '#register') {
  // 支持 /#register 直接打开注册页，便于演示与截图
  $('login').classList.add('hidden');
  $('register').classList.remove('hidden');
} else {
  restore();
}
