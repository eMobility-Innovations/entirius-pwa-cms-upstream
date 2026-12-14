<template>
  <div class="video-controller flex-column gap-4 t-body" data-testid="video-controller">
    <FormField :label="label || $t('videos.source')">
      <SegmentedControl :model-value="source" :options="sourceOptions" @update:model-value="onSourceChange" />
    </FormField>

    <template v-if="source === SOURCES.LIBRARY">
      <p v-if="!libraryEnabled" class="fs-200 t-secondary">{{ $t("videos.module_off") }}</p>
      <div v-if="current" class="flex ai-ct gap-3" data-testid="video-controller-picked">
        <ProductThumb :src="video?.poster_url || ''" :alt="video?.title || current.id" />
        <div class="flex-column fg-1 video-controller__name">
          <span class="fw-500" :title="video?.title || current.id">{{ video?.title || current.id }}</span>
          <span class="t-muted fs-200">{{ current.id }}</span>
        </div>
        <StatusBadge
          v-if="video && video.status !== 'ready'"
          :label="$t(`videos.status_${video.status}`)"
          :tone="VIDEO_STATUS_TONES[video.status] || 'neutral'"
        />
        <BasicButton v-if="video?.desktop_url" size="sm" @click="previewOpen = true">
          {{ $t("videos.preview") }}
        </BasicButton>
        <IconButton
          v-if="libraryEnabled"
          icon="delete"
          variant="danger"
          size="sm"
          :label="$t('videos.clear')"
          data-testid="video-controller-clear"
          @click="emitValue(null)"
        />
      </div>
      <p v-else class="fs-200 t-secondary">{{ $t("videos.none") }}</p>
      <p v-if="missing" class="fs-200 t-secondary" role="status">{{ $t("videos.missing", { key: current.id }) }}</p>
      <p v-else-if="video && video.status !== 'ready'" class="fs-200 t-secondary">{{ $t("videos.not_ready") }}</p>
      <div v-if="libraryEnabled">
        <BasicButton data-testid="video-controller-choose" @click="pickerOpen = true">
          {{ current ? $t("videos.change") : $t("videos.choose") }}
        </BasicButton>
      </div>
      <VideoPickerDialog v-if="libraryEnabled" :open="pickerOpen" @close="pickerOpen = false" @select="onPicked" />
      <VideoPreviewDialog :open="previewOpen" :video="video" @close="previewOpen = false" />
    </template>

    <template v-else>
      <FormField
        :label="$t('videos.external_id')"
        :hint="$t('videos.external_hint')"
        :error="externalError"
      >
        <BasicInput
          :model-value="externalText"
          data-testid="video-controller-external"
          @update:model-value="externalText = $event"
          @onFocusout="commitExternal"
          @onKeyDown="commitExternal"
        />
      </FormField>
      <a
        v-if="externalLink"
        :href="safeHref(externalLink)"
        target="_blank"
        rel="noopener noreferrer"
        class="fs-200 t-accent"
      >
        {{ $t("videos.open_external", { provider: providerName }) }}
      </a>
    </template>
  </div>
</template>

<script setup>
// The builder's `video` prop (handler `VideoController` in __props_handlers.json). Its value is `{ source, id }`
// (src/utils/video.js): a key of the video library, a Vimeo id or a YouTube id. The library source shows only when
// the `video` module is on, so a deployment without it gets the two providers; a stored library value stays visible.
import { computed, ref, watch } from "vue";
import { t } from "@/i18n";
import { useMuninStore } from "@/stores/munin";
import { isNotFound } from "@/api/createClient";
import { GET_Video } from "@/api/video/api";
import { safeHref } from "@/utils/safeHref";
import {
  VIDEO_MODULE,
  VIDEO_SOURCES as SOURCES,
  VIDEO_STATUS_TONES,
  normalizeVideoValue,
  parseExternalId,
} from "@/utils/video";
import VideoPickerDialog from "./VideoPickerDialog.vue";
import VideoPreviewDialog from "@/components/Videos/VideoPreviewDialog.vue";

const PROVIDER_NAMES = { [SOURCES.VIMEO]: "Vimeo", [SOURCES.YOUTUBE]: "YouTube" };
const WATCH_URLS = {
  [SOURCES.VIMEO]: (id) => `https://vimeo.com/${id}`,
  [SOURCES.YOUTUBE]: (id) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`,
};

const props = defineProps({
  value: { type: Object, default: null },
  label: { type: String, default: "" },
});
const emit = defineEmits(["onChange"]);

const munin = useMuninStore();
const libraryEnabled = computed(() => munin.isModuleEnabled(VIDEO_MODULE));
const current = computed(() => normalizeVideoValue(props.value));
const source = ref(current.value?.source || (libraryEnabled.value ? SOURCES.LIBRARY : SOURCES.VIMEO));
const video = ref(null);
const missing = ref(false);
const pickerOpen = ref(false);
const previewOpen = ref(false);
const externalText = ref("");
const externalError = ref("");

const sourceOptions = computed(() => {
  const showLibrary = libraryEnabled.value || source.value === SOURCES.LIBRARY;
  return [
    ...(showLibrary ? [{ value: SOURCES.LIBRARY, label: t("videos.source_library") }] : []),
    { value: SOURCES.VIMEO, label: t("videos.source_vimeo") },
    { value: SOURCES.YOUTUBE, label: t("videos.source_youtube") },
  ];
});
const providerName = computed(() => PROVIDER_NAMES[source.value] || "");
const externalLink = computed(() =>
  current.value && current.value.source === source.value && WATCH_URLS[source.value]
    ? WATCH_URLS[source.value](current.value.id)
    : ""
);

function emitValue(value) {
  emit("onChange", value);
}

// A new source starts empty: a Vimeo id is no YouTube id, and a library key means nothing to either provider.
function onSourceChange(next) {
  if (next === source.value) return;
  source.value = next;
  externalText.value = "";
  externalError.value = "";
  if (current.value) emitValue(null);
}

function commitExternal(text) {
  const raw = String(text ?? "").trim();
  if (!raw) {
    externalError.value = "";
    if (current.value) emitValue(null);
    return;
  }
  const id = parseExternalId(source.value, raw);
  if (!id) {
    externalError.value = t("videos.external_invalid", { provider: providerName.value });
    return;
  }
  externalError.value = "";
  externalText.value = id;
  if (current.value?.source !== source.value || current.value?.id !== id) emitValue({ source: source.value, id });
}

function onPicked(picked) {
  video.value = picked;
  missing.value = false;
  emitValue({ source: SOURCES.LIBRARY, id: picked.key });
}

async function loadLibraryVideo(key) {
  missing.value = false;
  if (video.value?.key === key) return;
  video.value = null;
  if (!libraryEnabled.value) return;
  try {
    const { data } = await GET_Video(key);
    if (current.value?.id === key) video.value = data;
  } catch (err) {
    if (isNotFound(err)) missing.value = true;
  }
}

watch(
  current,
  (value) => {
    if (value?.source === SOURCES.LIBRARY) {
      source.value = SOURCES.LIBRARY;
      loadLibraryVideo(value.id);
      return;
    }
    video.value = null;
    missing.value = false;
    if (value) {
      source.value = value.source;
      externalText.value = value.id;
    }
  },
  { immediate: true }
);
</script>

<style lang="scss" scoped>
.video-controller__name {
  min-width: 0;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
