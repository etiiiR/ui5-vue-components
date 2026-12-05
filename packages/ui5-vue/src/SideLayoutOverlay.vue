<script setup lang="ts">
import type { SideLayoutOverlayProps } from './sideLayoutOverlay'
import type { Ui5IconTabSelectEvent } from './ui5IconTabHeader'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, nextTick, onBeforeUnmount, useTemplateRef, watch } from 'vue'
import {
  clampOverlaySize,
  overlaySizeFromPointer,
  SIDE_LAYOUT_OVERLAY_DEFAULT_MAX,
  SIDE_LAYOUT_OVERLAY_DEFAULT_MIN,
  SIDE_LAYOUT_OVERLAY_KEYBOARD_STEP,
} from './sideLayoutOverlay'
import Ui5Button from './Ui5Button.vue'
import Ui5IconTabHeader from './Ui5IconTabHeader.vue'
import { sideLayoutMessages } from './ui5SideLayoutMessages'
import Ui5Title from './Ui5Title.vue'
import { useSideLayoutOverlayAnchor } from './useSideLayoutOverlayAnchor'

const props = withDefaults(defineProps<SideLayoutOverlayProps>(), {
  title: undefined,
  anchor: undefined,
  anchorStart: undefined,
  anchorEnd: undefined,
  tabs: undefined,
  tabsLabel: undefined,
  variant: 'panel',
  width: 'min(40%, 36rem)',
  offsetTop: '0px',
  offsetBottom: '0px',
  fixed: false,
  teleportTo: undefined,
  closable: true,
  closeLabel: undefined,
  showHandle: true,
  openLabel: undefined,
  resizable: false,
  resizeLabel: undefined,
  minSize: SIDE_LAYOUT_OVERLAY_DEFAULT_MIN,
  maxSize: SIDE_LAYOUT_OVERLAY_DEFAULT_MAX,
  backdrop: false,
  closeOnEscape: true,
  manageFocus: true,
  stackOrder: 20,
})

const emit = defineEmits<{
  /** The user asked to close the panel (button or Escape). The panel only closes if `open` is updated. */
  close: []
}>()

defineSlots<{
  /** The panel content. With a nested router, put a `RouterView` here. */
  default?: () => unknown
  /** Replaces the tab row / title in the header. */
  header?: () => unknown
  /** Extra actions next to the close button. */
  actions?: () => unknown
  /** Fixed area below the scrolling content. */
  footer?: () => unknown
  /** Replaces the edge handle shown while the panel is closed. */
  handle?: () => unknown
}>()
/** Whether the panel is shown. */
const open = defineModel<boolean>('open', { default: true })
/** Key of the selected tab (see `tabs`). */
const activeTab = defineModel<string | undefined>('activeTab')
/** Panel width in px once the user resized it (see `resizable`); overrides `width`. */
const size = defineModel<number | undefined>('size')

// Texts: the label props win, otherwise the bundle of the current language is used.
const messages = useUi5Messages(sideLayoutMessages)
const labels = computed(() => ({
  tabs: props.tabsLabel ?? messages.value.panelSections,
  close: props.closeLabel ?? messages.value.collapsePanel,
  open: props.openLabel ?? messages.value.openPanel,
  resize: props.resizeLabel ?? messages.value.resizePanel,
}))

const root = useTemplateRef<HTMLElement>('root')
const body = useTemplateRef<HTMLElement>('body')
const container = useTemplateRef<HTMLElement>('container')

// Take the vertical extent from other elements (see the anchor props). Re-measure when the inputs or
// the open state change; scrolling and resizing of the anchors is followed by the composable itself.
const anchoring = useSideLayoutOverlayAnchor({
  container,
  start: () => props.anchorStart ?? props.anchor,
  end: () => props.anchorEnd ?? props.anchor,
  fixed: () => props.fixed,
})
watch(() => [props.anchor, props.anchorStart, props.anchorEnd, props.fixed, props.teleportTo, open.value], anchoring.refresh, { flush: 'post' })

const selectedTab = computed(() => activeTab.value ?? props.tabs?.find(tab => tab.visible !== false)?.key)
function onTabSelect(event: Ui5IconTabSelectEvent) {
  activeTab.value = event.parameters.key
}

function requestClose() {
  emit('close')
  open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.closeOnEscape && open.value && !event.defaultPrevented) {
    event.stopPropagation()
    requestClose()
  }
}

// --- Focus: move into the panel when it opens, return to where it came from when it closes -----
let returnTarget: HTMLElement | null = null
watch(open, async (isOpen, wasOpen) => {
  if (!props.manageFocus || isOpen === wasOpen)
    return
  if (isOpen) {
    returnTarget = document.activeElement instanceof HTMLElement ? document.activeElement : null
    await nextTick()
    root.value?.focus({ preventScroll: true })
    return
  }
  const target = returnTarget
  returnTarget = null
  if (target?.isConnected && root.value?.contains(document.activeElement))
    target.focus({ preventScroll: true })
})

// Scroll back to the top when another tab is shown.
watch(selectedTab, () => {
  body.value?.scrollTo?.({ top: 0 })
})

// --- Resize -------------------------------------------------------------------------------------
const resizeBounds = computed(() => ({ min: props.minSize, max: props.maxSize }))
let stopResize: (() => void) | undefined

function currentSize() {
  return Math.round(root.value?.getBoundingClientRect().width ?? props.minSize)
}

function onResizePointerDown(event: PointerEvent) {
  const panel = root.value
  if (!panel || event.button !== 0)
    return
  event.preventDefault()
  const rtl = getComputedStyle(panel).direction === 'rtl'
  const rect = panel.getBoundingClientRect()
  const edge = rtl ? rect.left : rect.right
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture?.(event.pointerId)
  let latest = currentSize()
  // The width changes on every pointer move. It is written straight to the element so the panel
  // content does not re-render during the drag; the model is committed once on release.
  const onMove = (move: PointerEvent) => {
    latest = overlaySizeFromPointer(move.clientX, edge, resizeBounds.value.min, resizeBounds.value.max, rtl)
    panel.style.setProperty('--slo-width', `${latest}px`)
  }
  const finish = () => {
    stopResize?.()
    size.value = latest
  }
  handle.addEventListener('pointermove', onMove)
  handle.addEventListener('pointerup', finish)
  handle.addEventListener('pointercancel', finish)
  stopResize = () => {
    handle.removeEventListener('pointermove', onMove)
    handle.removeEventListener('pointerup', finish)
    handle.removeEventListener('pointercancel', finish)
    stopResize = undefined
  }
}

function onResizeKeydown(event: KeyboardEvent) {
  const rtl = root.value ? getComputedStyle(root.value).direction === 'rtl' : false
  const grow = rtl ? 'ArrowRight' : 'ArrowLeft'
  const shrink = rtl ? 'ArrowLeft' : 'ArrowRight'
  let next: number | undefined
  if (event.key === grow)
    next = currentSize() + SIDE_LAYOUT_OVERLAY_KEYBOARD_STEP
  else if (event.key === shrink)
    next = currentSize() - SIDE_LAYOUT_OVERLAY_KEYBOARD_STEP
  else if (event.key === 'Home')
    next = resizeBounds.value.min
  else if (event.key === 'End')
    next = resizeBounds.value.max
  if (next === undefined)
    return
  event.preventDefault()
  size.value = clampOverlaySize(next, resizeBounds.value.min, resizeBounds.value.max)
}

onBeforeUnmount(() => stopResize?.())

const rootStyle = computed(() => ({
  '--slo-width': size.value ? `${size.value}px` : props.width,
  '--slo-top': props.offsetTop,
  '--slo-bottom': props.offsetBottom,
  'zIndex': props.stackOrder,
}))
const teleportTarget = computed(() => props.teleportTo ?? 'body')

defineExpose({
  /** Opens the panel. */
  show: () => { open.value = true },
  /** Closes the panel without firing `close`. */
  hide: () => { open.value = false },
  focus: () => root.value?.focus({ preventScroll: true }),
})
</script>

<template>
  <Teleport :to="teleportTarget" :disabled="!teleportTo">
    <div
      ref="container"
      class="slo-container"
      :class="{ 'slo-container--fixed': fixed, 'slo-container--card': variant === 'card' }"
      :style="rootStyle"
    >
      <div v-if="backdrop && open" class="slo__backdrop" aria-hidden="true" @click="requestClose" />
      <aside
        ref="root"
        class="slo"
        :class="{ 'slo--open': open, 'slo--card': variant === 'card' }"
        :aria-label="title"
        :inert="open ? undefined : true"
        tabindex="-1"
        @keydown="onKeydown"
      >
        <div
          v-if="resizable && open"
          class="slo__resizer"
          role="separator"
          aria-orientation="vertical"
          :aria-label="labels.resize"
          :aria-valuemin="minSize"
          :aria-valuemax="maxSize"
          tabindex="0"
          @pointerdown="onResizePointerDown"
          @keydown="onResizeKeydown"
        />
        <header class="slo__header">
          <div class="slo__heading">
            <slot name="header">
              <Ui5IconTabHeader
                v-if="tabs?.length"
                :items="tabs"
                :selected-key="selectedTab"
                mode="Inline"
                background-design="Transparent"
                :aria-texts="{ headerLabel: labels.tabs }"
                @select="onTabSelect"
              />
              <Ui5Title v-else-if="title" class="slo__title" :text="title" level="H2" title-style="H4" />
            </slot>
          </div>
          <div class="slo__actions">
            <slot name="actions" />
            <Ui5Button
              v-if="closable"
              icon="sap-icon://slim-arrow-right"
              :tooltip="labels.close"
              :aria-label="labels.close"
              @press="requestClose"
            />
          </div>
        </header>
        <div ref="body" class="slo__body">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="slo__footer">
          <slot name="footer" />
        </footer>
      </aside>
      <div v-if="showHandle && !open" class="slo__handle">
        <slot name="handle">
          <Ui5Button
            icon="sap-icon://slim-arrow-left"
            :tooltip="labels.open"
            :aria-label="labels.open"
            @press="open = true"
          />
        </slot>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/*
 * Customisation: override these custom properties on the component or a parent.
 *   --slo-background, --slo-header-background, --slo-border-color, --slo-shadow, --slo-radius,
 *   --slo-body-padding, --slo-card-gap, --slo-duration
 */
.slo-container {
  position: absolute;
  /* --slo-anchor-* are set from the anchor elements; --slo-top / --slo-bottom are the extra offsets. */
  inset-block: calc(var(--slo-anchor-top, 0px) + var(--slo-top)) calc(var(--slo-anchor-bottom, 0px) + var(--slo-bottom));
  inset-inline: 0;
  /* The container spans the app region (so percentage widths resolve) but never blocks it:
     only the panel and the handle take pointer events. */
  pointer-events: none;
}

.slo-container--fixed {
  position: fixed;
}

.slo-container--card {
  inset-block: calc(var(--slo-anchor-top, 0px) + var(--slo-top) + var(--slo-card-gap, 0.75rem))
    calc(var(--slo-anchor-bottom, 0px) + var(--slo-bottom) + var(--slo-card-gap, 0.75rem));
  inset-inline: 0 var(--slo-card-gap, 0.75rem);
}

.slo {
  position: absolute;
  inset-block: 0;
  inset-inline-end: 0;
  display: flex;
  flex-direction: column;
  width: var(--slo-width);
  max-width: 100vw;
  color: var(--sapTextColor, #1d2d3e);
  font-family: var(--sapFontFamily, inherit);
  background: var(--slo-background, var(--sapBaseColor, #fff));
  border-inline-start: 1px solid var(--slo-border-color, var(--sapList_BorderColor, #d9d9d9));
  box-shadow: var(--slo-shadow, -4px 0 12px rgb(0 0 0 / 8%));
  outline: none;
  pointer-events: auto;
  visibility: hidden;
  transition:
    transform var(--slo-duration, 220ms) ease,
    visibility 0s linear var(--slo-duration, 220ms);
  transform: translateX(100%);
}

[dir='rtl'] .slo {
  transform: translateX(-100%);
}

.slo--open {
  visibility: visible;
  transition:
    transform var(--slo-duration, 220ms) ease,
    visibility 0s;
  transform: none;
}

.slo--card {
  border: 1px solid var(--slo-border-color, var(--sapList_BorderColor, #d9d9d9));
  border-radius: var(--slo-radius, 0.75rem);
  box-shadow: var(--slo-shadow, 0 8px 24px rgb(0 0 0 / 18%));
}

.slo__header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-height: 3rem;
  padding: 0.5rem 1rem 0;
  background: var(--slo-header-background, transparent);
  border-start-start-radius: inherit;
  border-start-end-radius: inherit;
}

.slo__heading {
  flex: 1;
  min-width: 0;
}

.slo__title {
  font-weight: 700;
}

.slo__actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.25rem;
  padding-block-end: 0.5rem;
}

.slo__body {
  flex: 1;
  min-height: 0;
  padding: var(--slo-body-padding, 1.5rem);
  overflow: hidden auto;
  border-top: 1px solid var(--slo-border-color, var(--sapList_BorderColor, #d9d9d9));
  overscroll-behavior: contain;
}

.slo__footer {
  flex-shrink: 0;
  border-top: 1px solid var(--slo-border-color, var(--sapList_BorderColor, #d9d9d9));
}

.slo__resizer {
  position: absolute;
  inset-block: 0;
  inset-inline-start: -4px;
  z-index: 1;
  width: 8px;
  cursor: col-resize;
  touch-action: none;
}

.slo__resizer:hover,
.slo__resizer:focus-visible,
.slo__resizer:active {
  background: color-mix(in srgb, var(--sapSelectedColor, var(--sapBrandColor, #0070f2)) 35%, transparent);
  outline: none;
}

.slo__backdrop {
  position: fixed;
  inset: 0;
  background: rgb(0 0 0 / 32%);
  pointer-events: auto;
}

.slo__handle {
  position: absolute;
  inset-block-start: 0.5rem;
  inset-inline-end: 0;
  pointer-events: auto;
}

@media (prefers-reduced-motion: reduce) {
  .slo,
  .slo--open {
    transition: none;
  }
}
</style>
