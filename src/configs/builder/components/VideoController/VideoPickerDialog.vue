<template>
  <BasicModal :open="open" :title="$t('videos.picker_title')" size="lg" data-testid="video-picker" @close="$emit('close')">
    <div class="flex-column gap-4">
      <BasicInput
        v-model="search"
        :placeholder="$t('videos.search')"
        icon="search"
        data-testid="video-picker-search"
        @input="debouncedFetch(resetAndFetch)"
      />
      <Loader v-if="loading" />
      <DataTable
        v-else
        :columns="columns"
        :rows="rows"
        row-key="key"
        :row-attrs="(row) => ({ 'data-testid': `video-picker-row-${row.key}` })"
        :empty-text="$t('videos.picker_empty')"
      >
        <template #cell-poster="{ row }">
          <ProductThumb :src="row.poster_url || ''" :alt="row.title || row.key" />
        </template>
        <template #cell-title="{ row }">
          <div class="flex-column" :title="row.title || row.key">
            <span class="fw-500">{{ row.title || row.key }}</span>
            <span class="t-muted fs-200">{{ row.key }}</span>
          </div>
        </template>
        <template #cell-duration="{ row }">{{ formatDuration(row.duration_seconds) }}</template>
        <template #cell-actions="{ row }">
          <BasicButton size="sm" :data-testid="`video-picker-choose-${row.key}`" @click="choose(row)">
            {{ $t("videos.choose") }}
          </BasicButton>
        </template>
      </DataTable>
      <Pagination v-if="pages > 1" :page="page" :pages="pages" @update:page="onPageChange" />
    </div>
  </BasicModal>
</template>

<script setup>
// Picks a ready video of the library for a `video` prop; a video still converting cannot be picked yet.
import { computed, ref, watch } from "vue";
import { t } from "@/i18n";
import { useNotifyStore } from "@/stores/notify";
import { useSearchDebounce } from "@/composables/useSearchDebounce";
import { notifyApiError } from "@/composables/useNotify";
import { formatDuration } from "@/utils/video";
import { GET_Videos } from "@/api/video/api";

const PAGE_SIZE = 10;

const props = defineProps({ open: { type: Boolean, default: false } });
const emit = defineEmits(["close", "select"]);

const notify = useNotifyStore();
const { search, debouncedFetch } = useSearchDebounce(400);
const rows = ref([]);
const total = ref(0);
const page = ref(1);
const loading = ref(false);

const pages = computed(() => Math.ceil(total.value / PAGE_SIZE));
const columns = computed(() => [
  { key: "poster", label: "", width: "56px", mobile: "media" },
  { key: "title", label: t("videos.title_field"), width: "1fr", truncate: true, mobile: "title" },
  { key: "duration", label: t("videos.duration"), width: "90px", numeric: true, priority: 2 },
  { key: "actions", label: "", actions: true },
]);

async function fetchVideos() {
  loading.value = true;
  try {
    const params = { status: "ready", page: page.value, page_size: PAGE_SIZE };
    if (search.value) params.search = search.value;
    const { data } = await GET_Videos(params);
    rows.value = data.results || [];
    total.value = data.count || 0;
  } catch (err) {
    notifyApiError(notify, err, t("notifications.error"));
  } finally {
    loading.value = false;
  }
}

function resetAndFetch() {
  page.value = 1;
  fetchVideos();
}

function onPageChange(value) {
  page.value = value;
  fetchVideos();
}

function choose(video) {
  emit("select", video);
  emit("close");
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return;
    search.value = "";
    resetAndFetch();
  },
  { immediate: true }
);
</script>
