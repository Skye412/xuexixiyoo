/**
 * Quark preview image proxy helpers
 */

const { SEARCH_TIMEOUT_MS } = require('../utils/constants');

const ALLOWED_PREVIEW_HOST_SUFFIX = '.drive.quark.cn';

function validateQuarkPreviewUrl(value) {
  const raw = String(value || '').trim();

  try {
    const url = new URL(raw);

    if (url.protocol !== 'https:' || !url.hostname.endsWith(ALLOWED_PREVIEW_HOST_SUFFIX)) {
      return {
        ok: false,
        error: '不支持的预览图片地址。'
      };
    }

    return {
      ok: true,
      url: url.toString()
    };
  } catch {
    return {
      ok: false,
      error: '不支持的预览图片地址。'
    };
  }
}

async function fetchQuarkPreviewImage(url, options = {}) {
  const validation = validateQuarkPreviewUrl(url);

  if (!validation.ok) {
    const error = new Error(validation.error);
    error.code = 'INVALID_PREVIEW_URL';
    throw error;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs || SEARCH_TIMEOUT_MS);

  try {
    const response = await fetch(validation.url, {
      signal: controller.signal,
      headers: {
        Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        Referer: 'https://pan.quark.cn/',
        'User-Agent': 'Mozilla/5.0'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const body = Buffer.from(await response.arrayBuffer());

    return {
      contentType,
      body
    };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  validateQuarkPreviewUrl,
  fetchQuarkPreviewImage
};
