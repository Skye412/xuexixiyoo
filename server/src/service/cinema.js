/**
 * 影视搜索业务编排
 *
 * 聚合各搜索源，评分排序，提取直链
 */

const { MAX_QUERY_LENGTH, SEARCH_MODE_SOURCES } = require('../utils/constants');
const { searchWp365, extractWp365Links } = require('./wp365');
const { searchYunpan1, extractYunpan1Links } = require('./yunpan1');
const { scoreResource, serializeResults, dedupeResults } = require('./scorer');

/**
 * 标准化搜索模式
 */
function normalizeSearchMode(value) {
  const mode = String(value || 'fast').trim().toLowerCase();
  return Object.hasOwn(SEARCH_MODE_SOURCES, mode) ? mode : 'fast';
}

/**
 * 获取指定模式下的搜索源列表
 */
function getSearchSourcesForMode(value) {
  return [...SEARCH_MODE_SOURCES[normalizeSearchMode(value)]];
}

/**
 * 验证搜索关键词
 */
function validateQuery(value) {
  const query = String(value ?? '').trim();

  if (!query) {
    return { ok: false, error: '请输入搜索关键词。' };
  }

  if (query.length > MAX_QUERY_LENGTH) {
    return { ok: false, error: `关键词不能超过 ${MAX_QUERY_LENGTH} 个字符。` };
  }

  if (/[\u0000-\u001F\u007F]/u.test(query)) {
    return { ok: false, error: '关键词包含无效字符。' };
  }

  return { ok: true, query };
}

/**
 * 从所有配置的搜索源获取结果
 */
async function searchAllSources(query, options = {}) {
  const sourceTasks = getSearchSourcesForMode(options.mode).map((source) => {
    if (source === 'wp365') {
      return searchWp365(query, options.wp365);
    }

    if (source === 'yunpan1') {
      return searchYunpan1(query, options.yunpan1);
    }

    return Promise.resolve([]);
  });
  const groups = await Promise.allSettled(sourceTasks);

  return groups.flatMap((group) => group.status === 'fulfilled' ? group.value : []);
}

/**
 * 搜索影视资源（主入口）
 */
async function searchCinema(query, options = {}) {
  const results = await searchAllSources(query, options);
  const ranked = dedupeResults(results)
    .map((result) => ({
      ...result,
      score: Number.isFinite(Number(result.score)) ? Number(result.score) : scoreResource(result)
    }))
    .sort((a, b) => b.score - a.score);

  const topResults = ranked.slice(0, 20);
  const includeLinks = options.includeLinks ?? process.env.CINEMA_INCLUDE_LINKS !== 'false';

  if (!includeLinks) {
    return serializeResults(topResults);
  }

  const enriched = await Promise.all(topResults.map(async (result) => ({
    ...result,
    links: await extractResourceLinks(result)
  })));

  return serializeResults(enriched);
}

/**
 * 根据来源提取直链
 */
async function extractResourceLinks(result) {
  if (result.site === 'wp365') {
    return extractWp365Links(result);
  }

  if (result.site === 'yunpan1') {
    return extractYunpan1Links(result);
  }

  return [];
}

module.exports = {
  validateQuery,
  normalizeSearchMode,
  getSearchSourcesForMode,
  searchCinema,
  searchAllSources
};
