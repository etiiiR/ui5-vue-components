<script setup lang="ts">
import Ui5DynamicPageTitle from './Ui5DynamicPageTitle.vue'

/**
 * sap.uxap.ObjectPageDynamicHeaderTitle: the sap.f.DynamicPageTitle as the headerTitle of an ObjectPageLayout (which
 * provides the snapped / expanded state and the header toggle).
 */
defineOptions({ inheritAttrs: false })
</script>

<template>
  <Ui5DynamicPageTitle v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]>
      <slot :name="name" />
    </template>
  </Ui5DynamicPageTitle>
</template>
