/**
 * 限流中间件
 */

function createRateLimiter({ windowMs = 60000, max = 20 } = {}) {
  const buckets = new Map();

  return function rateLimit(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'anonymous';
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    bucket.count += 1;

    if (bucket.count > max) {
      res.status(429).json({ error: '搜索太频繁，请稍后再试。' });
      return;
    }

    next();
  };
}

module.exports = { createRateLimiter };
