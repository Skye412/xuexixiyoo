/**
 * WP365 搜索源
 */

const { SEARCH_TIMEOUT_MS } = require('../utils/constants');
const { requestJson } = require('../utils/httpClient');
const { normalizeSource, sourceFromUrl } = require('./scorer');

/**
 * 从 WP365 搜索影视资源
 */
async function searchWp365(query, options = {}) {
  const baseUrl = String(options.baseUrl || process.env.WP365_BASE_URL || 'https://pan.365wp.top').replace(/\/+$/u, '');
  const pageSize = Number(options.pageSize || process.env.WP365_PAGE_SIZE || 20);
  const params = new URLSearchParams({
    keyword: query,
    page: String(options.page || 1),
    pageSize: String(pageSize)
  });

  try {
    const data = await requestJson(`${baseUrl}/api/interface/search?${params.toString()}`, {
      timeoutMs: options.timeoutMs || SEARCH_TIMEOUT_MS,
      headers: {
        Referer: `${baseUrl}/`,
        'User-Agent': 'Mozilla/5.0'
      }
    });

    if (data?.code !== 200) {
      return [];
    }

    return (data?.data?.list || []).map((item) => {
      const source = normalizeSource(item.disk_type || item.disk_type_label || '');

      return {
        title: String(item.title || ''),
        source,
        site: 'wp365',
        url: String(item.url || ''),
        sourcePageUrl: `${baseUrl}/?keyword=${encodeURIComponent(query)}`,
        extra: {
          rawSource: item.source || '',
          diskTypeLabel: item.disk_type_label || ''
        }
      };
    }).filter((item) => item.title);
  } catch {
    return [];
  }
}

/**
 * 从 WP365 结果提取直链
 */
async function extractWp365Links(result, options = {}) {
  const baseUrl = String(options.baseUrl || process.env.WP365_BASE_URL || 'https://pan.365wp.top').replace(/\/+$/u, '');

  if (!result.url) {
    return [];
  }

  if (/^https?:\/\//iu.test(result.url) && /pan\.(quark|baidu)\.|aliyundrive|123pan/iu.test(result.url)) {
    return [{ source: sourceFromUrl(result.url), url: result.url, code: '' }];
  }

  try {
    const data = await requestJson(`${baseUrl}/api/transfer-share/transfer-share`, {
      method: 'POST',
      body: JSON.stringify({ encrypted_url: result.url }),
      timeoutMs: options.timeoutMs || SEARCH_TIMEOUT_MS,
      headers: {
        'Content-Type': 'application/json',
        Referer: `${baseUrl}/`,
        'User-Agent': 'Mozilla/5.0'
      }
    });

    const shareUrl = data?.code === 200 ? data?.data?.share_url : '';
    return shareUrl ? [{ source: sourceFromUrl(shareUrl), url: shareUrl, code: '' }] : [];
  } catch {
    return [];
  }
}

module.exports = { searchWp365, extractWp365Links };
