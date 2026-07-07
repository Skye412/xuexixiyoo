<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { fetchCinemaDirectory, saveQuarkShare } from '../Api/cinemaApi.js';
import DirectoryNode from '../components/DirectoryNode.vue';

const route = useRoute();
const loading = ref(false);
const error = ref('');
const directory = ref(null);
const saving = ref(false);
const saveError = ref('');
const saveResult = ref(null);
let loadSerial = 0;

const shareUrl = computed(() => String(route.query.url || ''));
const title = computed(() => String(route.query.title || '资源目录'));
const source = computed(() => String(route.query.source || 'quark'));
const canSaveToQuark = computed(() => source.value === 'quark' && shareUrl.value.includes('pan.quark.cn'));

async function loadDirectory() {
  const serial = ++loadSerial;

  if (!shareUrl.value) {
    error.value = '缺少网盘分享链接。';
    directory.value = null;
    return;
  }

  loading.value = true;
  error.value = '';
  directory.value = null;
  saveError.value = '';
  saveResult.value = null;

  try {
    const payload = await fetchCinemaDirectory(shareUrl.value);

    if (serial === loadSerial) {
      directory.value = payload;
    }
  } catch (err) {
    if (serial === loadSerial) {
      error.value = err.message || '目录读取失败，请稍后再试。';
    }
  } finally {
    if (serial === loadSerial) {
      loading.value = false;
    }
  }
}

async function saveToQuark() {
  if (!canSaveToQuark.value || saving.value) {
    return;
  }

  saving.value = true;
  saveError.value = '';
  saveResult.value = null;

  try {
    saveResult.value = await saveQuarkShare(shareUrl.value);
  } catch (err) {
    saveError.value = err.message || '保存到夸克网盘失败。';
  } finally {
    saving.value = false;
  }
}

watch(shareUrl, loadDirectory, { immediate: true });
</script>

<template>
  <main class="page-shell">
    <header class="app-header">
      <div>
        <p class="eyebrow">Directory</p>
        <h1>{{ title }}</h1>
      </div>
      <RouterLink class="back-link" to="/SearchCinema">返回搜索</RouterLink>
    </header>

    <section class="search-panel directory-overview">
      <div>
        <p class="section-label">Share</p>
        <a :href="shareUrl" target="_blank" rel="noreferrer">{{ shareUrl }}</a>
      </div>
      <div class="directory-actions">
        <span class="source-pill">{{ source }}</span>
        <button v-if="canSaveToQuark" class="copy-button save-button" type="button" :disabled="saving" @click="saveToQuark">
          {{ saving ? '保存中...' : '保存到我的夸克' }}
        </button>
      </div>
    </section>

    <p v-if="saveError" class="status-strip status-error" role="alert">{{ saveError }}</p>
    <p v-else-if="saveResult" class="status-strip status-success">
      已提交保存到 {{ saveResult.targetFolder?.name || '夸克网盘' }}。
    </p>

    <p v-if="error" class="status-strip status-error" role="alert">{{ error }}</p>
    <div v-else-if="loading" class="status-strip status-loading">
      <div class="loading-dots">
        <span></span><span></span><span></span>
      </div>
      <span>正在读取网盘目录...</span>
    </div>

    <section v-if="directory" class="results-panel directory-panel" aria-live="polite">
      <div class="results-header">
        <div>
          <p class="section-label">Quark</p>
          <h2>网盘目录</h2>
        </div>
        <div class="result-summary">
          <span>{{ directory.items.length }} 项</span>
          <span>{{ directory.shareId }}</span>
        </div>
      </div>

      <ul v-if="directory.items.length" class="directory-tree" :key="`${directory.shareId}:${shareUrl}`">
        <DirectoryNode v-for="item in directory.items" :key="`${directory.shareId}:${item.id}`" :item="item" />
      </ul>
      <p v-else class="empty-directory">这个分享暂时没有可展示目录。</p>
    </section>
  </main>
</template>
