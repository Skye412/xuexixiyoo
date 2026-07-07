const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createYunpan1Client,
  parseYunpan1Threads,
  extractCloudLinks
} = require('../src/service/yunpan1');
const {
  scoreResource,
  serializeResults
} = require('../src/service/scorer');
const {
  getSearchSourcesForMode,
  normalizeSearchMode,
  validateQuery
} = require('../src/service/cinema');
const {
  parseQuarkShareUrl,
  normalizeQuarkFile,
  fetchQuarkDirectory
} = require('../src/service/quarkDirectory');
const {
  validateQuarkPreviewUrl
} = require('../src/service/quarkPreview');
const {
  saveQuarkShare,
  resolveQuarkSaveFolder
} = require('../src/service/quarkSave');

test('validateQuery rejects empty and long values', () => {
  assert.equal(validateQuery('').ok, false);
  assert.equal(validateQuery('   ').ok, false);
  assert.equal(validateQuery('a'.repeat(81)).ok, false);
});

test('validateQuery accepts trimmed unicode queries', () => {
  assert.deepEqual(validateQuery('  流浪地球  '), { ok: true, query: '流浪地球' });
});

test('search modes select fast or all configured sources', () => {
  assert.equal(normalizeSearchMode(), 'fast');
  assert.equal(normalizeSearchMode('unknown'), 'fast');
  assert.deepEqual(getSearchSourcesForMode('fast'), ['wp365']);
  assert.deepEqual(getSearchSourcesForMode('curated'), ['wp365', 'yunpan1']);
});

test('parseYunpan1Threads extracts thread rows', () => {
  const html = `
    <tbody>
      <a href="forum.php?mod=viewthread&amp;tid=292502&amp;extra=page%3D1">
        爱情公寓 全集 1080p 中文字幕
      </a>
      <span>夸克网盘</span>
    </tbody>
  `;

  assert.deepEqual(parseYunpan1Threads(html, '爱情公寓', '2'), [
    {
      title: '爱情公寓 全集 1080p 中文字幕',
      source: 'quark',
      site: 'yunpan1',
      url: 'forum.php?mod=viewthread&tid=292502&extra=page%3D1',
      sourcePageUrl: 'https://yunpan1.cc/forum.php?mod=viewthread&tid=292502&extra=page%3D1',
      extra: {
        tid: '292502',
        fid: '2'
      }
    }
  ]);
});

test('extractCloudLinks keeps quark password query and extracts pwd codes', () => {
  const html = `
    下载地址：
    夸克：https://pan.quark.cn/s/14aa0e4c19c4?pwd=RZHT
    百度：https://pan.baidu.com/s/1kUj8HMh1XVm82IBf73Mdmg?pwd=0409
  `;

  assert.deepEqual(extractCloudLinks(html), [
    {
      source: 'quark',
      url: 'https://pan.quark.cn/s/14aa0e4c19c4?pwd=RZHT',
      code: 'RZHT'
    },
    {
      source: 'baidu',
      url: 'https://pan.baidu.com/s/1kUj8HMh1XVm82IBf73Mdmg?pwd=0409',
      code: '0409'
    }
  ]);
});

test('serializeResults removes URLs and normalizes fields', () => {
  const results = serializeResults([
    {
      title: 'Movie 4K',
      source: 'quark',
      site: 'wp365',
      score: 120,
      url: 'encrypted',
      extra: { tid: '1' },
      availabilityReasons: ['available']
    }
  ]);

  assert.deepEqual(results, [
    {
      title: 'Movie 4K',
      source: 'quark',
      site: 'wp365',
      score: 120,
      sourcePageUrl: 'https://pan.365wp.top',
      links: [],
      availabilityReasons: ['available']
    }
  ]);
  assert.equal(Object.hasOwn(results[0], 'url'), false);
  assert.equal(Object.hasOwn(results[0], 'extra'), false);
  assert.equal(Object.hasOwn(results[0], 'originalUrl'), false);
});

test('scoreResource follows cinema-manager scoring rules', () => {
  assert.equal(scoreResource({ title: 'Movie 2160p Remux HDR TrueHD 中字', source: 'quark' }), 232);
});

test('createYunpan1Client reads deploy env style options', () => {
  const client = createYunpan1Client({
    baseUrl: 'https://example.test/',
    cookie: 'secret=value',
    timeoutMs: 1000,
    fallbackFids: '2,3,9',
    scanPages: 5
  });

  assert.equal(client.baseUrl, 'https://example.test');
  assert.equal(client.cookie, 'secret=value');
  assert.equal(client.timeoutMs, 1000);
  assert.deepEqual(client.fallbackFids, [2, 3, 9]);
  assert.equal(client.scanPages, 5);
});

test('parseQuarkShareUrl extracts share ids from public links', () => {
  assert.deepEqual(parseQuarkShareUrl('https://pan.quark.cn/s/9e261213c231'), {
    ok: true,
    shareId: '9e261213c231',
    passcode: ''
  });
  assert.deepEqual(parseQuarkShareUrl('https://pan.quark.cn/s/14aa0e4c19c4?pwd=RZHT'), {
    ok: true,
    shareId: '14aa0e4c19c4',
    passcode: 'RZHT'
  });
  assert.deepEqual(parseQuarkShareUrl('https://example.com/s/9e261213c231'), {
    ok: false,
    error: '目前仅支持夸克网盘目录读取。'
  });
});

test('normalizeQuarkFile returns safe directory nodes', () => {
  assert.deepEqual(normalizeQuarkFile({
    fid: 'folder-1',
    file_name: 'Season 1',
    dir: true,
    size: 0,
    updated_at: 1710000000
  }), {
    id: 'folder-1',
    name: 'Season 1',
    type: 'folder',
    size: 0,
    updatedAt: '1710000000',
    thumbnailUrl: '',
    previewUrl: '',
    children: []
  });

  assert.deepEqual(normalizeQuarkFile({
    fid: 'file-1',
    file_name: 'episode.mkv',
    file_type: 'video',
    size: 1024,
    updated_at: '2026-06-30'
  }), {
    id: 'file-1',
    name: 'episode.mkv',
    type: 'file',
    size: 1024,
    updatedAt: '2026-06-30',
    thumbnailUrl: '',
    previewUrl: ''
  });
});

test('normalizeQuarkFile keeps thumbnail preview fields', () => {
  assert.deepEqual(normalizeQuarkFile({
    fid: 'file-1',
    file_name: 'episode.mkv',
    dir: false,
    size: 1024,
    thumbnail: 'https://thumb.example/small.png',
    big_thumbnail: 'https://thumb.example/big.png',
    preview_url: 'https://preview.example/file'
  }), {
    id: 'file-1',
    name: 'episode.mkv',
    type: 'file',
    size: 1024,
    updatedAt: '',
    thumbnailUrl: 'https://thumb.example/small.png',
    previewUrl: 'https://preview.example/file'
  });
});

test('fetchQuarkDirectory fetches token and returns a normalized tree', async () => {
  const calls = [];
  const fakeRequestJson = async (url, options) => {
    calls.push({ url, options });

    if (url.includes('/share/sharepage/token')) {
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), {
        pwd_id: '9e261213c231',
        passcode: 'RZHT'
      });
      return { data: { stoken: 'secret-token' } };
    }

    if (url.includes('pdir_fid=0')) {
      return {
        data: {
          list: [
            { fid: 'folder-1', file_name: 'Season 1', dir: true, size: 0, updated_at: '2026-06-01' },
            { fid: 'file-1', file_name: 'poster.jpg', dir: false, size: 512, updated_at: '2026-06-02' }
          ]
        }
      };
    }

    if (url.includes('pdir_fid=folder-1')) {
      return {
        data: {
          list: [
            { fid: 'file-2', file_name: 'episode.mkv', dir: false, size: 2048, updated_at: '2026-06-03' }
          ]
        }
      };
    }

    throw new Error(`unexpected URL ${url}`);
  };

  const directory = await fetchQuarkDirectory('https://pan.quark.cn/s/9e261213c231?pwd=RZHT', {
    requestJson: fakeRequestJson,
    maxDepth: 1
  });

  assert.equal(directory.source, 'quark');
  assert.equal(directory.shareId, '9e261213c231');
  assert.equal(directory.items.length, 2);
  assert.equal(directory.items[0].children.length, 1);
  assert.equal(directory.items[0].children[0].name, 'episode.mkv');
  assert.equal(calls.length, 3);
});

test('fetchQuarkDirectory falls back to the share title when the detail list is empty', async () => {
  const fakeRequestJson = async (url) => {
    if (url.includes('/share/sharepage/token')) {
      return { data: { stoken: 'secret-token', title: '4K HDR10 60帧 高码率' } };
    }

    return { data: { list: [] } };
  };

  const directory = await fetchQuarkDirectory('https://pan.quark.cn/s/9e261213c231', {
    requestJson: fakeRequestJson
  });

  assert.deepEqual(directory.items, [
    {
      id: '9e261213c231',
      name: '4K HDR10 60帧 高码率',
      type: 'file',
      size: 0,
      updatedAt: '',
      thumbnailUrl: '',
      previewUrl: ''
    }
  ]);
});

test('validateQuarkPreviewUrl only allows quark image hosts', () => {
  assert.deepEqual(validateQuarkPreviewUrl('https://thumb-c-zb.drive.quark.cn/path/thumbnail_png?token=abc'), {
    ok: true,
    url: 'https://thumb-c-zb.drive.quark.cn/path/thumbnail_png?token=abc'
  });

  assert.deepEqual(validateQuarkPreviewUrl('https://example.com/path/thumbnail.png'), {
    ok: false,
    error: '不支持的预览图片地址。'
  });

  assert.deepEqual(validateQuarkPreviewUrl('http://thumb-c-zb.drive.quark.cn/path/thumbnail_png'), {
    ok: false,
    error: '不支持的预览图片地址。'
  });
});

test('resolveQuarkSaveFolder creates the configured folder when missing', async () => {
  const calls = [];
  const fakeRequestJson = async (url, options = {}) => {
    calls.push({ url, options });

    if (url.includes('/file/sort')) {
      return {
        data: {
          list: [
            { fid: 'other-folder', file_name: '其他', dir: true, file_type: 0 }
          ]
        }
      };
    }

    if (url.endsWith('/1/clouddrive/file?pr=ucpro&fr=pc')) {
      assert.deepEqual(JSON.parse(options.body), {
        pdir_fid: '0',
        file_name: '影视',
        dir_path: '',
        dir_init_lock: false
      });
      return { data: { fid: 'target-folder' } };
    }

    throw new Error(`unexpected URL ${url}`);
  };

  const folder = await resolveQuarkSaveFolder({
    cookie: 'cookie=value',
    folderName: '影视',
    requestJson: fakeRequestJson
  });

  assert.equal(folder.fid, 'target-folder');
  assert.equal(folder.name, '影视');
  assert.equal(folder.created, true);
  assert.equal(calls.length, 2);
});

test('saveQuarkShare saves root share files into the target folder', async () => {
  const calls = [];
  const fakeRequestJson = async (url, options = {}) => {
    calls.push({ url, options });

    if (url.includes('/file/sort')) {
      return {
        data: {
          list: [
            { fid: 'target-folder', file_name: '影视', dir: true, file_type: 0 }
          ]
        }
      };
    }

    if (url.includes('/share/sharepage/token')) {
      assert.deepEqual(JSON.parse(options.body), {
        pwd_id: '14aa0e4c19c4',
        passcode: 'RZHT'
      });
      return { data: { stoken: 'share-token' } };
    }

    if (url.includes('/share/sharepage/detail')) {
      return {
        data: {
          list: [
            { fid: 'share-file-1', file_name: '剑来', share_fid_token: 'file-token-1' },
            { fid: 'share-file-2', file_name: 'poster.jpg', share_fid_token: 'file-token-2' }
          ]
        }
      };
    }

    if (url.includes('/share/sharepage/save')) {
      assert.equal(url, 'https://drive-pc.quark.cn/1/clouddrive/share/sharepage/save?pr=ucpro&fr=pc');
      assert.deepEqual(JSON.parse(options.body), {
        fid_list: ['share-file-1', 'share-file-2'],
        fid_token_list: ['file-token-1', 'file-token-2'],
        to_pdir_fid: 'target-folder',
        pwd_id: '14aa0e4c19c4',
        stoken: 'share-token',
        pdir_fid: '0',
        pdir_save_all: true,
        exclude_fids: [],
        scene: 'link'
      });
      return {
        status: 200,
        code: 0,
        data: {
          task_id: 'task-1',
          save_as: {
            save_as_top_fids: ['saved-folder']
          }
        }
      };
    }

    throw new Error(`unexpected URL ${url}`);
  };

  const result = await saveQuarkShare('https://pan.quark.cn/s/14aa0e4c19c4?pwd=RZHT', {
    cookie: 'cookie=value',
    folderName: '影视',
    requestJson: fakeRequestJson
  });

  assert.equal(result.ok, true);
  assert.equal(result.shareId, '14aa0e4c19c4');
  assert.deepEqual(result.savedFids, ['saved-folder']);
  assert.equal(result.targetFolder.fid, 'target-folder');
  assert.equal(calls.some((call) => String(call.options.headers?.Cookie || '').includes('cookie=value')), true);
});
