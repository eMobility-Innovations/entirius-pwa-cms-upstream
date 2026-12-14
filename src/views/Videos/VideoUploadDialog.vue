<template>
  <BasicModal
    :open="open"
    :title="videoKey ? $t('videos.replace_title', { key: videoKey }) : $t('videos.upload_title')"
    :actions="actions"
    :persistent="uploading"
    data-testid="video-upload-dialog"
    @close="close"
  >
    <div class="flex-column gap-4">
      <FormField
        :label="$t('videos.file')"
        :hint="$t('videos.file_hint')"
        hint-level="important"
        required
        :error="formErrors.getFieldError('file')?.msg || ''"
      >
        <ImportChooseFile :file-name="file?.name" :accept="ACCEPT" @select="onFileSelect" />
      </FormField>

      <template v-if="!videoKey">
        <FormField :label="$t('videos.title_field')" :error="formErrors.getFieldError('title')?.msg || ''">
          <BasicInput v-model="form.title" :maxlength="VIDEO_TITLE_MAX" :disabled="uploading" />
        </FormField>
        <FormField
          :label="$t('videos.key')"
          :hint="$t('videos.key_hint')"
          hint-level="important"
          :error="formErrors.getFieldError('key')?.msg || ''"
        >
          <BasicInput v-model="form.key" format="slug" :maxlength="VIDEO_KEY_MAX" :disabled="uploading" />
        </FormField>
      </template>

      <div v-if="uploading" class="flex-column gap-2" data-testid="video-upload-progress">
        <progress class="video-upload__bar" max="100" :value="percent" :aria-label="$t('videos.uploading')" />
        <p class="fs-200 t-secondary" aria-live="polite">
          {{ percent < 100 ? $t("videos.uploading_percent", { percent }) : $t("videos.upload_finishing") }}
        </p>
      </div>
    </div>
  </BasicModal>
</template>

<script setup>
// Upload of a new library video, or of a new file under an existing key (`videoKey`). The request shows its progress
// and can be cancelled; the conversion runs on the server afterwards, so the dialog closes on the server's answer.
import { computed, onBeforeUnmount, reactive, ref, watch } from "vue";
import { t } from "@/i18n";
import { useFormErrors } from "@/composables/useFormErrors";
import { useNotifyStore } from "@/stores/notify";
import { POST_Video, POST_VideoFile } from "@/api/video/api";
import { VIDEO_KEY_MAX, VIDEO_TITLE_MAX, uploadPercent } from "@/utils/video";
import ImportChooseFile from "@/components/Files/ImportChooseFile.vue";

const ACCEPT = ".mp4,.mov,.m4v,.webm,.mkv,video/*";
const PAYLOAD_TOO_LARGE = 413;
const HAS_LETTER = /[a-z]/;

const props = defineProps({
  open: { type: Boolean, default: false },
  videoKey: { type: String, default: "" },
});
const emit = defineEmits(["close", "uploaded"]);

const notify = useNotifyStore();
const formErrors = useFormErrors();
const form = reactive({ title: "", key: "" });
const file = ref(null);
const uploading = ref(false);
const percent = ref(0);
let controller = null;

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return;
    file.value = null;
    form.title = "";
    form.key = "";
    percent.value = 0;
    formErrors.clearErrors();
  },
  { immediate: true }
);
watch(form, () => formErrors.clearErrors(), { deep: true });

const actions = computed(() => [
  { key: "cancel", role: "secondary", label: t("common.cancel"), mutates: false, onClick: close },
  {
    key: "upload",
    role: "primary",
    label: t("videos.upload"),
    onClick: submit,
    disabled: uploading.value || !file.value,
    loading: uploading.value,
  },
]);

function onFileSelect(picked) {
  file.value = picked;
  formErrors.clearFieldError("file");
}

// Cancel during an upload aborts the request; the server keeps nothing of an aborted upload. Leaving the page does too.
function close() {
  if (uploading.value) controller?.abort();
  emit("close");
}
onBeforeUnmount(() => controller?.abort());

function buildForm() {
  const data = new FormData();
  data.append("file", file.value);
  if (!props.videoKey && form.title.trim()) data.append("title", form.title.trim());
  if (!props.videoKey && form.key) data.append("key", form.key);
  return data;
}

const fieldError = (msg) => ({ status: "error", msg });

function fileError(msg) {
  formErrors.clearErrors();
  formErrors.errors.file = fieldError(msg);
}

// The server refuses a key (typed, or made from the title or file name) that is taken or has no letter; its English
// reason is replaced by one message on the key field. A connection that broke off without an answer (a proxy refusing
// a large body often sends one the browser cannot read) goes on the file field too.
function onError(err) {
  if (err?.code === "ERR_CANCELED") return;
  if ((err?.httpStatus ?? err?.response?.status) === PAYLOAD_TOO_LARGE) return fileError(t("videos.too_large"));
  if (err?.code === "ERR_NETWORK") return fileError(t("videos.upload_broken"));
  formErrors.handleApiError(err);
  if (formErrors.getFieldError("key")) formErrors.errors.key = fieldError(t("videos.key_refused"));
  if (!formErrors.hasErrors.value) notify.spawnNotification({ type: "negative", msg: formErrors.summary.value || t("notifications.error") });
}

function keyIsValid() {
  if (props.videoKey || !form.key) return true;
  if (!formErrors.validateFormats(form, { key: { format: "slug" } })) return false;
  if (HAS_LETTER.test(form.key)) return true;
  formErrors.errors.key = fieldError(t("videos.key_no_letter"));
  return false;
}

async function submit() {
  if (!file.value || uploading.value || !keyIsValid()) return;
  uploading.value = true;
  percent.value = 0;
  controller = new AbortController();
  const options = { signal: controller.signal, onUploadProgress: (event) => (percent.value = uploadPercent(event)) };
  try {
    const { data } = props.videoKey
      ? await POST_VideoFile(props.videoKey, buildForm(), options)
      : await POST_Video(buildForm(), options);
    notify.spawnNotification({ type: "positive", msg: t("videos.uploaded", { key: data.key }) });
    emit("uploaded", data);
    emit("close");
  } catch (err) {
    onError(err);
  } finally {
    uploading.value = false;
    controller = null;
  }
}
</script>

<style lang="scss" scoped>
.video-upload__bar {
  width: 100%;
  height: var(--space-2);
  accent-color: var(--accent);
}
</style>
