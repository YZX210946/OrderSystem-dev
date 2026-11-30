/**
 * 服务启动入口
 * @author 叶芷欣 (yzx) 学号：2024214387
 */
const app = require('./app');
const { DB_FILE } = require('./db');

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`订单系统已启动： http://localhost:${PORT}`);
  console.log(`数据库文件： ${DB_FILE}`);
});
