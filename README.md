# 订单系统（OrderSystem）

餐厅点餐管理系统 —— 软件项目管理实验三、四的完整实践项目。

> **学号：`________`　姓名：叶芷欣**
> （提交前请把学号补上，Git 提交作者为 `yzx`，与本文一致）

## 一、系统简介

面向中小餐厅的点餐管理系统，支持三类角色：

| 角色 | 主要功能 |
| --- | --- |
| 食客（顾客） | 浏览菜单、点餐下单、查看订单状态、呼叫结账 |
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
| `customer` | 食客 |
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
| GET | `/api/menu` | 菜单与菜品 |
| GET | `/api/tables` | 餐桌状态 |
| POST | `/api/orders` | 点餐下单 |
| GET | `/api/orders` | 订单查询（按角色过滤） |
| PATCH | `/api/orders/:id/status` | 订单状态流转 |
| POST | `/api/orders/:id/checkout` | 呼叫结账 / 结账 |
| POST/PUT/DELETE | `/api/dishes` | 菜品维护（老板） |

## 六、开发记录

开发过程中的问题与解决过程记录在 `docs/开发记录.md`。
