<script setup lang="ts">
import Ui5SemanticPage from './Ui5SemanticPage.vue'

/** sap.m.semantic.FullscreenPage (SAPUI5 1.153): the SemanticPage with the actions of this page class (props are those of Ui5SemanticPage). */
defineOptions({ inheritAttrs: false })
</script>

<template>
  <Ui5SemanticPage v-bind="$attrs" page-kind="Fullscreen">
    <template v-for="(_, name) in $slots" :key="name" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </Ui5SemanticPage>
</template>
