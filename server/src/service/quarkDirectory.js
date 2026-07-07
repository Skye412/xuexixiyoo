/**
 * Quark share directory reader
 */

const { SEARCH_TIMEOUT_MS } = require('../utils/constants');
const { requestJson: defaultRequestJson } = require('../utils/httpClient');

const QUARK_API_BASE = 'https://drive-pc.quark.cn/1/clouddrive/share/sharepage';
const MAX_DIRECTORY_DEPTH = 2;
const MAX_PAGE_SIZE = 100;

function parseQuarkShareUrl(value) {
  const raw = String(value || '').trim();
  let parsedUrl;

  try {
    parsedUrl = new URL(raw);
  } catch {
    parsedUrl = null;
  }

  const match = parsedUrl?.hostname === 'pan.quark.cn'
    ? /^\/s\/([A-Za-z0-9]+)/iu.exec(parsedUrl.pathname)
    : null;

  if (!match) {
    return {
      ok: false,
      error: '目前仅支持夸克网盘目录读取。'
    };
  }

  return {
    ok: true,
    shareId: match[1],
    passcode: parsedUrl.searchParams.get('pwd') || parsedUrl.searchParams.get('passcode') || ''
  };
}

function normalizeQuarkFile(file) {
  const isFolder = file?.dir === true || file?.file_type === 0 || file?.file_type === 'folder';
  const item = {
    id: String(file?.fid || file?.file_id || ''),
    name: String(file?.file_name || file?.name || '未命名'),
    type: isFolder ? 'folder' : 'file',
    size: Number.isFinite(Number(file?.size)) ? Number(file.size) : 0,
    updatedAt: String(file?.updated_at || file?.update_time || ''),
    thumbnailUrl: String(file?.thumbnail || file?.big_thumbnail || ''),
    previewUrl: String(file?.preview_url || file?.previewUrl || '')
  };

  if (isFolder) {
    item.children = [];
  }

  return item;
}

async function fetchQuarkDirectory(shareUrl, options = {}) {
  const parsed = parseQuarkShareUrl(shareUrl);

  if (!parsed.ok) {
    const error = new Error(parsed.error);
    error.code = 'UNSUPPORTED_SOURCE';
    throw error;
  }

  const requestJson = options.requestJson || defaultRequestJson;
  const timeoutMs = options.timeoutMs || SEARCH_TIMEOUT_MS;
  const maxDepth = Number.isFinite(Number(options.maxDepth)) ? Number(options.maxDepth) : MAX_DIRECTORY_DEPTH;
  const shareId = parsed.shareId;
  const share = await fetchShareToken(shareId, parsed.passcode, requestJson, timeoutMs);
  const items = await fetchDirectoryLevel({
    shareId,
    stoken: share.stoken,
    parentId: '0',
    depth: 0,
    maxDepth,
    requestJson,
    timeoutMs
  });

  return {
    source: 'quark',
    shareId,
    url: String(shareUrl || '').trim(),
    items: items.length ? items : [createShareRootNode(shareId, share.title)]
  };
}

async function fetchShareToken(shareId, passcode, requestJson, timeoutMs) {
  const data = await requestJson(`${QUARK_API_BASE}/token?pr=ucpro&fr=pc`, {
    method: 'POST',
    body: JSON.stringify({
      pwd_id: shareId,
      passcode
    }),
    timeoutMs,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0'
    }
  });
  const token = data?.data?.stoken || data?.data?.token || data?.stoken;

  if (!token) {
    throw new Error('无法读取夸克分享凭证。');
  }

  return {
    stoken: String(token),
    title: String(data?.data?.title || '')
  };
}

async function fetchDirectoryLevel({ shareId, stoken, parentId, depth, maxDepth, requestJson, timeoutMs }) {
  const params = new URLSearchParams({
    pr: 'ucpro',
    fr: 'pc',
    pwd_id: shareId,
    stoken,
    pdir_fid: parentId,
    _page: '1',
    _size: String(MAX_PAGE_SIZE),
    _sort: 'file_type:asc,updated_at:desc'
  });
  const data = await requestJson(`${QUARK_API_BASE}/detail?${params.toString()}`, {
    timeoutMs,
    headers: {
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0'
    }
  });
  const files = data?.data?.list || data?.data?.file_list || [];
  const items = files.map(normalizeQuarkFile).filter((item) => item.id && item.name);

  if (depth >= maxDepth) {
    return items;
  }

  for (const item of items) {
    if (item.type === 'folder') {
      item.children = await fetchDirectoryLevel({
        shareId,
        stoken,
        parentId: item.id,
        depth: depth + 1,
        maxDepth,
        requestJson,
        timeoutMs
      });
    }
  }

  return items;
}

function createShareRootNode(shareId, title) {
  return {
    id: shareId,
    name: title || '夸克分享',
    type: 'file',
    size: 0,
    updatedAt: '',
    thumbnailUrl: '',
    previewUrl: ''
  };
}

module.exports = {
  parseQuarkShareUrl,
  normalizeQuarkFile,
  fetchQuarkDirectory
};
