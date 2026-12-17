<template>
  <div
    v-if="text"
    class="env-banner bg-warning-subtle t-strong fs-300 fw-600 txt-center pv-3 ph-5"
    role="note"
    data-fid="env-banner"
  >
    {{ text }}
  </div>
</template>

<script setup>
// The deployment's VUE_APP_ENV_BANNER over every screen, login included, so a test or staging CMS is never taken for
// production. Nothing renders when it is unset.
import { envBanner } from "@/utils/envBanner";

const text = envBanner();
</script>

<style lang="scss" scoped>
.env-banner {
  position: sticky;
  top: 0;
  z-index: 1000;
  flex: none;
  border-bottom: 2px solid var(--warning);
}
</style>
