<script setup lang="ts">
import type { Ui5NavigationPopoverHandlerProps, Ui5NavigationPopoverInnerNavigateEvent } from './ui5NavigationPopover'
import { computed, useId, useTemplateRef } from 'vue'
import Ui5Link from './Ui5Link.vue'
import Ui5NavigationPopoverHandler from './Ui5NavigationPopoverHandler.vue'

defineOptions({ inheritAttrs: false })
const { id: providedId, text, href, enabled = true, wrapping, navigation } = defineProps<{
  id?: string
  text?: string
  href?: string
  enabled?: boolean
  wrapping?: boolean
  navigation?: Omit<Ui5NavigationPopoverHandlerProps, 'id' | 'control'>
}>()
const emit = defineEmits<{ innerNavigate: [event: Ui5NavigationPopoverInnerNavigateEvent] }>()
const generatedId = useId()
const id = computed(() => providedId || `ui5-smart-link-${generatedId}`)
const handler = useTemplateRef('handler')

function openPopover() {
  return handler.value?.openPopover(id.value)
}

defineExpose({ openPopover, getNavigationPopoverHandler: () => handler.value })
</script>

<template>
  <Ui5Link
    :id="id"
    v-bind="$attrs"
    :text="text"
    :enabled="enabled"
    :href="navigation?.semanticObject ? undefined : href"
    :wrapping="wrapping"
    @press="openPopover"
  >
    <slot />
  </Ui5Link>
  <Ui5NavigationPopoverHandler
    v-if="navigation?.semanticObject"
    ref="handler"
    v-bind="navigation"
    :control="id"
    @inner-navigate="emit('innerNavigate', $event)"
  />
</template>
