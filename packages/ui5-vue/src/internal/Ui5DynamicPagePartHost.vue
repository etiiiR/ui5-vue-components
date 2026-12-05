<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5DynamicPagePartsContext } from '../ui5DynamicPageParts'
import { provide } from 'vue'
import { ui5DynamicPagePartsKey } from '../ui5DynamicPageParts'

const props = defineProps<{ value: VNode, context: Ui5DynamicPagePartsContext }>()
provide(ui5DynamicPagePartsKey, props.context)
const Render = () => props.value
</script>

<template>
  <Render />
</template>
