# GitHub 操作记录（任务二）

**状态：已完成**（2026-11-30）

## 一、仓库信息

| 项目 | 内容 |
| --- | --- |
| 仓库地址 | <https://github.com/YZX210946/OrderSystem-dev> |
| 可见性 | Public |
| 默认分支 | main |
| 分支 | `main`、`feature/order-search` |
| 提交数 | 11 条（含 1 次合并提交） |

## 二、已完成的操作

1. 创建公有仓库 `OrderSystem-dev`，未勾选自动生成 README（本地已有）
2. 本地关联远端并推送主干：`git remote add origin` + `git push -u origin main`
3. 推送功能分支：`git push origin feature/order-search`
4. 抓取仓库页面截图，存于 `docs/screenshots/`

## 三、已生成的截图

| 文件 | 内容 |
| --- | --- |
| `08-GitHub-仓库首页.png` | 仓库主页、文件列表、README |
| `09-GitHub-提交历史.png` | Commits 列表，可见作者与提交信息 |
| `10-GitHub-分支列表.png` | main 与 feature/order-search 两个分支 |
| `11-GitHub-合并提交.png` | 合并提交详情（两个 parent） |
| `12-GitHub-代码文件.png` | `src/services/orderService.js` 源码页 |

## 四、分支与冲突过程（可直接写进报告）

**分支策略**：`main` 保持可运行，功能在 `feature/*` 分支开发后合并。

**冲突构造过程**：

1. 在 `feature/order-search` 分支给 `listOrders()` 增加 `keyword` 参数（订单号模糊搜索）
2. 同时 `main` 上给同一个函数增加 `tableId` 参数（按桌号筛选）
3. 两处修改都落在函数签名与状态过滤之后，合并时 Git 无法自动决定

**合并时的输出**：

```
$ git merge feature/order-search
Auto-merging src/app.js
CONFLICT (content): Merge conflict in src/app.js
Auto-merging src/services/orderService.js
CONFLICT (content): Merge conflict in src/services/orderService.js
Automatic merge failed; fix conflicts and then commit the result.
```

**解决方式**：手工删除冲突标记，保留两边的过滤条件，函数签名改为
`listOrders({ user, status, tableId, keyword })`，重新运行 6 个接口测试全部通过后提交合并。

## 五、报告里可以直接用的一段话

> 项目代码托管于 GitHub 公有仓库 `OrderSystem-dev`。开发采用主干加功能分支的策略：订单号搜索功能在 `feature/order-search` 分支完成，与此同时主干上并行开发了按桌号筛选功能。由于两者都修改了 `listOrders()` 的函数签名与过滤逻辑，合并时在 `src/app.js` 与 `src/services/orderService.js` 两处产生冲突。手工解决冲突并保留两项功能后，重新运行全部接口测试确认通过，最终以合并提交回到 `main`，全程共 11 次提交。

## 六、注意

- 用于本次推送的临时 token 已在完成后撤销，仓库中未保存任何凭据
- 若之后要再推送，需要重新授权（Git 凭据管理器会弹窗）
