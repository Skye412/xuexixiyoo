/**
 * 影视搜索相关常量
 */

const MAX_QUERY_LENGTH = 80;
const SEARCH_TIMEOUT_MS = 30000;
const ALLOWED_SOURCES = new Set(['quark', 'baidu', 'aliyun', 'xunlei', 'magnet', '123pan', 'unknown']);
const SEARCH_MODE_SOURCES = {
  fast: ['wp365'],
  curated: ['wp365', 'yunpan1']
};

const QUALITY_SCORES = { '2160p': 100, '4k': 100, uhd: 100, '1080p': 50, '1080i': 45, '720p': 20, '480p': 5 };
const SOURCE_SCORES = { bluray: 90, remux: 85, bdrip: 80, 'web-dl': 70, webdl: 70, webrip: 65, hdtv: 40, cam: 5 };
const HDR_SCORES = { 'dolby.vision': 30, dv: 30, 'hdr10+': 25, hdr10: 20, hdr: 15 };
const AUDIO_SCORES = { atmos: 15, truehd: 12, 'dts-hd': 10, dts: 8, eac3: 7, ddp: 7, ac3: 3, aac: 2 };
const CODEC_SCORES = { h265: 10, hevc: 10, x265: 10, h264: 5, x264: 5 };
const SUBTITLE_KEYWORDS = ['字幕', 'subtitle', 'chs', 'cht', '中英', '中字', '双语'];

module.exports = {
  MAX_QUERY_LENGTH,
  SEARCH_TIMEOUT_MS,
  ALLOWED_SOURCES,
  SEARCH_MODE_SOURCES,
  QUALITY_SCORES,
  SOURCE_SCORES,
  HDR_SCORES,
  AUDIO_SCORES,
  CODEC_SCORES,
  SUBTITLE_KEYWORDS
};
