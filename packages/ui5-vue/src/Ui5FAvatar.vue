<script setup lang="ts">
import Ui5Avatar from './Ui5Avatar.vue'

/**
 * sap.f.Avatar (SAPUI5 1.153, deprecated since 1.73): extends sap.m.Avatar without own properties and renders the
 * same markup. All props, events and the public API are those of Ui5Avatar.
 * @deprecated Use Ui5Avatar.
 */
defineOptions({ inheritAttrs: true })
</script>

<template>
  <Ui5Avatar />
</template>
