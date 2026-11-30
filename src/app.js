/**
 * 路由装配
 * @author 学号 2024214387
 */
const express = require('express');
const path = require('node:path');
const authService = require('./services/authService');
const menuService = require('./services/menuService');
const orderService = require('./services/orderService');
const tableService = require('./services/tableService');
const userService = require('./services/userService');
const { ORDER_STATUS } = require('./domain/constants');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

/** 登录校验中间件 */
function requireAuth(req, res, next) {
  const user = authService.currentUser(req);
  if (!user) {
    return res.status(401).json({ error: '请先登录' });
  }
  req.user = user;
  return next();
}

/** 角色校验中间件 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: '当前角色无权执行该操作' });
    }
    return next();
  };
}

// ---------------- 登录 ----------------
app.post('/api/auth/login', (req, res) => {
  const { userid, password } = req.body || {};
  const result = authService.login(userid, password);
  if (result.error) return res.status(400).json({ error: result.error });
  return res.json(result);
});

app.post('/api/auth/register', (req, res) => {
  const { userid, password, phone } = req.body || {};
  const result = authService.register({ userid, password, phone });
  if (result.error) return res.status(400).json({ error: result.error });
  return res.status(201).json(result);
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  authService.logout(req.headers['x-token']);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => res.json({ user: req.user }));

// ---------------- 菜单 ----------------
app.get('/api/menu', (req, res) => {
  res.json({ menus: menuService.listMenus() });
});

// ---------------- 菜品维护（老板） ----------------
app.post('/api/dishes', requireAuth, requireRole('boss'), (req, res) => {
  const result = menuService.createDish({
    menuId: Number(req.body.menuId),
    name: req.body.name,
    price: req.body.price,
    category: req.body.category,
    picture: req.body.picture
  });
  if (result.error) return res.status(400).json({ error: result.error });
  return res.status(201).json(result);
});

app.put('/api/dishes/:id', requireAuth, requireRole('boss'), (req, res) => {
  const result = menuService.updateDish(Number(req.params.id), req.body || {});
  if (result.error) return res.status(400).json({ error: result.error });
  return res.json(result);
});

app.delete('/api/dishes/:id', requireAuth, requireRole('boss'), (req, res) => {
  const result = menuService.removeDish(Number(req.params.id));
  if (result.error) return res.status(400).json({ error: result.error });
  return res.json(result);
});

// ---------------- 餐桌 ----------------
app.get('/api/tables', requireAuth, (req, res) => {
  res.json({ tables: tableService.listTables() });
});

// ---------------- 订单 ----------------
app.get('/api/orders', requireAuth, (req, res) => {
  const orders = orderService.listOrders({
    user: req.user,
    status: req.query.status,
    tableId: req.query.tableId,
    keyword: req.query.keyword
  });
  res.json({ orders, statuses: Object.values(ORDER_STATUS) });
});

app.get('/api/orders/:id', requireAuth, (req, res) => {
  const order = orderService.getOrder(Number(req.params.id));
  if (!order) return res.status(404).json({ error: '订单不存在' });
  return res.json({ order });
});

app.post('/api/orders', requireAuth, requireRole('customer', 'waiter'), (req, res) => {
  const { tableId, items, remark } = req.body || {};
  const result = orderService.createOrder({
    customerId: req.user.id,
    tableId: Number(tableId),
    items,
    remark
  });
  if (result.error) return res.status(400).json({ error: result.error });
  return res.status(201).json(result);
});

app.patch('/api/orders/:id/status', requireAuth, requireRole('waiter', 'boss'), (req, res) => {
  const { status } = req.body || {};
  const result = orderService.transitStatus(Number(req.params.id), status, req.user);
  if (result.error) return res.status(400).json({ error: result.error });
  return res.json(result);
});

// 呼叫结账：食客触发「就餐中 -> 待结账」
app.post('/api/orders/:id/checkout', requireAuth, (req, res) => {
  const result = orderService.transitStatus(Number(req.params.id), ORDER_STATUS.PAYING, req.user);
  if (result.error) return res.status(400).json({ error: result.error });
  return res.json(result);
});

// ---------------- 服务员账号管理（老板） ----------------
// 老板只能管理服务员账号：新增、停用、启用
app.get('/api/users', requireAuth, requireRole('boss'), (req, res) => {
  res.json({ users: userService.listWaiters() });
});

app.post('/api/users', requireAuth, requireRole('boss'), (req, res) => {
  const { userid, password } = req.body || {};
  const result = userService.createWaiter({ userid, password });
  if (result.error) return res.status(400).json({ error: result.error });
  return res.status(201).json(result);
});

app.patch('/api/users/:id', requireAuth, requireRole('boss'), (req, res) => {
  const { active } = req.body || {};
  if (active === undefined) {
    return res.status(400).json({ error: '只支持修改启用状态' });
  }
  const result = userService.setWaiterActive(Number(req.params.id), active);
  if (result.error) return res.status(400).json({ error: result.error });
  return res.json(result);
});

app.delete('/api/users/:id', requireAuth, requireRole('boss'), (req, res) => {
  const result = userService.deleteWaiter(Number(req.params.id));
  if (result.error) return res.status(400).json({ error: result.error });
  return res.json(result);
});

// ---------------- 兜底 ----------------
app.use('/api', (req, res) => res.status(404).json({ error: '接口不存在' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: '服务器内部错误' });
  next;
});

module.exports = app;
