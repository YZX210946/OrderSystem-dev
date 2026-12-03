# 订单系统（OrderSystem）

餐厅点餐管理系统 —— 软件项目管理实验三、四的完整实践项目。

> **学号：2024214387**

## 一、系统简介

面向中小餐厅的点餐管理系统，支持三类角色：

| 角色 | 主要功能 |
| --- | --- |
| 顾客 | 注册账号、浏览菜单、点餐下单、查看订单状态、呼叫结账 |
| 服务员 | 接单、上菜、处理结账、查询餐桌状态 |
| 餐厅老板 | 维护菜单与菜品、管理服务员账号、查看全部订单与营业额 |

系统的 UML 设计（用例图、类图、订单状态图）见 `docs/` 目录与
`OrderSystemUseCase.oom`、`OrderSystemClass.oom`、`OrderSystemState.oom`。

## 二、技术栈

| 层次 | 选型 | 说明 |
| --- | --- | --- |
| 后端 | Node.js 24 + Express 4 | 轻量、部署方便 |
| 数据库 | SQLite（Node 内置 `node:sqlite`） | 零编译依赖，数据文件持久化 |
| 前端 | 原生 HTML / CSS / JavaScript | 无构建步骤，直接由 Express 托管 |
| 版本控制 | Git | 分支开发、冲突解决见下文 |

## 三、目录结构

```
OrderSystem/
├── src/
│   ├── server.js          # 启动入口
│   ├── app.js             # Express 应用装配
│   ├── db/
│   │   ├── index.js       # 数据库连接与建表
│   │   └── seed.js        # 初始化演示数据
│   ├── services/          # 业务逻辑（对应用例）
│   └── routes/            # HTTP 接口
├── public/                # 前端页面
├── data/                  # SQLite 数据文件（不纳入版本控制）
├── docs/                  # 设计文档与截图
└── test/                  # 接口测试
```

## 四、本地运行

```bash
npm install          # 安装依赖
npm run seed         # 初始化演示数据（可重复执行，会重建数据）
npm start            # 启动服务，默认 http://localhost:3000
```

默认账号（密码均为 `123456`）：

| 账号 | 角色 |
| --- | --- |
| `customer` | 顾客 |
| `waiter` | 服务员 |
| `boss` | 餐厅老板 |

演示与截图辅助（仅课程演示用）：

```bash
npm run demo                      # 生成几条不同状态的演示订单
# 浏览器访问 http://localhost:3000/?demo=customer 可直接以该角色登录
```

## 五、核心接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/login` | 登录 |
| POST | `/api/auth/register` | 顾客自助注册（自动登录） |
| GET | `/api/menu` | 菜单与菜品 |
| GET | `/api/tables` | 餐桌状态 |
| POST | `/api/orders` | 点餐下单 |
| GET | `/api/orders` | 订单查询（按角色过滤） |
| PATCH | `/api/orders/:id/status` | 订单状态流转 |
| POST | `/api/orders/:id/checkout` | 呼叫结账 / 结账 |
| POST/PUT/DELETE | `/api/dishes` | 菜品维护（老板） |
| GET | `/api/users` | 服务员账号列表（老板） |
| POST | `/api/users` | 新增服务员账号（老板） |
| PATCH | `/api/users/:id` | 停用 / 启用服务员账号（老板） |
| DELETE | `/api/users/:id` | 删除服务员账号（老板） |

## 六、开发记录

开发过程中的问题与解决过程记录在 `docs/开发记录.md`。

## 七、部署

### 已上线的公网地址

**<https://licensed-bandwidth-background-represents.trycloudflare.com>**

通过 Cloudflare Tunnel 把本机服务映射到公网，用于验收演示。
该地址随隧道进程存续，进程停止后失效（实验文档允许使用此类临时隧道，需在报告中注明）。
演示账号见第四节，也可用 `?demo=customer`、`?demo=waiter`、`?demo=boss` 直接切角色。

### 长期部署（可选）

仓库包含 `render.yaml`，可直接在 [Render](https://render.com) 上一键部署：

1. 注册 Render 并绑定 GitHub 账号
2. **New → Blueprint**，选择仓库 `OrderSystem-dev`
3. Render 读取 `render.yaml` 自动创建 Web Service（Node 24，免费实例）
4. 部署完成后得到形如 `https://order-system-xxxx.onrender.com` 的公网地址
5. 首次访问时数据库为空，服务会自动写入演示数据（3 个账号、8 个菜品、8 张餐桌）

> 免费实例闲置一段时间会休眠，首次访问需要等待十几秒唤醒，属正常现象。
> SQLite 数据文件位于容器内，实例重启后会重置为初始演示数据。
