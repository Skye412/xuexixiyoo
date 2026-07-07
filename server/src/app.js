/**
 * Express 应用配置
 */

const express = require('express');
const path = require('node:path');
const cinemaRoutes = require('./routes/cinema');

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// ─── 路由挂载 ───────────────────────────────────
app.use(cinemaRoutes);

// ─── 静态文件服务 ─────────────────────────────────
if (process.env.STATIC_ROOT) {
  const staticRoot = path.resolve(process.env.STATIC_ROOT);
  const searchCinemaIndex = path.join(staticRoot, 'SearchCinema', 'index.html');

  app.use(express.static(staticRoot));
  app.get(['/SearchCinema', '/SearchCinema/*'], (_req, res) => {
    res.sendFile(searchCinemaIndex);
  });
}

module.exports = app;
