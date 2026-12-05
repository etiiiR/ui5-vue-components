<script setup lang="ts">
import Ui5List from './Ui5List.vue'

/**
 * sap.m.GrowingList (deprecated since SAPUI5 1.16, replaced by sap.m.List with growing): a List that loads more items
 * through its growing trigger. `threshold` (default 20) and `scrollToLoad` map to growingThreshold and
 * growingScrollToLoad; growing is on. Not verified against SAPUI5 1.153 rendering (the real control reported
 * growing=false and rendered no items in the reference page).
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  threshold?: number
  scrollToLoad?: boolean
}>(), { threshold: 20, scrollToLoad: false })
</script>

<template>
  <Ui5List
    v-bind="$attrs"
    :growing="true"
    :growing-threshold="props.threshold"
    :growing-scroll-to-load="props.scrollToLoad"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </Ui5List>
</template>
