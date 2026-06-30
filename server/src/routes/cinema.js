/**
 * 影视搜索路由
 */

const express = require('express');
const router = express.Router();
const { createRateLimiter } = require('../middleware/rateLimiter');
const { healthController, searchController } = require('../controller/cinema');

router.get('/api/health', healthController);
router.get('/api/cinema/search', createRateLimiter(), searchController);

module.exports = router;
