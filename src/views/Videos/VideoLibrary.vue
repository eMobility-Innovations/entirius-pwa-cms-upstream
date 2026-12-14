<template>
  <PageLayout class="fs-300 t-body">
    <template #header>
      <PageHeader :title="$t('videos.title')" :description="$t('videos.description')">
        <template #actions>
          <ActionBar :actions="headerActions" />
        </template>
      </PageHeader>
    </template>
    <template #toolbar>
      <div class="list-toolbar">
        <BasicInput
          v-model="search"
          :placeholder="$t('videos.search')"
          icon="search"
          class="list-search"
          data-testid="video-search"
          @input="debouncedFetch(resetAndFetch)"
        />
        <BasicSelect
          :floating-label="$t('videos.status')"
          :options="statusOptions"
          :model-value="statusFilter"
          class="video-library__filter"
          @update:model-value="onStatusFilter"
        />
      </div>
    </template>

    <Loader block v-if="loading" />

    <DataTable
      v-else
      :columns="columns"
      :rows="rows"
      row-key="key"
      :row-attrs="(row) => ({ 'data-testid': `video-row-${row.key}` })"
      :empty-text="$t('videos.empty')"
      empty-size="md"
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
      <template #cell-status="{ row }">
        <div class="flex-column gap-1">
          <StatusBadge :label="$t(`videos.status_${row.status}`)" :tone="VIDEO_STATUS_TONES[row.status] || 'neutral'" />
          <span v-if="row.status === 'failed' && row.error" class="fs-200 t-secondary">{{ row.error }}</span>
        </div>
      </template>
      <template #cell-duration="{ row }">{{ formatDuration(row.duration_seconds) }}</template>
      <template #cell-size="{ row }">{{ row.width ? `${row.width}×${row.height}` : "" }}</template>
      <template #cell-modified_at="{ value }">{{ formatDate(value) }}</template>
      <template #cell-actions="{ row }">
        <div class="flex gap-2">
          <BasicButton
            v-if="row.desktop_url"
            size="sm"
            :data-testid="`video-preview-${row.key}`"
            @click="previewVideo = row"
          >
            {{ $t("videos.preview") }}
          </BasicButton>
          <BasicButton size="sm" mutates :data-testid="`video-replace-${row.key}`" @click="openUpload(row.key)">
            {{ $t("videos.replace") }}
          </BasicButton>
        </div>
      </template>
    </DataTable>

    <template v-if="pages > 1" #footer>
      <Pagination :page="page" :pages="pages" @update:page="onPageChange" />
    </template>

    <VideoUploadDialog
      :open="uploadOpen"
      :video-key="replaceKey"
      @close="uploadOpen = false"
      @uploaded="onUploaded"
    />
    <VideoPreviewDialog :open="!!previewVideo" :video="previewVideo" @close="previewVideo = null" />
  </PageLayout>
</template>

<script setup>
// The video library (munin module `video`): upload, replace and preview videos, and follow their conversion. While a
// row on the page is converting, the page reloads quietly every few seconds until no row is.
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { t } from "@/i18n";
import { useNotifyStore } from "@/stores/notify";
import { useSearchDebounce } from "@/composables/useSearchDebounce";
import { notifyApiError } from "@/composables/useNotify";
import { formatDate } from "@/utils/format";
import { VIDEO_STATUSES, VIDEO_STATUS_TONES, formatDuration, isConverting } from "@/utils/video";
import { GET_Videos } from "@/api/video/api";
import VideoUploadDialog from "./VideoUploadDialog.vue";
import VideoPreviewDialog from "@/components/Videos/VideoPreviewDialog.vue";

const PAGE_SIZE = 20;
const POLL_MS = 5000;
const ALL = "__all";

const notify = useNotifyStore();
const { search, debouncedFetch } = useSearchDebounce(400);
const rows = ref([]);
const total = ref(0);
const page = ref(1);
const statusFilter = ref(ALL);
const loading = ref(false);
const uploadOpen = ref(false);
const replaceKey = ref("");
const previewVideo = ref(null);
let pollTimer = null;
let request = 0;
let unmounted = false;

const pages = computed(() => Math.ceil(total.value / PAGE_SIZE));
const statusOptions = computed(() => [
  { label: t("videos.status_all"), value: ALL },
  ...VIDEO_STATUSES.map((value) => ({ label: t(`videos.status_${value}`), value })),
]);
const columns = computed(() => [
  { key: "poster", label: "", width: "56px", mobile: "media" },
  { key: "title", label: t("videos.title_field"), width: "1fr", truncate: true, mobile: "title" },
  { key: "status", label: t("videos.status"), width: "max-content", mobile: "sub" },
  { key: "duration", label: t("videos.duration"), width: "90px", numeric: true, priority: 2 },
  { key: "size", label: t("videos.size"), width: "110px", priority: 2 },
  { key: "modified_at", label: t("videos.modified"), width: "160px", priority: 3 },
  { key: "actions", label: "", actions: true },
]);
const headerActions = computed(() => [
  { key: "upload", role: "primary", label: t("videos.upload"), onClick: () => openUpload("") },
]);

function schedulePoll() {
  clearTimeout(pollTimer);
  if (unmounted) return;
  if (rows.value.some((row) => isConverting(row.status))) pollTimer = setTimeout(() => fetchVideos(true), POLL_MS);
}

function listParams() {
  const params = { page: page.value, page_size: PAGE_SIZE };
  if (search.value) params.search = search.value;
  if (statusFilter.value !== ALL) params.status = statusFilter.value;
  return params;
}

// The quiet poll and a filter, search or page change can overlap: only the latest request writes the rows.
async function fetchVideos(quiet = false) {
  const current = ++request;
  if (!quiet) loading.value = true;
  try {
    const { data } = await GET_Videos(listParams());
    if (current !== request) return;
    rows.value = data.results || [];
    total.value = data.count || 0;
  } catch (err) {
    if (current === request && !quiet) notifyApiError(notify, err, t("notifications.error"));
  } finally {
    if (current === request) {
      loading.value = false;
      schedulePoll();
    }
  }
}

function resetAndFetch() {
  page.value = 1;
  fetchVideos();
}

function onStatusFilter(value) {
  statusFilter.value = value;
  resetAndFetch();
}

function onPageChange(value) {
  page.value = value;
  fetchVideos();
}

function openUpload(key) {
  replaceKey.value = key;
  uploadOpen.value = true;
}

// A new upload lands on top of the list (newest first); a replaced file keeps its row.
function onUploaded() {
  if (!replaceKey.value) page.value = 1;
  fetchVideos(true);
}

onMounted(() => fetchVideos());
onBeforeUnmount(() => {
  unmounted = true;
  clearTimeout(pollTimer);
});
</script>

<style lang="scss" scoped>
.video-library__filter {
  width: 180px;
  flex-shrink: 0;
}
</style>
