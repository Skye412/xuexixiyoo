/**
 * HTTP 客户端封装
 */

const { SEARCH_TIMEOUT_MS } = require('./constants');

async function requestJson(url, options = {}) {
  const text = await requestText(url, options);
  return JSON.parse(text);
}

async function requestText(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs || SEARCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: options.method || 'GET',
      body: options.body,
      signal: controller.signal,
      headers: options.headers || {}
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const bytes = await response.arrayBuffer();
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { requestJson, requestText };
