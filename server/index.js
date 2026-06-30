/**
 * 服务入口
 */

require('dotenv').config();
const { loadLocalEnv } = require('./src/utils/env');
const app = require('./src/app');

loadLocalEnv();

const PORT = Number(process.env.PORT || 3001);
const server = app.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`);
});

// 优雅关闭
const gracefulShutdown = (signal) => {
  server.close(() => {
    console.log('HTTP 服务已关闭');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('强制退出');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
