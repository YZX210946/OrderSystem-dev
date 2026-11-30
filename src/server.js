/**
 * 服务启动入口
 * @author 叶芷欣 (yzx) 学号：2024214387
 */
const app = require('./app');
const { DB_FILE, get } = require('./db');

const PORT = Number(process.env.PORT) || 3000;

// 云平台首次部署时数据库是空的，自动写入演示数据，保证页面打开即可用
if (get('SELECT COUNT(*) AS c FROM user').c === 0) {
  console.log('检测到空数据库，正在初始化演示数据...');
  require('./db/seed').seed();
}

app.listen(PORT, () => {
  console.log(`订单系统已启动： http://localhost:${PORT}`);
  console.log(`数据库文件： ${DB_FILE}`);
});
