/**
 * 影视搜索控制器
 */

const { searchCinema, validateQuery, normalizeSearchMode } = require('../service/cinema');
const { fetchQuarkDirectory } = require('../service/quarkDirectory');
const { fetchQuarkPreviewImage } = require('../service/quarkPreview');
const { saveQuarkShare } = require('../service/quarkSave');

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

async function directoryController(req, res) {
  const url = String(req.query.url || '').trim();

  if (!url) {
    res.status(400).json({ error: '缺少网盘分享链接。' });
    return;
  }

  try {
    const directory = await fetchQuarkDirectory(url);
    res.json(directory);
  } catch (error) {
    if (error.code === 'UNSUPPORTED_SOURCE') {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(502).json({ error: '目录读取失败，请稍后再试。' });
  }
}

async function previewImageController(req, res) {
  const url = String(req.query.url || '').trim();

  if (!url) {
    res.status(400).json({ error: '缺少预览图片地址。' });
    return;
  }

  try {
    const image = await fetchQuarkPreviewImage(url);
    res.setHeader('Content-Type', image.contentType);
    res.setHeader('Cache-Control', 'public, max-age=1800');
    res.send(image.body);
  } catch (error) {
    if (error.code === 'INVALID_PREVIEW_URL') {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(502).json({ error: '预览图片读取失败。' });
  }
}

async function saveQuarkController(req, res) {
  const url = String(req.body?.url || '').trim();
  const folderName = String(req.body?.folderName || '').trim();

  if (!url) {
    res.status(400).json({ error: '缺少夸克分享链接。' });
    return;
  }

  try {
    const result = await saveQuarkShare(url, { folderName });
    res.json(result);
  } catch (error) {
    if (error.code === 'UNSUPPORTED_SOURCE') {
      res.status(400).json({ error: error.message });
      return;
    }

    if (error.code === 'MISSING_QUARK_COOKIE') {
      res.status(400).json({ error: error.message });
      return;
    }

    if (error.code === 'EMPTY_SHARE') {
      res.status(409).json({ error: error.message });
      return;
    }

    res.status(502).json({ error: error.message || '保存到夸克网盘失败。' });
  }
}

module.exports = {
  healthController,
  searchController,
  directoryController,
  previewImageController,
  saveQuarkController
};
