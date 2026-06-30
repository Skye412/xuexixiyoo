/**
 * 影视资源评分、序列化与去重
 */

const {
  ALLOWED_SOURCES,
  QUALITY_SCORES,
  SOURCE_SCORES,
  HDR_SCORES,
  AUDIO_SCORES,
  CODEC_SCORES,
  SUBTITLE_KEYWORDS
} = require('../utils/constants');

/**
 * 根据标题关键词为资源打分
 */
function scoreResource(result) {
  const title = String(result.title || '').toLowerCase();
  let score = 0;

  for (const table of [QUALITY_SCORES, SOURCE_SCORES, HDR_SCORES, AUDIO_SCORES, CODEC_SCORES]) {
    for (const [keyword, value] of Object.entries(table)) {
      if (title.includes(keyword)) {
        score += value;
        break;
      }
    }
  }

  if (SUBTITLE_KEYWORDS.some((keyword) => title.includes(keyword))) {
    score += 5;
  }

  if (result.source === 'quark') {
    score += 15;
  }

  return score;
}

/**
 * 标准化并截取搜索结果（去除内部字段）
 */
function serializeResults(rawResults) {
  if (!Array.isArray(rawResults)) {
    return [];
  }

  return rawResults.slice(0, 20).map((item) => {
    const source = typeof item.source === 'string' && ALLOWED_SOURCES.has(item.source)
      ? item.source
      : 'unknown';

    return {
      title: typeof item.title === 'string' ? item.title : '',
      source,
      site: typeof item.site === 'string' ? item.site : '',
      score: Number.isFinite(Number(item.score)) ? Number(item.score) : 0,
      sourcePageUrl: publicSourcePageUrl(item),
      links: Array.isArray(item.links)
        ? item.links.filter((link) => link?.url).map((link) => ({
            source: sourceFromUrl(link.url || link.source || ''),
            url: String(link.url || ''),
            code: typeof link.code === 'string' ? link.code : ''
          }))
        : [],
      availabilityReasons: Array.isArray(item.availabilityReasons)
        ? item.availabilityReasons.filter((reason) => typeof reason === 'string')
        : []
    };
  }).filter((item) => item.title);
}

/**
 * 标准化数据源名称
 */
function normalizeSource(source) {
  const value = String(source || '').toLowerCase();

  if (value.includes('quark') || value.includes('夸克')) return 'quark';
  if (value.includes('baidu') || value.includes('百度')) return 'baidu';
  if (value.includes('aliyun') || value.includes('阿里')) return 'aliyun';
  if (value.includes('xunlei') || value.includes('迅雷')) return 'xunlei';
  if (value.includes('magnet')) return 'magnet';

  return value || 'unknown';
}

function sourceFromText(text) {
  return normalizeSource(text);
}

/**
 * 从 URL 识别网盘来源
 */
function sourceFromUrl(url) {
  const value = String(url || '').toLowerCase();

  if (value.includes('pan.quark.cn')) return 'quark';
  if (value.includes('pan.baidu.com')) return 'baidu';
  if (value.includes('aliyundrive.com')) return 'aliyun';
  if (value.includes('123pan.com')) return '123pan';
  if (value.includes('xunlei')) return 'xunlei';

  return 'unknown';
}

/**
 * 去重结果列表
 */
function dedupeResults(items) {
  const seen = new Set();
  const out = [];

  for (const item of items) {
    const key = `${item.site}:${item.extra?.tid || item.url || item.title}`;

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    out.push(item);
  }

  return out;
}

/**
 * 去重链接列表
 */
function dedupeLinks(links) {
  const seen = new Set();
  const out = [];

  for (const link of links) {
    if (!link.url || seen.has(link.url)) {
      continue;
    }

    seen.add(link.url);
    out.push(link);
  }

  return out;
}

// ─── 内部工具函数 ───────────────────────────────────

function publicSourcePageUrl(item) {
  if (item?.sourcePageUrl) {
    return String(item.sourcePageUrl);
  }

  if (item?.site === 'yunpan1' && item?.url) {
    return new URL(item.url, `${process.env.YUNPAN1_BASE_URL || 'https://yunpan1.cc'}/`).toString();
  }

  if (item?.site === 'wp365') {
    return process.env.WP365_BASE_URL || 'https://pan.365wp.top';
  }

  return '';
}

function cleanText(raw) {
  return decodeHtml(String(raw || '')
    .replace(/<script\b[^>]*>.*?<\/script>/gius, ' ')
    .replace(/<style\b[^>]*>.*?<\/style>/gius, ' ')
    .replace(/<[^>]+>/gu, ' '))
    .replace(/\s+/gu, ' ')
    .trim();
}

function decodeHtml(raw) {
  return String(raw || '')
    .replace(/&amp;/gu, '&')
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>')
    .replace(/&quot;/gu, '"')
    .replace(/&#39;|&apos;/gu, "'")
    .replace(/&#(\d+);/gu, (_match, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([a-f0-9]+);/giu, (_match, code) => String.fromCodePoint(Number.parseInt(code, 16)));
}

function normalizeForSearch(value) {
  return String(value || '').toLowerCase().replace(/\s+/gu, '');
}

function findFirst(text, pattern) {
  const match = pattern.exec(text);
  return match ? match[1] : '';
}

function extractCodeNear(text, start) {
  const nearby = cleanText(text.slice(start, start + 140));
  const match = /(?:提取码|密码|访问码)[:：\s]*([A-Za-z0-9]{4,8})/u.exec(nearby);
  return match ? match[1] : '';
}

function parseNumberList(value, fallback) {
  if (Array.isArray(value)) {
    return value.map(Number).filter(Number.isFinite);
  }

  if (typeof value === 'string' && value.trim()) {
    const parsed = value.split(',').map((item) => Number(item.trim())).filter(Number.isFinite);
    return parsed.length ? parsed : fallback;
  }

  return fallback;
}

module.exports = {
  scoreResource,
  serializeResults,
  normalizeSource,
  sourceFromText,
  sourceFromUrl,
  dedupeResults,
  dedupeLinks,
  cleanText,
  decodeHtml,
  normalizeForSearch,
  findFirst,
  extractCodeNear,
  parseNumberList
};
