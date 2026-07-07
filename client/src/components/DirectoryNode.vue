<script setup>
import { computed, ref } from 'vue';
import { formatFileSize } from '../utils/format.js';

const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  depth: {
    type: Number,
    default: 0
  }
});

const expanded = ref(props.depth === 0);
const imageFailed = ref(false);
const isFolder = computed(() => props.item.type === 'folder');
const hasChildren = computed(() => isFolder.value && props.item.children?.length > 0);
const thumbnailSrc = computed(() => {
  if (!props.item.thumbnailUrl || imageFailed.value) {
    return '';
  }

  return `/api/cinema/preview-image?url=${encodeURIComponent(props.item.thumbnailUrl)}`;
});
</script>

<template>
  <li class="directory-node">
    <component
      :is="isFolder ? 'button' : 'div'"
      class="directory-item"
      :class="{ 'directory-toggle': isFolder }"
      :type="isFolder ? 'button' : undefined"
      :aria-expanded="isFolder ? String(expanded) : undefined"
      @click="isFolder && (expanded = !expanded)"
    >
      <span class="directory-caret" :class="{ open: expanded, hidden: !hasChildren }">›</span>
      <div class="directory-preview">
        <img
          v-if="thumbnailSrc"
          :src="thumbnailSrc"
          alt=""
          loading="lazy"
          @error="imageFailed = true"
        />
        <span v-else>{{ item.type === 'folder' ? 'DIR' : 'FILE' }}</span>
      </div>
      <span class="directory-icon">{{ item.type === 'folder' ? 'DIR' : 'FILE' }}</span>
      <span class="directory-name">{{ item.name }}</span>
      <span v-if="item.type === 'file'" class="directory-size">{{ formatFileSize(item.size) }}</span>
      <span v-else class="directory-size">{{ item.children?.length || 0 }} 项</span>
    </component>

    <ul v-if="hasChildren && expanded" class="directory-tree directory-children">
      <DirectoryNode v-for="child in item.children" :key="child.id" :item="child" :depth="depth + 1" />
    </ul>
  </li>
</template>
