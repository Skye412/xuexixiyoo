/**
 * 影视搜索控制器
 */

const { searchCinema, validateQuery, normalizeSearchMode } = require('../service/cinema');

/**
 * 健康检查
 */
function healthController(_req, res) {
  res.json({ ok: true });
}

/**
 * 影视搜索
 */
async function searchController(req, res) {
  const validation = validateQuery(req.query.q);
  const mode = normalizeSearchMode(req.query.mode);

  if (!validation.ok) {
    res.status(400).json({ error: validation.error });
    return;
  }

  try {
    const results = await searchCinema(validation.query, { mode });
    res.json({
      query: validation.query,
      mode,
      count: results.length,
      results
    });
  } catch (_error) {
    res.status(502).json({ error: '搜索服务暂时不可用，请稍后再试。' });
  }
}

module.exports = { healthController, searchController };
