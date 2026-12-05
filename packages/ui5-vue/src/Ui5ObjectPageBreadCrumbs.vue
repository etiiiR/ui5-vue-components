<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5BreadCrumbsLinkInfo } from './ui5ObjectPageBreadCrumbs'
import { cloneVNode, computed, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, useId } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { isUi5PhoneDevice } from './ui5Device'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5BreadCrumbsNavigationIndex, ui5BreadCrumbsOverflowItems } from './ui5ObjectPageBreadCrumbs'
import { getUi5ObjectPageMessage } from './ui5ObjectPageMessages'
import Ui5Select from './Ui5Select.vue'

/**
 * sap.uxap.BreadCrumbs (SAPUI5 1.153 BreadCrumbsRenderer): the links of the default slot (sap.m.Link controls) and the
 * currentLocation slot (a sap.m.Text) as a trail separated by the tube icon. When the trail needs more than two lines
 * (or on a phone) it collapses into the overflow Select: current location first, then the links back to the root.
 */
const props = withDefaults(defineProps<{
  id?: string
  showCurrentLocation?: boolean
}>(), { showCurrentLocation: true })
const slots = defineSlots<{ default?: () => unknown, currentLocation?: () => unknown }>()
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-bread-crumbs-${generatedId}`)
const onPhone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const tubeIconId = computed(() => `${id.value}-tubeIcon`)
const tubeIcon = sapIconRegistry['slim-arrow-right']

function linkNodes(): VNode[] {
  return ui5SlotChildren(slots.default?.()).map((node, index) => node.props?.id ? node : cloneVNode(node, { id: `${id.value}-link-${index}` }))
}
function currentLocationNode(): VNode | undefined {
  const node = ui5SlotChildren(slots.currentLocation?.())[0]
  return node && !node.props?.id ? cloneVNode(node, { id: `${id.value}-currentLocation` }) : node
}
function linkInfo(node: VNode): Ui5BreadCrumbsLinkInfo {
  const p = node.props ?? {}
  return { id: String(p.id), text: String(p.text ?? ''), href: p.href as string | null | undefined, target: p.target as string | null | undefined }
}

/** BreadCrumbs#_getOverflowSelect */
const overflowItems = computed(() => {
  const current = currentLocationNode()
  return ui5BreadCrumbsOverflowItems(linkNodes().map(linkInfo), current ? { id: String(current.props?.id), text: String(current.props?.text ?? '') } : undefined)
})
const linkApis = new Map<string, { firePress?: () => unknown }>()
function linkRef(linkId: string) {
  return (instance: unknown) => {
    if (instance)
      linkApis.set(linkId, instance as { firePress?: () => unknown })
    else
      linkApis.delete(linkId)
  }
}
/** BreadCrumbs#_overflowSelectChangeHandler: fires the link's press and follows its href. */
function onOverflowChange(key: string) {
  const link = linkNodes().map(linkInfo).find(info => info.id === key)
  if (!link)
    return
  linkApis.get(key)?.firePress?.()
  if (link.href) {
    if (link.target)
      window.open(link.href, link.target)
    else
      window.location.href = link.href
  }
}

const root = ref<HTMLElement | null>(null)
const trail = ref<HTMLUListElement | null>(null)
/** The overflow Select replaces the trail (BreadCrumbs#_toggleOverflowMode). */
const overflow = ref(false)
let containerMaxHeight = 32
let resizeObserver: ResizeObserver | undefined

/** BreadCrumbs#_shouldOverflow: the trail rendered invisibly wraps beyond two lines. */
function shouldOverflow() {
  const ul = trail.value
  if (!ul)
    return false
  // Measurement only: the classes are restored before the next render.
  if (overflow.value)
    ul.classList.remove('sapUiHidden')
  ul.classList.add('sapUxAPInvisible')
  const result = ul.offsetHeight > containerMaxHeight
  ul.classList.remove('sapUxAPInvisible')
  if (overflow.value)
    ul.classList.add('sapUiHidden')
  return result
}
function onResize() {
  const value = shouldOverflow()
  if (value !== overflow.value)
    overflow.value = value
}

/** sap.ui.core.delegate.ItemNavigation over the links and the current location (BreadCrumbs#_configureKeyboardHandling). */
const focusIndex = ref(0)
function navigationItems(): HTMLElement[] {
  return Array.from(trail.value?.children ?? []).map(li => li.firstElementChild).filter((element): element is HTMLElement => element instanceof HTMLElement)
}
function applyTabindex() {
  if (onPhone || !trail.value)
    return
  const items = navigationItems()
  items.forEach((item, index) => item.setAttribute('tabindex', index === Math.min(focusIndex.value, items.length - 1) ? '0' : '-1'))
}
function onFocusIn(event: FocusEvent) {
  const index = navigationItems().indexOf(event.target as HTMLElement)
  if (index >= 0 && index !== focusIndex.value) {
    focusIndex.value = index
    applyTabindex()
  }
}
function onKeydown(event: KeyboardEvent) {
  const items = navigationItems()
  const current = items.indexOf(event.target as HTMLElement)
  if (current < 0)
    return
  const rtl = getComputedStyle(trail.value!).direction === 'rtl'
  const next = ui5BreadCrumbsNavigationIndex(event.key, current, items.length, rtl)
  if (next === undefined)
    return
  event.preventDefault()
  items[next]?.focus()
}

onMounted(async () => {
  if (onPhone)
    return
  containerMaxHeight = (Number.parseInt(getComputedStyle(document.body).fontSize) || 16) * 2
  applyTabindex()
  // BreadCrumbs#_handleInitialModeSelection
  if ((root.value?.offsetHeight ?? 0) > containerMaxHeight) {
    overflow.value = true
    await nextTick()
  }
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    // sap.ui.core.ResizeHandler reports changes only: skip the ResizeObserver's initial notification.
    let initial = true
    resizeObserver = new ResizeObserver(() => {
      if (initial)
        initial = false
      else
        onResize()
    })
    resizeObserver.observe(root.value)
  }
})
onUpdated(applyTabindex)
onBeforeUnmount(() => resizeObserver?.disconnect())

defineExpose({
  getId: () => id.value,
  getShowCurrentLocation: () => props.showCurrentLocation,
})
</script>

<template>
  <div
    :id="id"
    ref="root"
    :data-sap-ui="id"
    class="sapUxAPBreadCrumbs"
    :class="{ sapUxAPFullWidth: overflow }"
    role="navigation"
    :aria-labelledby="`${id}-label`"
  >
    <div :id="`${id}-select`" :class="{ sapUiHidden: !overflow && !onPhone }">
      <span class="sapUxAPBreadCrumbsDots">...</span>
      <span :id="tubeIconId" :data-sap-ui="tubeIconId" role="presentation" aria-hidden="true" :data-sap-ui-icon-content="tubeIcon?.content" class="sapUiIcon sapUiIconMirrorInRTL sapUxAPTubeIcon" style="font-family: 'SAP-icons'; font-size: 1rem; color: rgb(191, 191, 191);" />
      <Ui5Select :id="`${id}-overflowSelect`" :items="overflowItems" auto-adjust-width @change="onOverflowChange" />
    </div>
    <ul v-if="!onPhone" :id="`${id}-breadcrumbs`" ref="trail" :class="{ sapUiHidden: overflow }" tabindex="-1" @keydown="onKeydown" @focusin="onFocusIn">
      <li v-for="node in linkNodes()" :key="String(node.props?.id)">
        <component :is="cloneVNode(node, { ref: linkRef(String(node.props?.id)) }, true)" />
        <span :id="tubeIconId" :data-sap-ui="tubeIconId" role="presentation" aria-hidden="true" :data-sap-ui-icon-content="tubeIcon?.content" class="sapUiIcon sapUiIconMirrorInRTL sapUxAPTubeIcon" style="font-family: 'SAP-icons'; font-size: 1rem; color: rgb(191, 191, 191);" />
      </li>
      <li v-if="showCurrentLocation">
        <component :is="currentLocationNode()" />
      </li>
    </ul>
    <Teleport to="body">
      <span :id="`${id}-label`" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5ObjectPageMessage('BREADCRUMB_TRAIL_LABEL') }}</span>
    </Teleport>
  </div>
</template>
