<script setup lang="ts">
import type { Ui5QuickViewAnchor, Ui5QuickViewEvent, Ui5QuickViewPlacement, Ui5QuickViewPopupEvent, Ui5QuickViewProps, Ui5QuickViewPublicApi } from './ui5QuickView'
import type { Ui5QuickViewBaseEvent, Ui5QuickViewBasePublicApi } from './ui5QuickViewBase'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5Page from './Ui5Page.vue'
import Ui5QuickViewBase from './Ui5QuickViewBase.vue'
import { ui5QuickViewMetadata } from './ui5QuickViewMetadata'
import Ui5Title from './Ui5Title.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5QuickViewProps>(), {
  pages: () => [],
  initialPage: null,
  visible: true,
  width: '320px',
  height: 'auto',
  placement: 'Right',
})
const emit = defineEmits<{
  'navigate': [event: Ui5QuickViewEvent]
  'afterNavigate': [event: Ui5QuickViewEvent]
  'afterOpen': [event: Ui5QuickViewPopupEvent]
  'afterClose': [event: Ui5QuickViewPopupEvent]
  'beforeOpen': [event: Ui5QuickViewPopupEvent]
  'beforeClose': [event: Ui5QuickViewPopupEvent]
  'update:pages': [value: NonNullable<Ui5QuickViewProps['pages']>]
  'update:placement': [value: Ui5QuickViewPlacement]
  'update:width': [value: string]
}>()
const id = props.id || `ui5-quick-view-${useId()}`
const base = ref<Ui5QuickViewBasePublicApi | null>(null)
const firstPageId = computed(() => props.initialPage || props.pages?.[0]?.id)
// sap.m PAGE_NAVBUTTON_TEXT
const pageNavButtonText = 'Back'
const popup = ref<HTMLElement | null>(null)
const anchor = ref<Ui5QuickViewAnchor | null>(null)
const visible = ref(false)
const mobile = ref(false)
const bounds = ref({ left: 0, top: 0 })
const values = reactive({ placement: props.placement, width: props.width })
watch(() => props.placement, value => values.placement = value)
watch(() => props.width, value => values.width = value)
let api!: Ui5QuickViewPublicApi
const popupStyle = computed(() => mobile.value
  ? { width: '100vw', height: '100dvh', left: '0px', top: '0px' }
  : { width: values.width, left: `${bounds.value.left}px`, top: `${bounds.value.top}px` })
function anchorElement(value = anchor.value): HTMLElement | null {
  if (!value)
    return null
  if ('getDomRef' in value)
    return value.getDomRef()
  return value
}
function updatePosition() {
  mobile.value = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 599px)').matches
  const rect = anchorElement()?.getBoundingClientRect()
  if (mobile.value || !rect)
    return
  const placement = values.placement
  const width = Number.parseFloat(values.width) || 320
  let left = rect.right
  let top = rect.top
  if (placement === 'Left' || placement === 'PreferredLeftOrFlip')
    left = rect.left - width
  else if (placement === 'Top' || placement === 'PreferredTopOrFlip')
    top = rect.top - (popup.value?.offsetHeight ?? 0)
  else if (placement === 'Bottom' || placement === 'PreferredBottomOrFlip')
    top = rect.bottom
  else if (placement === 'Auto' && rect.right + width > window.innerWidth)
    left = rect.left - width
  left = Math.max(8, Math.min(left, window.innerWidth - width - 8))
  top = Math.max(8, Math.min(top, window.innerHeight - (popup.value?.offsetHeight ?? 320) - 8))
  bounds.value = { left, top }
}
function makeEvent(type: Ui5QuickViewPopupEvent['type'], origin?: HTMLElement): Ui5QuickViewPopupEvent {
  const parameters = { openBy: anchor.value, ...(origin ? { origin } : {}) }
  return { type, target: api, parameters, getId: () => type, getSource: () => api, getParameters: () => parameters }
}
function openBy(value: Ui5QuickViewAnchor) {
  anchor.value = value
  emit('beforeOpen', makeEvent('beforeOpen'))
  visible.value = true
  void nextTick(() => {
    updatePosition()
    emit('afterOpen', makeEvent('afterOpen'))
  })
  return api
}
function close(origin?: HTMLElement) {
  if (!visible.value)
    return api
  emit('beforeClose', makeEvent('beforeClose', origin))
  visible.value = false
  void nextTick(() => {
    emit('afterClose', makeEvent('afterClose', origin))
    anchorElement()?.focus()
  })
  return api
}
function onDocumentPointerDown(event: PointerEvent) {
  if (visible.value && !popup.value?.contains(event.target as Node) && !anchorElement()?.contains(event.target as Node))
    void close()
}
function onKeyDown(event: KeyboardEvent) {
  if (visible.value && event.key === 'Escape') {
    event.preventDefault()
    void close()
  }
}
onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
  document.addEventListener('keydown', onKeyDown)
  window.addEventListener('resize', updatePosition)
  window.addEventListener('scroll', updatePosition, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  document.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('resize', updatePosition)
  window.removeEventListener('scroll', updatePosition, true)
})
watch(() => [props.placement, props.width], () => {
  if (visible.value)
    void nextTick(updatePosition)
})
function forward(type: 'navigate' | 'afterNavigate', event: Ui5QuickViewBaseEvent) {
  if (type === 'navigate')
    emit('navigate', event)
  else
    emit('afterNavigate', event)
}
api = {
  getId: () => id,
  getDomRef: () => popup.value,
  getMetadata: () => ui5QuickViewMetadata,
  isA: name => ui5QuickViewMetadata.isA(name),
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
  getPlacement: () => values.placement,
  setPlacement: (value) => {
    values.placement = value
    emit('update:placement', value)
    return api
  },
  getWidth: () => values.width,
  setWidth: (value) => {
    values.width = value
    emit('update:width', value)
    return api
  },
  openBy,
  close,
  isOpen: () => visible.value,
}
defineExpose(withUi5ControlBase(api, ui5QuickViewMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" :id="id" ref="popup" class="sapMQuickView sapMPopover sapMPopup-CTX" :class="{ sapMQuickViewPhone: mobile }" :style="popupStyle" role="dialog" :aria-modal="mobile ? 'true' : undefined" @keydown="base?.processKeyboard($event)">
      <!-- PopoverRenderer: content sits in -cont (sapMPopoverCont) > -scroll inside sapMPopoverWrapper. -->
      <div class="sapMPopoverWrapper">
        <div :id="`${id}-cont`" class="sapMPopoverCont">
          <div :id="`${id}-scroll`" class="sapMPopoverScroll">
            <Ui5QuickViewBase
              ref="base"
              :pages="props.pages"
              :initial-page="props.initialPage"
              :width="values.width"
              height="100%"
              @navigate="forward('navigate', $event)"
              @after-navigate="forward('afterNavigate', $event)"
              @update:pages="emit('update:pages', $event)"
            >
              <!-- QuickViewPage#_createPage: a transparent Page (sapMQuickViewPage) whose custom Bar shows the page header as a Title,
             with a back button on pages reached through navigation. -->
              <template #page="context">
                <Ui5Page :id="`${id}-${context.page.id}`" class="sapMQuickViewPage" background-design="Transparent" :enable-scrolling="false">
                  <template #customHeader>
                    <Ui5Bar title-alignment="Auto">
                      <template v-if="context.page.id !== firstPageId" #left>
                        <Ui5Button type="Back" :tooltip="pageNavButtonText" @press="base?.navigateBack()" />
                      </template>
                      <template #middle>
                        <Ui5Title class="sapMQuickViewTitle" :text="context.page.title || ''" />
                      </template>
                    </Ui5Bar>
                  </template>
                  <slot name="page" v-bind="context" />
                </Ui5Page>
              </template>
            </Ui5QuickViewBase>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style>
/* Background, corner radius and the shadow ring come from the theme's .sapMPopover; only the positioning is ours. */
.sapMQuickView.sapMPopover {
  position: fixed;
  z-index: 1000;
  box-sizing: border-box;
}
.sapMQuickViewPhone.sapMPopover {
  border-radius: 0;
}
</style>
