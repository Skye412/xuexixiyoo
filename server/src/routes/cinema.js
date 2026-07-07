/**
 * 影视搜索路由
 */

const express = require('express');
const router = express.Router();
const { createRateLimiter } = require('../middleware/rateLimiter');
const {
  healthController,
  searchController,
  directoryController,
  previewImageController,
  saveQuarkController
} = require('../controller/cinema');

router.get('/api/health', healthController);
router.get('/api/cinema/search', createRateLimiter(), searchController);
router.get('/api/cinema/directory', createRateLimiter(), directoryController);
router.post('/api/cinema/save-quark', createRateLimiter(), saveQuarkController);
router.get('/api/cinema/preview-image', previewImageController);

module.exports = router;
