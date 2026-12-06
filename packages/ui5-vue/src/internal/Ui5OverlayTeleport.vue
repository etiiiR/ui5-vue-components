<script setup lang="ts">
defineProps<{ compact?: boolean }>()
</script>

<template>
  <Teleport to="body">
    <div v-if="compact" class="sapUiSizeCompact" style="display: contents">
      <slot />
    </div>
    <slot v-else />
  </Teleport>
</template>
