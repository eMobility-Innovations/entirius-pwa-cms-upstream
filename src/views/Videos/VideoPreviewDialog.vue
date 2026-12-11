<template>
  <BasicModal
    :open="open"
    :title="video?.title || video?.key || ''"
    size="lg"
    data-testid="video-preview-dialog"
    @close="$emit('close')"
  >
    <div v-if="video" class="flex-column gap-4">
      <SegmentedControl v-model="variant" :options="variantOptions" />
      <!-- The URLs come from the video API: the CMS never builds a delivery address. -->
      <video
        v-if="src"
        :key="src"
        class="video-preview__player"
        :src="src"
        :poster="video.poster_url || undefined"
        controls
        preload="metadata"
        data-testid="video-preview-player"
      />
      <EmptyState v-else size="sm" icon="video" :title="$t('videos.no_file')" />
      <p class="fs-200 t-secondary">
        {{ [video.key, size, duration].filter(Boolean).join(" · ") }}
      </p>
    </div>
  </BasicModal>
</template>

<script setup>
// Plays the published desktop or mobile file of a library video, with its poster.
import { computed, ref, watch } from "vue";
import { t } from "@/i18n";
import { formatDuration } from "@/utils/video";

const props = defineProps({
  open: { type: Boolean, default: false },
  video: { type: Object, default: null },
});
defineEmits(["close"]);

const variant = ref("desktop");
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) variant.value = "desktop";
  }
);

const variantOptions = computed(() => [
  { value: "desktop", label: t("videos.desktop") },
  { value: "mobile", label: t("videos.mobile") },
]);
const src = computed(() => props.video?.[`${variant.value}_url`] || "");
const size = computed(() => (props.video?.width ? `${props.video.width}×${props.video.height}` : ""));
const duration = computed(() => formatDuration(props.video?.duration_seconds));
</script>

<style lang="scss" scoped>
.video-preview__player {
  width: 100%;
  max-height: 60vh;
  border-radius: var(--radius-lg);
  background: var(--surface-inverse);
}
</style>
