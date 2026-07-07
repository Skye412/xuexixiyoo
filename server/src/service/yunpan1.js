/**
 * Yunpan1 搜索源
 */

const { SEARCH_TIMEOUT_MS } = require('../utils/constants');
const { requestText } = require('../utils/httpClient');
const {
  sourceFromText,
  cleanText,
  decodeHtml,
  normalizeForSearch,
  findFirst,
  dedupeResults,
  dedupeLinks,
  sourceFromUrl,
  parseNumberList,
  extractCodeNear
} = require('./scorer');

/**
 * 从 Yunpan1 搜索影视资源
 */
async function searchYunpan1(query, options = {}) {
  const client = createYunpan1Client(options);
  let results = [];

  if (client.cookie) {
    results = await searchYunpan1Discuz(client, query);
  }

  if (!results.length) {
    results = await scanYunpan1Forums(client, query);
  }

  return dedupeResults(results);
}

/**
 * 创建 Yunpan1 客户端配置
 */
function createYunpan1Client(options = {}) {
  return {
    baseUrl: String(options.baseUrl || process.env.YUNPAN1_BASE_URL || 'https://yunpan1.cc').replace(/\/+$/u, ''),
    cookie: String(options.cookie ?? process.env.YUNPAN1_COOKIE ?? ''),
    timeoutMs: Number(options.timeoutMs || process.env.YUNPAN1_TIMEOUT_MS || SEARCH_TIMEOUT_MS),
    fallbackFids: parseNumberList(options.fallbackFids || process.env.YUNPAN1_FALLBACK_FIDS, [2, 3]),
    scanPages: Number(options.scanPages || process.env.YUNPAN1_SCAN_PAGES || 3)
  };
}

/**
 * 通过 Discuz 搜索接口查找帖子
 */
async function searchYunpan1Discuz(client, query) {
  try {
    const index = await requestText(`${client.baseUrl}/`, {
      timeoutMs: client.timeoutMs,
      headers: yunpan1Headers(client, `${client.baseUrl}/`)
    });
    const formhash = findFirst(index, /name=["']formhash["']\s+value=["']([^"']+)/iu)
      || findFirst(index, /formhash=([a-f0-9]{8})/iu);

    if (!formhash) {
      return [];
    }

    const body = new URLSearchParams({
      mod: 'forum',
      formhash,
      srchtype: 'title',
      srhfid: '0',
      srhlocality: 'portal::index',
      srchtxt: query,
      searchsubmit: 'true'
    }).toString();

    const html = await requestText(`${client.baseUrl}/search.php?searchsubmit=yes`, {
      method: 'POST',
      body,
      timeoutMs: client.timeoutMs,
      headers: yunpan1Headers(client, `${client.baseUrl}/`, 'application/x-www-form-urlencoded')
    });

    if (isGuestBlocked(html)) {
      return [];
    }

    return parseYunpan1Threads(html, query);
  } catch {
    return [];
  }
}

/**
 * 扫描论坛版块查找帖子（备用方案）
 */
async function scanYunpan1Forums(client, query) {
  const pages = Array.from({ length: Math.max(1, client.scanPages) }, (_value, index) => index + 1);
  const targets = client.fallbackFids.flatMap((fid) => pages.map((page) => ({ fid, page })));
  const groups = await Promise.allSettled(targets.map(({ fid, page }) => {
    const url = `${client.baseUrl}/forum.php?mod=forumdisplay&fid=${encodeURIComponent(fid)}&page=${encodeURIComponent(page)}`;
    return requestText(url, {
      timeoutMs: client.timeoutMs,
      headers: yunpan1Headers(client, `${client.baseUrl}/`)
    }).then((html) => parseYunpan1Threads(html, query, String(fid)));
  }));

  return groups.flatMap((group) => group.status === 'fulfilled' ? group.value : []);
}

/**
 * 解析 Yunpan1 帖子列表
 */
function parseYunpan1Threads(html, query = '', defaultFid = '') {
  const items = [];
  const pattern = /<a[^>]+href=["'](?<href>forum\.php\?mod=viewthread(?:&amp;|&)tid=(?<tid>\d+)[^"']*)["'][^>]*>(?<title>.*?)<\/a>/gius;
  const normalizedQuery = normalizeForSearch(query);

  for (const match of html.matchAll(pattern)) {
    const title = cleanText(match.groups.title);

    if (!title || (normalizedQuery && !normalizeForSearch(title).includes(normalizedQuery))) {
      continue;
    }

    const around = html.slice(Math.max(0, match.index - 800), match.index + match[0].length + 1200);

    items.push({
      title,
      source: sourceFromText(cleanText(around)),
      site: 'yunpan1',
      url: decodeHtml(match.groups.href),
      sourcePageUrl: new URL(decodeHtml(match.groups.href), `${process.env.YUNPAN1_BASE_URL || 'https://yunpan1.cc'}/`).toString(),
      extra: {
        tid: match.groups.tid,
        fid: defaultFid
      }
    });
  }

  return dedupeResults(items);
}

/**
 * 从 Yunpan1 结果提取直链
 */
async function extractYunpan1Links(result, options = {}) {
  const client = createYunpan1Client(options);
  const threadUrl = new URL(result.url || '', `${client.baseUrl}/`).toString();

  try {
    const html = await requestText(threadUrl, {
      timeoutMs: client.timeoutMs,
      headers: yunpan1Headers(client, `${client.baseUrl}/`)
    });

    return extractCloudLinks(html);
  } catch {
    return [];
  }
}

/**
 * 从 HTML 中提取网盘链接
 */
function extractCloudLinks(raw) {
  const text = decodeHtml(String(raw || ''));
  const links = [];
  const pattern = /https?:\/\/(?:pan\.quark\.cn\/s\/[A-Za-z0-9]+(?:\?[^\s<"']+)?|pan\.baidu\.com\/s\/[^\s<"']+|www\.aliyundrive\.com\/s\/[^\s<"']+|www\.123pan\.com\/s\/[^\s<"']+)/giu;

  for (const match of text.matchAll(pattern)) {
    const url = cleanCloudUrl(match[0]);
    links.push({
      source: sourceFromUrl(url),
      url,
      code: extractCodeFromUrl(url) || extractCodeNear(text, match.index + match[0].length)
    });
  }

  return dedupeLinks(links);
}

// ─── 内部工具函数 ───────────────────────────────────

function yunpan1Headers(client, referer, contentType = '') {
  const headers = {
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    Referer: referer,
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  };

  if (client.cookie) {
    headers.Cookie = client.cookie;
  }

  if (contentType) {
    headers['Content-Type'] = contentType;
  }

  return headers;
}

function isGuestBlocked(html) {
  const text = cleanText(html);
  return text.includes('游客') && text.includes('无法进行此操作')
    || text.includes('所在的用户组')
    || text.includes('需要先登录');
}

function cleanCloudUrl(url) {
  return String(url || '').replace(/[，。,.、；;）)\]]+$/u, '');
}

function extractCodeFromUrl(value) {
  try {
    const url = new URL(value);
    return url.searchParams.get('pwd')
      || url.searchParams.get('password')
      || url.searchParams.get('passcode')
      || '';
  } catch {
    return '';
  }
}

module.exports = {
  searchYunpan1,
  createYunpan1Client,
  searchYunpan1Discuz,
  scanYunpan1Forums,
  parseYunpan1Threads,
  extractYunpan1Links,
  extractCloudLinks
};
