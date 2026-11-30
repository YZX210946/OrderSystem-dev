# GitHub 操作指南（任务二）

> 仓库名按实验要求为 **OrderSystem-dev**。

## 一、你需要做的（约 1 分钟）

1. 打开 <https://github.com/new>
2. **Repository name** 填 `OrderSystem-dev`
3. 可见性选 **Public**（老师要能点开截图里的链接）
4. **不要**勾选 "Add a README file"（本地已有，勾了会冲突）
5. 点 **Create repository**
6. 把页面上的仓库地址（`https://github.com/你的用户名/OrderSystem-dev.git`）发我

拿到地址后我会执行：

```bash
git remote add origin <你的仓库地址>
git push -u origin main
```

执行到 push 时，Git 凭据管理器会弹出 GitHub 登录窗口，**你在弹窗里登录一次**即可，之后我就把代码和全部分支推上去。

> 如果不想用弹窗，也可以自己在 PowerShell 里跑上面两条命令，效果一样。

## 二、推送完成后需要你截的图

| 编号 | 截图内容 | 说明 |
| --- | --- | --- |
| G1 | 仓库首页 | 能看到仓库名 `OrderSystem-dev`、文件列表、README 渲染 |
| G2 | Commits 列表 | 点 "Commits"，显示 9 条以上提交与作者 `yzx` |
| G3 | 分支页面 | 点分支下拉框，能看到 `main` 与 `feature/order-search` |
| G4 | 某次合并提交 | 打开 `merge: 合并 feature/order-search 到 main` 这次提交，显示 "2 parents" |
| G5 | 代码文件页 | 随便打开 `src/services/orderService.js`，证明代码在仓库里 |

## 三、本地已有的证据（我已生成）

| 文件 | 内容 |
| --- | --- |
| `docs/screenshots/05-git-提交历史.png` | `git log --graph` 的真实输出，可看到分支分叉与合并 |
| `docs/screenshots/06-接口测试结果.png` | 6 个接口测试全部通过 |

## 四、实验报告里可以这样写

> 在 GitHub 上创建公有仓库 `OrderSystem-dev`，本地通过 `git remote add` 关联后推送。开发过程中遵循「主干稳定、功能分支开发」的策略：订单号搜索功能在 `feature/order-search` 分支完成，与此同时主干上并行开发了按桌号筛选功能。两者都修改了 `listOrders()` 的函数签名与过滤逻辑，合并时产生冲突，手工解决后重新运行全部接口测试通过，最终以合并提交的形式回到 `main`。

## 五、注意事项

- 截图里要能看到**提交作者**（`yzx`）和仓库地址，满足实验"真实性"要求
- README 第一行的**学号**记得先填上再推送，否则截图里没有学号
- 如果想保留 `feature/order-search` 分支用于截图，推送时用 `git push origin --all`（我会一起推）
