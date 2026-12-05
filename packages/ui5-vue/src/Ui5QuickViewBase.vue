<script setup lang="ts">
import type { Ui5NavContainerEvent, Ui5NavContainerPublicApi, Ui5NavPage } from './ui5NavContainer'
import type { Ui5QuickViewBaseEvent, Ui5QuickViewBaseProps, Ui5QuickViewBasePublicApi } from './ui5QuickViewBase'
import { getCurrentInstance, ref, useId } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5NavContainer from './Ui5NavContainer.vue'
import { ui5QuickViewBaseMetadata } from './ui5QuickViewBaseMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5QuickViewBaseProps>(), {
  pages: () => [],
  initialPage: null,
  visible: true,
  width: '100%',
  height: '100%',
})
const emit = defineEmits<{
  'navigate': [event: Ui5QuickViewBaseEvent]
  'afterNavigate': [event: Ui5QuickViewBaseEvent]
  'update:pages': [pages: Ui5NavPage[]]
}>()
const id = props.id || `ui5-quick-view-base-${useId()}`
const nav = ref<Ui5NavContainerPublicApi | null>(null)
// QuickViewBase stores the focused element per page (NavContainer#_mFocusObject) and restores it after navigation.
const focusObjects = new Map<string, HTMLElement>()
let navOrigin: unknown
let api!: Ui5QuickViewBasePublicApi

function forward(type: 'navigate' | 'afterNavigate', source: Ui5NavContainerEvent) {
  let prevented = false
  const parameters = { ...source.parameters, ...(navOrigin == null ? {} : { navOrigin }), ...(type === 'afterNavigate' ? { isTopPage: nav.value?.currentPageIsTopPage() ?? true } : {}) }
  const event: Ui5QuickViewBaseEvent = {
    type,
    target: api,
    parameters,
    preventDefault: () => { prevented = true },
    isDefaultPrevented: () => prevented,
    getId: () => type,
    getSource: () => api,
    getParameters: () => parameters,
  }
  if (type === 'navigate') {
    const active = typeof document === 'undefined' ? null : document.activeElement
    if (source.parameters.fromId && active instanceof HTMLElement && getNavDomRef()?.contains(active))
      focusObjects.set(source.parameters.fromId, active)
    emit('navigate', event)
  }
  else {
    emit('afterNavigate', event)
  }
  if (type === 'navigate' && event.isDefaultPrevented()) {
    source.preventDefault()
  }
  if (type === 'afterNavigate') {
    navOrigin = undefined
    setTimeout(restoreFocus, 0)
  }
}
function getNavDomRef() {
  return (nav.value?.getDomRef?.() as HTMLElement | null | undefined) ?? null
}
// QuickViewBase#_restoreFocus: the stored element, otherwise the first focusable element of the page's second content control.
function restoreFocus() {
  const pageId = nav.value?.getCurrentPage()?.id
  if (!pageId)
    return
  let target: HTMLElement | null | undefined = focusObjects.get(pageId)
  if (!target?.isConnected) {
    // The NavContainer renders the page root itself as the active nav item.
    const page = getNavDomRef()?.querySelector<HTMLElement>('.sapMNavItemActive')
    const content = page ? Array.from(page.children) : []
    target = content.length > 1 ? content[1]!.querySelector<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') : null
  }
  target?.focus()
}
// QuickViewBase#_processKeyboard, called from the subclasses' keydown handlers.
function processKeyboard(event: KeyboardEvent) {
  if (event.shiftKey && event.key === 'Enter') {
    navigateBack()
    event.preventDefault()
  }
}
function navigateBack() {
  if (nav.value?.currentPageIsTopPage())
    return
  navOrigin = undefined
  nav.value?.back()
}
api = {
  getId: () => id,
  getDomRef: () => null,
  getMetadata: () => ui5QuickViewBaseMetadata,
  isA: name => ui5QuickViewBaseMetadata.isA(name),
  getPages: () => nav.value?.getPages() ?? [...props.pages],
  addPage: (page) => {
    nav.value?.addPage(page)
    return api
  },
  insertPage: (page, index) => {
    nav.value?.insertPage(page, index)
    return api
  },
  removePage: page => nav.value?.removePage(page) ?? null,
  removeAllPages: () => nav.value?.removeAllPages() ?? [],
  navigateBack,
  getNavContainer: () => nav.value,
  processKeyboard,
}
function setNavOrigin(control: unknown) {
  navOrigin = control
}
defineExpose(withUi5ControlBase({ ...api, _setNavOrigin: setNavOrigin }, ui5QuickViewBaseMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Ui5NavContainer
    :id="`${id}-navContainer`"
    ref="nav"
    :pages="props.pages"
    :initial-page="props.initialPage"
    :visible="props.visible"
    :width="props.width"
    :height="props.height"
    @navigate="forward('navigate', $event)"
    @after-navigate="forward('afterNavigate', $event)"
    @update:pages="emit('update:pages', $event)"
  >
    <template #page="context">
      <slot name="page" v-bind="context" />
    </template>
  </Ui5NavContainer>
</template>
