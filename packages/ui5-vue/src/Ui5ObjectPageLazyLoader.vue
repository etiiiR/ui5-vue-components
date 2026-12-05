<script setup lang="ts">
/**
 * sap.uxap.ObjectPageLazyLoader: a block of an ObjectPageSubSection whose content stays stashed until the subsection is
 * loaded (with ObjectPageLayout#enableLazyLoading); its content then becomes blocks of the subsection. Rendered by the
 * subsection, not by itself.
 */
defineSlots<{ default?: () => unknown }>()
</script>

<template>
  <slot />
</template>
