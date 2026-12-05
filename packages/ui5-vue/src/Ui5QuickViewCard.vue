<script setup lang="ts">
import type { Ui5QuickViewBasePublicApi } from './ui5QuickViewBase'
import type { Ui5QuickViewCardEvent, Ui5QuickViewCardProps, Ui5QuickViewCardPublicApi } from './ui5QuickViewCard'
import { computed, getCurrentInstance, ref, useAttrs, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5QuickViewBase from './Ui5QuickViewBase.vue'
import { ui5QuickViewCardMetadata } from './ui5QuickViewCardMetadata'
import { getUi5QuickViewMessage } from './ui5QuickViewMessages'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5QuickViewCardProps>(), {
  pages: () => [],
  initialPage: null,
  visible: true,
  width: '100%',
  height: '100%',
  showVerticalScrollBar: true,
})
const emit = defineEmits<{
  'navigate': [event: Ui5QuickViewCardEvent]
  'afterNavigate': [event: Ui5QuickViewCardEvent]
  'update:pages': [pages: NonNullable<Ui5QuickViewCardProps['pages']>]
  'update:showVerticalScrollBar': [value: boolean]
}>()
const id = props.id || `ui5-quick-view-card-${useId()}`
const base = ref<Ui5QuickViewBasePublicApi | null>(null)
const root = ref<HTMLElement | null>(null)
const attrs = useAttrs()
// QuickViewCardRenderer: accessibilityState({ label: { value: ARIA_ROLEDESCRIPTION_CARD, append: true } }).
const rootAttrs = computed(() => {
  const { 'aria-label': ariaLabel, ariaLabel: camelAriaLabel, ...rest } = attrs
  const label = [ariaLabel ?? camelAriaLabel, getUi5QuickViewMessage('ARIA_ROLEDESCRIPTION_CARD')].filter(Boolean).join(' ')
  return { ...rest, 'aria-label': label }
})
const showVerticalScrollBar = ref(props.showVerticalScrollBar)
watch(() => props.showVerticalScrollBar, (value) => {
  showVerticalScrollBar.value = value
})
let api!: Ui5QuickViewCardPublicApi
function setShowVerticalScrollBar(value: boolean) {
  showVerticalScrollBar.value = value
  emit('update:showVerticalScrollBar', value)
  return api
}
api = {
  getId: () => id,
  getDomRef: () => root.value,
  getMetadata: () => ui5QuickViewCardMetadata,
  isA: name => ui5QuickViewCardMetadata.isA(name),
  getPages: () => base.value?.getPages() ?? [...props.pages],
  addPage: (page) => {
    base.value?.addPage(page)
    return api
  },
  insertPage: (page, index) => {
    base.value?.insertPage(page, index)
    return api
  },
  removePage: page => base.value?.removePage(page) ?? null,
  removeAllPages: () => base.value?.removeAllPages() ?? [],
  navigateBack: () => base.value?.navigateBack(),
  getNavContainer: () => base.value?.getNavContainer() ?? null,
  processKeyboard: (event: KeyboardEvent) => base.value?.processKeyboard(event),
  getShowVerticalScrollBar: () => showVerticalScrollBar.value,
  setShowVerticalScrollBar,
}
defineExpose(withUi5ControlBase(api, ui5QuickViewCardMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div v-if="props.visible === false" :id="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
  <div v-else :id="id" ref="root" v-bind="rootAttrs" class="sapMQuickViewCard" :class="{ sapMQuickViewCardNoScroll: !showVerticalScrollBar }" @keydown="base?.processKeyboard($event)">
    <Ui5QuickViewBase
      ref="base"
      :pages="props.pages"
      :initial-page="props.initialPage"
      :visible="props.visible"
      :width="props.width"
      :height="props.height"
      @navigate="emit('navigate', $event)"
      @after-navigate="emit('afterNavigate', $event)"
      @update:pages="emit('update:pages', $event)"
    >
      <template #page="context">
        <slot name="page" v-bind="context" />
      </template>
    </Ui5QuickViewBase>
  </div>
</template>

<style>
/* QuickViewCard#_setLinkWidth sets an inline width:auto on every sap.m.Link after rendering. */
.sapMQuickViewCard .sapMLnk {
  width: auto !important;
}
</style>
