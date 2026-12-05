<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5NavContainerEvent, Ui5NavContainerProps, Ui5NavContainerPublicApi, Ui5NavDirection, Ui5NavPage } from './ui5NavContainer'
import { cloneVNode, Comment, computed, defineComponent, Fragment, getCurrentInstance, h, nextTick, provide, ref, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5NavContainerPageActiveKey } from './ui5NavContainer'
import { ui5NavContainerMetadata } from './ui5NavContainerMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5NavContainerProps>(), {
  autoFocus: true,
  height: '100%',
  width: '100%',
  visible: true,
  defaultTransitionName: 'slide',
  pages: () => [],
  initialPage: null,
})
const emit = defineEmits<{
  'update:pages': [value: Ui5NavPage[]]
  'navigate': [event: Ui5NavContainerEvent]
  'afterNavigate': [event: Ui5NavContainerEvent]
  'navigationFinished': [event: Ui5NavContainerEvent]
}>()
// NavContainerRenderer renders each page control itself with the sapMNavItem class; a page slot with one root gets the
// classes directly (so theme selectors such as `.sapMNav > .sapMPage` match), other slot content keeps a section wrapper.
const NavItem = defineComponent({
  name: 'Ui5NavContainerItem',
  props: { active: { type: Boolean, required: true } },
  setup(itemProps, { slots }) {
    provide(ui5NavContainerPageActiveKey, computed(() => itemProps.active))
    const flatten = (nodes: VNode[]): VNode[] => nodes.flatMap(node => node.type === Fragment && Array.isArray(node.children) ? flatten(node.children as VNode[]) : [node]).filter(node => node.type !== Comment)
    return () => {
      const itemAttrs = {
        'class': ['sapMNavItem', { sapMNavItemActive: itemProps.active }],
        'style': itemProps.active ? undefined : { display: 'none' },
        'data-nav-page': itemProps.active ? 'active' : 'inactive',
        'aria-hidden': itemProps.active ? undefined : 'true',
      }
      const nodes = flatten(slots.default?.() ?? [])
      if (nodes.length === 1 && (typeof nodes[0]!.type === 'string' || typeof nodes[0]!.type === 'object'))
        return cloneVNode(nodes[0]!, itemAttrs, true)
      return h('section', { ...itemAttrs, tabindex: -1 }, nodes)
    }
  },
})
const id = props.id || `ui5-nav-container-${useId()}`
const root = ref<HTMLElement | null>(null)
const pages = ref([...props.pages])
const initialId = props.initialPage && props.pages.some(page => page.id === props.initialPage) ? props.initialPage : props.pages[0]?.id ?? ''
const stack = ref<string[]>(initialId ? [initialId] : [])
const visitedIds = new Set(stack.value)
const transitionName = ref(props.defaultTransitionName)
const navigating = ref(false)
const currentPage = computed(() => pages.value.find(page => page.id === stack.value.at(-1)) ?? null)
const previousPage = computed(() => pages.value.find(page => page.id === stack.value.at(-2)) ?? null)
let api!: Ui5NavContainerPublicApi
watch(() => props.pages, (value) => {
  pages.value = [...value]
  if (!stack.value.length && value.length)
    stack.value = [value.find(page => page.id === props.initialPage)?.id ?? value[0]!.id]
  if (stack.value.some(pageId => !value.some(page => page.id === pageId)))
    stack.value = stack.value.filter(pageId => value.some(page => page.id === pageId))
  if (!stack.value.length && value.length)
    stack.value = [value[0]!.id]
})
function makeEvent(type: Ui5NavContainerEvent['type'], from: Ui5NavPage | null, to: Ui5NavPage | null, direction: Ui5NavDirection, data?: unknown) {
  let prevented = false
  const parameters = Object.freeze({ from, fromId: from?.id ?? '', to, toId: to?.id ?? '', firstTime: Boolean(to && !visitedIds.has(to.id)), isTo: direction === 'to', isBack: direction === 'back', isBackToTop: direction === 'backToTop', isBackToPage: direction === 'backToPage', direction, data })
  const event: Ui5NavContainerEvent = {
    type,
    target: api,
    parameters,
    preventDefault: () => { prevented = true },
    isDefaultPrevented: () => prevented,
    getId: () => type,
    getSource: () => api,
    getParameters: () => parameters,
  }
  return event
}
function navigateTo(targetId: string, direction: Ui5NavDirection, data?: unknown, animation?: string, stackChange?: (next: string[]) => string[]) {
  const to = pages.value.find(page => page.id === targetId) ?? null
  if (!to || to.id === currentPage.value?.id)
    return api
  const from = currentPage.value
  const event = makeEvent('navigate', from, to, direction, data)
  emit('navigate', event)
  if (event.isDefaultPrevented())
    return api
  stack.value = stackChange ? stackChange([...stack.value]) : [...stack.value, targetId]
  transitionName.value = animation || props.defaultTransitionName
  navigating.value = true
  visitedIds.add(to.id)
  emit('afterNavigate', makeEvent('afterNavigate', from, to, direction, data))
  emit('navigationFinished', makeEvent('navigationFinished', from, to, direction, data))
  void nextTick(() => {
    if (props.autoFocus)
      root.value?.querySelector<HTMLElement>('[data-nav-page="active"]')?.focus()
    navigating.value = false
  })
  return api
}
function to(page: string | Ui5NavPage, animation?: string, data?: unknown) {
  const targetId = typeof page === 'string' ? page : page.id
  return navigateTo(targetId, 'to', data, animation)
}
function back(data?: unknown) {
  const target = stack.value.at(-2)
  if (!target)
    return api
  return navigateTo(target, 'back', data, undefined, next => next.slice(0, -1))
}
function backToPage(pageId: string, data?: unknown) {
  const index = stack.value.lastIndexOf(pageId)
  if (index < 0 || index === stack.value.length - 1)
    return api
  return navigateTo(pageId, 'backToPage', data, undefined, next => next.slice(0, index + 1))
}
function backToTop(data?: unknown) {
  const target = stack.value[0]
  if (!target || stack.value.length < 2)
    return api
  return navigateTo(target, 'backToTop', data, undefined, next => next.slice(0, 1))
}
function insertPreviousPage(pageId: string) {
  if (!pages.value.some(page => page.id === pageId))
    return api
  const currentId = stack.value.at(-1)
  if (!currentId || pageId === currentId)
    return api
  const targetIndex = stack.value.indexOf(pageId)
  const currentIndex = stack.value.lastIndexOf(currentId)
  if (targetIndex >= 0 && targetIndex < currentIndex)
    return api
  const nextStack = stack.value.filter(id => id !== pageId)
  const nextCurrentIndex = nextStack.lastIndexOf(currentId)
  nextStack.splice(Math.max(0, nextCurrentIndex), 0, pageId)
  stack.value = nextStack
  visitedIds.add(pageId)
  return api
}
function addPage(page: Ui5NavPage) {
  pages.value.push(page)
  if (!currentPage.value)
    stack.value = [page.id]
  emit('update:pages', [...pages.value])
  return api
}
function insertPage(page: Ui5NavPage, index: number) {
  pages.value.splice(Math.max(0, Math.min(pages.value.length, index)), 0, page)
  if (!currentPage.value)
    stack.value = [page.id]
  emit('update:pages', [...pages.value])
  return api
}
function removePage(page: Ui5NavPage | string | number) {
  const index = typeof page === 'number' ? page : pages.value.findIndex(item => item.id === (typeof page === 'string' ? page : page.id))
  if (index < 0 || index >= pages.value.length)
    return null
  const removed = pages.value.splice(index, 1)[0] ?? null
  if (removed) {
    stack.value = stack.value.filter(pageId => pageId !== removed.id)
    if (!stack.value.length && pages.value.length)
      stack.value = [pages.value[0]!.id]
  }
  emit('update:pages', [...pages.value])
  return removed
}
function removeAllPages() {
  const removed = pages.value.splice(0)
  stack.value = []
  emit('update:pages', [])
  return removed
}
function getPage(pageId: string) {
  return pages.value.find(page => page.id === pageId) ?? null
}
function focus() {
  root.value?.querySelector<HTMLElement>('[data-nav-page="active"]')?.focus()
  return api
}
api = {
  getId: () => id,
  getDomRef: () => root.value,
  getMetadata: () => ui5NavContainerMetadata,
  isA: name => ui5NavContainerMetadata.isA(name),
  getPages: () => [...pages.value],
  addPage,
  insertPage,
  removePage,
  removeAllPages,
  getPage,
  getCurrentPage: () => currentPage.value,
  getPreviousPage: () => previousPage.value,
  currentPageIsTopPage: () => stack.value.length === 1,
  to,
  back,
  backToPage,
  backToTop,
  insertPreviousPage,
  focus,
}
defineExpose(withUi5ControlBase(api, ui5NavContainerMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div v-if="props.visible" :id="id" ref="root" v-bind="$attrs" class="sapMNav" :class="{ sapMNavNavigating: navigating, [`sapMNavTransition${transitionName}`]: true }" :style="{ height: props.height, width: props.width }">
    <!-- NavContainerRenderer#renderBeforeContent hook used by subclasses such as sap.m.App -->
    <slot name="beforeContent" />
    <NavItem v-for="page in pages" :key="page.id" :active="page.id === currentPage?.id">
      <slot name="page" :page="page" :active="page.id === currentPage?.id" :navigate="to">
        {{ page.title || page.id }}
      </slot>
    </NavItem>
  </div>
  <span v-else :id="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>

<style>
.sapMNav {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.sapMNavItem {
  position: absolute;
  inset: 0;
  overflow: auto;
  outline: none;
}
.sapMNavItemActive {
  z-index: 1;
}
.sapMNavNavigating.sapMNavTransitionfade .sapMNavItemActive {
  animation: sapMNavFadeIn 0.25s ease-out;
}
.sapMNavNavigating.sapMNavTransitionslide .sapMNavItemActive {
  animation: sapMNavSlideIn 0.3s ease-out;
}
.sapMNavNavigating.sapMNavTransitionflip .sapMNavItemActive {
  animation: sapMNavFlipIn 0.35s ease-out;
}
@keyframes sapMNavFadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes sapMNavSlideIn {
  from {
    transform: translateX(2rem);
    opacity: 0.5;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}
@keyframes sapMNavFlipIn {
  from {
    transform: rotateY(12deg);
    opacity: 0;
  }
  to {
    transform: rotateY(0);
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .sapMNavNavigating .sapMNavItemActive {
    animation-duration: 0.01ms;
  }
}
</style>
