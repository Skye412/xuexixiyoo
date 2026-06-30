const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createYunpan1Client,
  parseYunpan1Threads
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
