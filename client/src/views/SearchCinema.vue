<script setup>
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { searchCinema as fetchCinema } from '../Api/cinemaApi.js';

const router = useRouter();
const SEARCH_STATE_KEY = 'xuexixiyoo:cinema-search-state';
const query = ref('');
const searchMode = ref('fast');
const loading = ref(false);
const error = ref('');
const searched = ref(false);
const results = ref([]);
const copiedLink = ref('');

const MODE_OPTIONS = [
  {
    value: 'fast',
    label: '快速',
    detail: '单源直搜',
    description: '优先速度，只查直连源'
  },
  {
    value: 'curated',
    label: '多端精选',
    detail: '全部源',
    description: '覆盖更全，耗时更久'
  }
];

const canSearch = computed(() => query.value.trim().length > 0 && !loading.value);
const loadingMessage = computed(() => (
  searchMode.value === 'fast' ? '正在快速检索并提取链接...' : '正在多端检索并提取链接...'
));
const activeMode = computed(() => MODE_OPTIONS.find((mode) => mode.value === searchMode.value) || MODE_OPTIONS[0]);
const directLinkCount = computed(() => results.value.reduce((total, item) => total + (item.links?.length || 0), 0));

async function search() {
  const keyword = query.value.trim();

  if (!keyword) {
    error.value = '请输入搜索关键词。';
    return;
  }

  loading.value = true;
  error.value = '';
  searched.value = true;
  results.value = [];
  copiedLink.value = '';

  try {
    const payload = await fetchCinema(keyword, searchMode.value);
    results.value = payload.results || [];
    saveSearchState();
  } catch (err) {
    error.value = err.message || '搜索失败，请稍后再试。';
  } finally {
    loading.value = false;
  }
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    copiedLink.value = value;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    copiedLink.value = value;
  }
}

function openExternal(value) {
  window.open(value, '_blank', 'noopener,noreferrer');
}

function openDirectory(link, item) {
  saveSearchState();

  router.push({
    name: 'CinemaDetail',
    query: {
      url: link.url,
      title: item.title,
      source: link.source
    }
  });
}

function firstQuarkLink(item) {
  return item?.links?.find((link) => link.source === 'quark' && link.url) || null;
}

function openItemDirectory(item) {
  const link = firstQuarkLink(item);

  if (link) {
    openDirectory(link, item);
  }
}

function handleItemKeydown(event, item) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    openItemDirectory(item);
  }
}

function saveSearchState() {
  sessionStorage.setItem(SEARCH_STATE_KEY, JSON.stringify({
    query: query.value,
    searchMode: searchMode.value,
    searched: searched.value,
    results: results.value,
    scrollY: window.scrollY
  }));
}

async function restoreSearchState() {
  try {
    const raw = sessionStorage.getItem(SEARCH_STATE_KEY);

    if (!raw) {
      return;
    }

    const state = JSON.parse(raw);
    query.value = typeof state.query === 'string' ? state.query : '';
    searchMode.value = typeof state.searchMode === 'string' ? state.searchMode : 'fast';
    searched.value = Boolean(state.searched);
    results.value = Array.isArray(state.results) ? state.results : [];
    await nextTick();

    if (Number.isFinite(Number(state.scrollY)) && Number(state.scrollY) > 0) {
      window.scrollTo({ top: Number(state.scrollY), left: 0, behavior: 'auto' });
    }
  } catch {
    sessionStorage.removeItem(SEARCH_STATE_KEY);
  }
}

onMounted(restoreSearchState);

const SOURCE_LABELS = {
  quark: '夸克',
  baidu: '百度',
  aliyun: '阿里云',
  xunlei: '迅雷',
  magnet: '磁力',
  '123pan': '123云盘',
  unknown: '未知'
};

const SITE_LABELS = {
  wp365: 'WP365',
  yunpan1: '云盘1'
};

function sourceLabel(source) {
  return SOURCE_LABELS[source] || '未知';
}

function siteLabel(site) {
  return SITE_LABELS[site] || site || 'unknown';
}

function sourceTagClass(source) {
  return `source-tag source-tag-${source}`;
}
</script>

<template>
  <main class="page-shell">
    <header class="app-header">
      <div>
        <p class="eyebrow">xuexixiyoo</p>
        <h1>SearchCinema</h1>
      </div>
      <p class="summary">影视资源检索工作台</p>
    </header>

    <section class="search-panel" aria-label="影视资源搜索">
      <form class="search-form" @submit.prevent="search">
        <div class="form-heading">
          <label for="cinema-query">关键词</label>
          <span>{{ activeMode.description }}</span>
        </div>

        <div class="search-row">
          <input
            id="cinema-query"
            v-model="query"
            maxlength="80"
            autocomplete="off"
            placeholder="输入电影或剧集名称"
          />
          <button type="submit" :disabled="!canSearch">
            {{ loading ? '搜索中...' : '搜索' }}
          </button>
        </div>

        <div class="mode-selector" role="radiogroup" aria-label="搜索模式">
          <label v-for="mode in MODE_OPTIONS" :key="mode.value" :class="{ active: searchMode === mode.value }">
            <input v-model="searchMode" type="radio" :value="mode.value" />
            <span>{{ mode.label }}</span>
            <small>{{ mode.detail }}</small>
          </label>
        </div>
      </form>

      <p v-if="error" class="status-strip status-error" role="alert">{{ error }}</p>
      <div v-else-if="loading" class="status-strip status-loading">
        <div class="loading-dots">
          <span></span><span></span><span></span>
        </div>
        <span>{{ loadingMessage }}</span>
      </div>
      <p v-else-if="searched && results.length === 0" class="status-strip">没有找到可展示结果。</p>
      <p v-else-if="results.length" class="status-strip">
        找到 {{ results.length }} 条结果，{{ directLinkCount }} 个可复制链接。
      </p>
      <p v-else class="status-strip">等待搜索。</p>
    </section>

    <section v-if="results.length" class="results-panel" aria-live="polite">
      <div class="results-header">
        <div>
          <p class="section-label">Results</p>
          <h2>搜索结果</h2>
        </div>
        <div class="result-summary">
          <span>{{ activeMode.label }}</span>
          <span>{{ results.length }} 条</span>
          <span>{{ directLinkCount }} 链接</span>
        </div>
      </div>

      <div class="results-list">
        <article
          v-for="(item, index) in results"
          :key="`${item.site}-${index}-${item.title}`"
          class="result-row"
          :class="{ 'result-row-clickable': firstQuarkLink(item) }"
          :tabindex="firstQuarkLink(item) ? 0 : undefined"
          :role="firstQuarkLink(item) ? 'button' : undefined"
          @click="openItemDirectory(item)"
          @keydown="handleItemKeydown($event, item)"
        >
          <div class="result-index">{{ String(index + 1).padStart(2, '0') }}</div>

          <div class="result-content">
            <div class="result-main">
              <h3>{{ item.title }}</h3>
              <p>{{ siteLabel(item.site) }}</p>
            </div>

            <div class="result-meta">
              <span :class="sourceTagClass(item.source)">{{ sourceLabel(item.source) }}</span>
              <span class="score-tag">{{ item.score }} 分</span>
              <span class="link-count-tag">{{ item.links.length ? `${item.links.length} 个链接` : '暂无直链' }}</span>
            </div>
          </div>

          <div class="result-links" @keydown.stop>
            <div class="resource-actions">
              <div class="resource-actions-head">
                <span>资源操作</span>
                <strong>{{ item.links.length || 0 }}</strong>
              </div>

              <div v-if="firstQuarkLink(item)" class="primary-action">
                <span>目录详情</span>
                <button class="open-button" type="button" @click.stop="openItemDirectory(item)">
                  查看目录
                </button>
              </div>

              <div v-if="item.sourcePageUrl" class="compact-link-row">
                <span>源页面</span>
                <div class="link-actions">
                  <button class="copy-button" type="button" @click.stop="openExternal(item.sourcePageUrl)">
                    打开
                  </button>
                  <button class="copy-button" :class="{ copied: copiedLink === item.sourcePageUrl }" type="button" @click.stop="copyText(item.sourcePageUrl)">
                    {{ copiedLink === item.sourcePageUrl ? '已复制' : '复制' }}
                  </button>
                </div>
              </div>

              <div v-for="link in item.links" :key="link.url" class="compact-link-row">
                <span>{{ sourceLabel(link.source) }}</span>
                <div class="link-actions">
                  <button class="copy-button" type="button" @click.stop="openExternal(link.url)">
                    打开
                  </button>
                  <button class="copy-button" :class="{ copied: copiedLink === link.url }" type="button" @click.stop="copyText(link.url)">
                    {{ copiedLink === link.url ? '已复制' : '复制' }}
                  </button>
                </div>
              </div>
            </div>

            <p v-if="!item.links.length" class="availability">这个结果暂时没有提取到直接网盘链接。</p>
          </div>
        </article>
      </div>
    </section>
  </main>
</template>
