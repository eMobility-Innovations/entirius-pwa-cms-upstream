<template>
  <div class="traced-image flex-column gap-4 t-body" data-testid="traced-image">
    <ImagesController
      :label="label"
      :value="image ? { desktop: image } : null"
      @onChange="onImagePicked"
    />

    <FormField :label="$t('controllers.trace_outline')" :hint="$t('controllers.trace_hint')">
      <svg
        v-if="value && src"
        class="traced-image__preview"
        :viewBox="`0 0 ${value.size} ${value.size}`"
        aria-hidden="true"
        data-testid="traced-image-preview"
      >
        <image :href="safeHref(src)" :width="value.size" :height="value.size" preserveAspectRatio="xMidYMid slice" />
        <path class="traced-image__shape" :d="value.silhouette" fill-rule="evenodd" />
        <line
          v-for="y in [value.top, value.bottom]"
          :key="y"
          class="traced-image__bound"
          x1="0"
          :x2="value.size"
          :y1="y"
          :y2="y"
        />
      </svg>
      <p v-else class="fs-200 t-secondary">{{ $t("controllers.trace_none") }}</p>
    </FormField>

    <p v-if="tracing" class="fs-200 t-secondary" role="status">{{ $t("controllers.trace_running") }}</p>
    <p v-else-if="error" class="fs-200 t-negative" role="alert" data-testid="traced-image-error">{{ error }}</p>

    <div v-if="src" class="flex ai-fe gap-3">
      <FormField :label="$t('controllers.trace_tolerance')">
        <NumberInput v-model="tolerance" :min="TOLERANCE_RANGE.min" :max="TOLERANCE_RANGE.max" />
      </FormField>
      <BasicButton :disabled="tracing" data-testid="traced-image-retrace" @click="retrace()">
        {{ $t("controllers.trace_recompute") }}
      </BasicButton>
    </div>
  </div>
</template>

<script setup>
// A photo field whose value is the product outline traced from it: picking the photo writes the photo field (via
// `imageChange`) and the outline (`onChange`: { size, tolerance, silhouette, top, bottom }) together, so the two
// never disagree.
import { computed, ref } from "vue";
import { t } from "@/i18n";
import { safeHref } from "@/utils/safeHref";
import { DEFAULT_TOLERANCE, DEFAULT_TRACE_SIZE, traceImage } from "./trace";
import { TOLERANCE_RANGE, clampTolerance, storedImage, traceSource } from "./traceSource";

const props = defineProps({
  value: { type: Object, default: null },
  image: { type: Object, default: null },
  label: { type: String, default: null },
  // `size`: the artboard the storefront draws the outline on; `image_prop`: read by the drawer.
  config: { type: Object, default: () => ({}) },
});
const emit = defineEmits(["onChange", "onImageChange"]);

const size = computed(() => Number(props.config?.size) || DEFAULT_TRACE_SIZE);
const src = computed(() => traceSource(props.image, size.value));
const tolerance = ref(props.value?.tolerance ?? DEFAULT_TOLERANCE);
const tracing = ref(false);
const error = ref(null);
let run = 0;

const ERRORS = { IMAGE_LOAD: "controllers.trace_error_load", SecurityError: "controllers.trace_error_load", EMPTY: "controllers.trace_error_empty" };

// Only the latest run writes its result: a slower earlier run is dropped.
async function retrace(source = src.value) {
  if (!source) return;
  const current = ++run;
  tolerance.value = clampTolerance(tolerance.value, DEFAULT_TOLERANCE);
  tracing.value = true;
  error.value = null;
  try {
    const trace = await traceImage(source, { tolerance: tolerance.value, size: size.value });
    if (current === run) emit("onChange", trace);
  } catch (err) {
    if (current === run) error.value = t(ERRORS[err.message] || ERRORS[err.name] || "controllers.trace_error");
  } finally {
    if (current === run) tracing.value = false;
  }
}

// A new photo invalidates the outline at once: it is recomputed from the new photo, or cleared with it. Either way
// a run still tracing the previous photo is dropped.
function onImagePicked(images) {
  const picked = storedImage(images?.desktop || images?.mobile || null);
  run++;
  tracing.value = false;
  emit("onImageChange", picked);
  emit("onChange", null);
  error.value = null;
  if (picked) retrace(traceSource(picked, size.value));
}

defineExpose({ retrace });
</script>

<style scoped>
.traced-image__preview {
  display: block;
  width: 100%;
  max-width: 20rem;
  aspect-ratio: 1 / 1;
  border: 1px solid var(--border-default);
}

.traced-image__shape {
  fill: var(--accent);
  fill-opacity: 0.25;
  stroke: var(--accent);
  stroke-width: 2;
  vector-effect: non-scaling-stroke;
}

.traced-image__bound {
  stroke: var(--text-muted);
  stroke-dasharray: 4 4;
  vector-effect: non-scaling-stroke;
}
</style>
