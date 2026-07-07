/**
 * Quark share saver
 */

const { SEARCH_TIMEOUT_MS } = require('../utils/constants');
const { requestJson: defaultRequestJson } = require('../utils/httpClient');
const { parseQuarkShareUrl } = require('./quarkDirectory');

const QUARK_API_BASE = 'https://drive-pc.quark.cn/1/clouddrive';
const QUARK_SHARE_API_BASE = 'https://drive.quark.cn/1/clouddrive/share/sharepage';
const QUARK_SHARE_SAVE_API = 'https://drive-pc.quark.cn/1/clouddrive/share/sharepage/save';
const DEFAULT_SAVE_FOLDER = '影视';
const MAX_PAGE_SIZE = 200;

async function saveQuarkShare(shareUrl, options = {}) {
  const parsed = parseQuarkShareUrl(shareUrl);

  if (!parsed.ok) {
    const error = new Error(parsed.error);
    error.code = 'UNSUPPORTED_SOURCE';
    throw error;
  }

  const cookie = resolveCookie(options.cookie);
  if (!cookie) {
    const error = new Error('缺少 QUARK_COOKIE，无法保存到夸克网盘。');
    error.code = 'MISSING_QUARK_COOKIE';
    throw error;
  }

  const requestJson = options.requestJson || defaultRequestJson;
  const timeoutMs = options.timeoutMs || SEARCH_TIMEOUT_MS;
  const targetFolder = await resolveQuarkSaveFolder({
    cookie,
    folderName: options.folderName || process.env.QUARK_SAVE_FOLDER || DEFAULT_SAVE_FOLDER,
    requestJson,
    timeoutMs
  });
  const share = await fetchShareToken({
    shareId: parsed.shareId,
    passcode: parsed.passcode,
    cookie,
    requestJson,
    timeoutMs
  });
  const files = await fetchShareRootFiles({
    shareId: parsed.shareId,
    stoken: share.stoken,
    cookie,
    requestJson,
    timeoutMs
  });

  if (!files.length) {
    const error = new Error('这个夸克分享是空的，无法保存。');
    error.code = 'EMPTY_SHARE';
    throw error;
  }

  const saveResult = await saveShareFiles({
    shareId: parsed.shareId,
    stoken: share.stoken,
    targetFolderId: targetFolder.fid,
    files,
    cookie,
    requestJson,
    timeoutMs
  });
  const saveAs = saveResult?.data?.task_result?.data?.save_as
    || saveResult?.task_result?.data?.save_as
    || saveResult?.data?.save_as
    || {};

  return {
    ok: true,
    source: 'quark',
    shareId: parsed.shareId,
    targetFolder,
    savedFids: Array.isArray(saveAs.save_as_top_fids) ? saveAs.save_as_top_fids : [],
    taskId: String(saveResult?.data?.task_id || saveResult?.task_id || ''),
    message: '已提交保存任务。'
  };
}

async function resolveQuarkSaveFolder(options = {}) {
  const cookie = resolveCookie(options.cookie);
  if (!cookie) {
    const error = new Error('缺少 QUARK_COOKIE，无法读取夸克网盘目录。');
    error.code = 'MISSING_QUARK_COOKIE';
    throw error;
  }

  const folderName = String(options.folderName || DEFAULT_SAVE_FOLDER).trim() || DEFAULT_SAVE_FOLDER;
  const requestJson = options.requestJson || defaultRequestJson;
  const timeoutMs = options.timeoutMs || SEARCH_TIMEOUT_MS;
  const rootItems = await listPersonalFiles({
    parentId: '0',
    cookie,
    requestJson,
    timeoutMs
  });
  const existing = rootItems.find((item) => item.file_name === folderName && isFolder(item));

  if (existing?.fid) {
    return {
      fid: String(existing.fid),
      name: folderName,
      created: false
    };
  }

  const created = await createPersonalFolder({
    parentId: '0',
    folderName,
    cookie,
    requestJson,
    timeoutMs
  });

  return {
    fid: created.fid,
    name: folderName,
    created: true
  };
}

async function listPersonalFiles({ parentId, cookie, requestJson, timeoutMs }) {
  const params = new URLSearchParams({
    pr: 'ucpro',
    fr: 'pc',
    pdir_fid: parentId,
    _page: '1',
    _size: String(MAX_PAGE_SIZE),
    _sort: 'file_type:asc,updated_at:desc'
  });
  const data = await requestJson(`${QUARK_API_BASE}/file/sort?${params.toString()}`, {
    timeoutMs,
    headers: quarkHeaders(cookie)
  });

  ensureQuarkSuccess(data, '读取夸克网盘目录失败。');
  return data?.data?.list || [];
}

async function createPersonalFolder({ parentId, folderName, cookie, requestJson, timeoutMs }) {
  const params = new URLSearchParams({
    pr: 'ucpro',
    fr: 'pc'
  });
  const data = await requestJson(`${QUARK_API_BASE}/file?${params.toString()}`, {
    method: 'POST',
    body: JSON.stringify({
      pdir_fid: parentId,
      file_name: folderName,
      dir_path: '',
      dir_init_lock: false
    }),
    timeoutMs,
    headers: quarkHeaders(cookie)
  });

  ensureQuarkSuccess(data, '创建夸克保存目录失败。');
  const fid = data?.data?.fid || data?.data?.file?.fid || data?.data?.file_id;
  if (!fid) {
    throw new Error('创建夸克保存目录失败。');
  }

  return {
    fid: String(fid)
  };
}

async function fetchShareToken({ shareId, passcode, cookie, requestJson, timeoutMs }) {
  const data = await requestJson(`${QUARK_SHARE_API_BASE}/token`, {
    method: 'POST',
    body: JSON.stringify({
      pwd_id: shareId,
      passcode
    }),
    timeoutMs,
    headers: quarkHeaders(cookie)
  });

  ensureQuarkSuccess(data, '读取夸克分享凭证失败。');
  const stoken = data?.data?.stoken || data?.data?.token || data?.stoken;
  if (!stoken) {
    throw new Error('读取夸克分享凭证失败。');
  }

  return {
    stoken: String(stoken)
  };
}

async function fetchShareRootFiles({ shareId, stoken, cookie, requestJson, timeoutMs }) {
  const params = new URLSearchParams({
    pwd_id: shareId,
    stoken,
    pdir_fid: '0',
    _page: '1',
    _size: '50',
    pr: 'ucpro',
    fr: 'pc'
  });
  const data = await requestJson(`${QUARK_SHARE_API_BASE}/detail?${params.toString()}`, {
    timeoutMs,
    headers: quarkHeaders(cookie)
  });

  ensureQuarkSuccess(data, '读取夸克分享文件失败。');
  return data?.data?.list || data?.data?.file_list || [];
}

async function saveShareFiles({ shareId, stoken, targetFolderId, files, cookie, requestJson, timeoutMs }) {
  const params = new URLSearchParams({
    pr: 'ucpro',
    fr: 'pc'
  });
  const data = await requestJson(`${QUARK_SHARE_SAVE_API}?${params.toString()}`, {
    method: 'POST',
    body: JSON.stringify({
      fid_list: files.map((file) => String(file.fid || '')).filter(Boolean),
      fid_token_list: files.map((file) => String(file.share_fid_token || '')),
      to_pdir_fid: targetFolderId,
      pwd_id: shareId,
      stoken,
      pdir_fid: '0',
      pdir_save_all: true,
      exclude_fids: [],
      scene: 'link'
    }),
    timeoutMs,
    headers: quarkHeaders(cookie)
  });

  ensureQuarkSuccess(data, '保存到夸克网盘失败。');
  return data;
}

function ensureQuarkSuccess(data, message) {
  const code = Number(data?.code ?? 0);
  const status = Number(data?.status ?? 200);

  if (code !== 0 || (status && status !== 200)) {
    const error = new Error(String(data?.message || data?.msg || message));
    error.code = 'QUARK_API_ERROR';
    throw error;
  }
}

function isFolder(item) {
  return item?.dir === true || item?.file_type === 0 || item?.file_type === 'folder';
}

function resolveCookie(value) {
  return String(value ?? process.env.QUARK_COOKIE ?? '').trim();
}

function quarkHeaders(cookie) {
  return {
    Accept: 'application/json, text/plain, */*',
    'Content-Type': 'application/json',
    Cookie: cookie,
    Origin: 'https://pan.quark.cn',
    Referer: 'https://pan.quark.cn/',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  };
}

module.exports = {
  saveQuarkShare,
  resolveQuarkSaveFolder
};
