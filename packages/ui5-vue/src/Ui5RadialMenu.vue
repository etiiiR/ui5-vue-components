<script setup lang="ts">
import type { Ui5RadialMenuItem, Ui5RadialMenuPoint, Ui5RadialMenuProps, Ui5RadialMenuPublicApi, Ui5RadialMenuSelectEvent } from './ui5RadialMenu'
import { computed, nextTick, ref, shallowRef, useId, useTemplateRef, watch } from 'vue'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5PopupNextZIndex } from './ui5PopupZIndex'
import { getUi5RadialSector } from './ui5RadialMenu'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5RadialMenuProps>(), {
  label: 'Quick actions',
  triggerLabel: 'Quick actions',
  backLabel: 'Back',
  closeLabel: 'Close',
  density: 'Inherit',
})

const emit = defineEmits<{ select: [event: Ui5RadialMenuSelectEvent] }>()

defineSlots<{ trigger?: (scope: { triggerProps: TriggerBindings, openContextMenu: (event: MouseEvent) => void }) => unknown }>()

interface TriggerBindings {
  'aria-haspopup': 'menu'
  'aria-expanded': boolean
  'aria-controls': string | undefined
  'onClick': (event: MouseEvent) => void
  'onContextmenu': (event: MouseEvent) => void
  'onKeydown': (event: KeyboardEvent) => void
  'onPointerdown': (event: PointerEvent) => void
}

const margin = 12
const menuId = `ui5-radial-menu-${useId()}`
const popup = useTemplateRef<HTMLElement>('popup')
const origin = shallowRef<Ui5RadialMenuPoint | null>(null)
const opener = shallowRef<HTMLElement | null>(null)
const position = shallowRef({ x: 0, y: 0 })
const viewport = shallowRef({ width: 0, height: 0 })
const inheritedCompact = ref(false)
const zIndex = ref(0)
const path = shallowRef<string[]>([])
const activeId = ref<string>()
const hoveredId = ref<string>()

const level = computed(() => {
  const branch: Ui5RadialMenuItem[] = []
  let items = props.items
  for (const id of path.value) {
    const parent = items.find(item => item.id === id && !item.disabled && item.children?.length)
    if (!parent?.children)
      break
    branch.push(parent)
    items = parent.children
  }
  return { branch, items }
})
const currentItems = computed(() => level.value.items)
const currentParent = computed(() => level.value.branch.at(-1))
const currentLabel = computed(() => currentParent.value?.label ?? props.label)
const highlighted = computed(() => currentItems.value.find(item => item.id === (hoveredId.value ?? activeId.value)))
const compact = computed(() => props.density === 'Compact' || (props.density === 'Inherit' && inheritedCompact.value))
const sizes = computed(() => compact.value
  ? { wheel: 288, minimum: 248, list: 248 }
  : { wheel: 360, minimum: 296, list: 288 })
const diameter = computed(() => Math.max(0, Math.min(sizes.value.wheel, viewport.value.width - 2 * margin, viewport.value.height - 2 * margin)))
const listMode = computed(() => diameter.value < sizes.value.minimum || currentItems.value.length > 8)
const popupStyle = computed(() => ({
  left: `${position.value.x}px`,
  top: `${position.value.y}px`,
  width: `${listMode.value ? Math.min(sizes.value.list, viewport.value.width - 2 * margin) : diameter.value}px`,
  maxHeight: listMode.value ? `${viewport.value.height - 2 * margin}px` : undefined,
  zIndex: zIndex.value,
}))

const entries = computed(() => currentItems.value.map((item, index) => {
  const icon = item.icon ? sapIconRegistry[item.icon.replace(/^sap-icon:\/\//, '')] : undefined
  const sector = listMode.value ? undefined : getUi5RadialSector(index, currentItems.value.length)
  return {
    item,
    icon,
    style: sector
      ? {
          'clipPath': sector.clipPath,
          '--item-x': `${sector.label.x}%`,
          '--item-y': `${sector.label.y}%`,
        }
      : undefined,
  }
}))

const triggerProps = computed<TriggerBindings>(() => ({
  'aria-haspopup': 'menu',
  'aria-expanded': Boolean(origin.value),
  'aria-controls': origin.value ? menuId : undefined,
  'onClick': onTriggerClick,
  'onContextmenu': openContextMenu,
  'onKeydown': onTriggerKeydown,
  'onPointerdown': onTriggerPointerdown,
}))

function updateViewport() {
  viewport.value = {
    width: document.documentElement.clientWidth || window.innerWidth,
    height: document.documentElement.clientHeight || window.innerHeight,
  }
}

function fitPopup() {
  const point = origin.value
  const element = popup.value
  if (!point || !element)
    return
  const { width, height } = viewport.value
  const halfWidth = element.offsetWidth / 2
  const halfHeight = element.offsetHeight / 2
  position.value = {
    x: Math.min(Math.max(point.x, halfWidth + margin), width - halfWidth - margin),
    y: Math.min(Math.max(point.y, halfHeight + margin), height - halfHeight - margin),
  }
}

function focusActiveItem() {
  const index = currentItems.value.findIndex(item => item.id === activeId.value)
  popup.value?.querySelectorAll<HTMLElement>('[role="menuitem"]')[index]?.focus({ preventScroll: !listMode.value })
}

function focusAfterRender() {
  void nextTick(() => {
    fitPopup()
    focusActiveItem()
  })
}

function openAt(point: Ui5RadialMenuPoint, anchor?: HTMLElement, source = anchor) {
  if (!props.items.length || !Number.isFinite(point.x) || !Number.isFinite(point.y))
    return
  const previousFocus = document.activeElement
  opener.value = anchor ?? (previousFocus instanceof HTMLElement && !popup.value?.contains(previousFocus) ? previousFocus : opener.value)
  const scope = (source ?? opener.value ?? document.body).closest('.sapUiSizeCozy, .sapUiSizeCompact, .sapUiSizeCondensed')
  inheritedCompact.value = Boolean(scope?.matches('.sapUiSizeCompact, .sapUiSizeCondensed'))
  updateViewport()
  path.value = []
  hoveredId.value = undefined
  activeId.value = props.items[0]?.id
  position.value = point
  origin.value = point
  zIndex.value = getUi5PopupNextZIndex()
  focusAfterRender()
}

function openBy(anchor: HTMLElement) {
  const rect = anchor.getBoundingClientRect()
  openAt({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, anchor)
}

function openContextMenu(event: MouseEvent) {
  if (event.defaultPrevented || !props.items.length)
    return
  event.preventDefault()
  const target = event.currentTarget instanceof HTMLElement ? event.currentTarget : undefined
  if (event.button !== 2 && event.clientX === 0 && event.clientY === 0 && target) {
    openBy(target)
    return
  }
  const anchor = target && (target.tabIndex >= 0 || target.hasAttribute('tabindex')) ? target : undefined
  openAt({ x: event.clientX, y: event.clientY }, anchor, target)
}

function close(restoreFocus = true) {
  if (!origin.value)
    return
  const anchor = opener.value
  origin.value = null
  opener.value = null
  if (restoreFocus && anchor?.isConnected)
    anchor.focus({ preventScroll: true })
}

function onTriggerClick(event: MouseEvent) {
  if (!(event.currentTarget instanceof HTMLElement) || event.defaultPrevented)
    return
  if (origin.value && opener.value === event.currentTarget) {
    close()
    return
  }
  if (event.detail > 0)
    openAt({ x: event.clientX, y: event.clientY }, event.currentTarget)
  else
    openBy(event.currentTarget)
}

function onTriggerKeydown(event: KeyboardEvent) {
  const isOpenKey = event.key === 'ArrowDown' || event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')
  if (!event.defaultPrevented && isOpenKey && props.items.length && event.currentTarget instanceof HTMLElement) {
    event.preventDefault()
    event.stopPropagation()
    openBy(event.currentTarget)
  }
}

function onTriggerPointerdown(event: PointerEvent) {
  if (event.button === 0 && origin.value && opener.value === event.currentTarget)
    event.preventDefault()
}

function goBackOrClose() {
  const parent = currentParent.value
  if (!parent) {
    close()
    return
  }
  const previous = level.value.branch.slice(0, -1)
  path.value = previous.map(item => item.id)
  hoveredId.value = undefined
  activeId.value = parent.id
  focusAfterRender()
}

function selectItem(item: Ui5RadialMenuItem) {
  if (item.disabled)
    return
  const ids = [...level.value.branch.map(parent => parent.id), item.id]
  if (item.children?.length) {
    path.value = ids
    hoveredId.value = undefined
    activeId.value = item.children[0]?.id
    focusAfterRender()
    return
  }
  close()
  emit('select', { item, path: ids })
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Tab') {
    close()
    return
  }
  if (event.key === 'Escape' || (event.key === 'Backspace' && currentParent.value)) {
    event.preventDefault()
    event.stopPropagation()
    goBackOrClose()
    return
  }
  const items = currentItems.value
  const index = items.findIndex(item => item.id === activeId.value)
  let nextIndex: number
  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      nextIndex = (index + 1) % items.length
      break
    case 'ArrowLeft':
    case 'ArrowUp':
      nextIndex = (index + items.length - 1) % items.length
      break
    case 'Home':
      nextIndex = 0
      break
    case 'End':
      nextIndex = items.length - 1
      break
    default:
      return
  }
  event.preventDefault()
  event.stopPropagation()
  hoveredId.value = undefined
  activeId.value = items[nextIndex]?.id
  focusActiveItem()
}

function onOutsidePress(event: PointerEvent) {
  if (!origin.value || !(event.target instanceof Node) || popup.value?.contains(event.target))
    return
  const anchor = opener.value
  if (anchor?.getAttribute('aria-controls') !== menuId || !anchor.contains(event.target))
    close(false)
}

function onFocusout(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && !popup.value?.contains(event.relatedTarget))
    close(false)
}

watch([viewport, currentItems, sizes], () => {
  if (!origin.value)
    return
  if (!currentItems.value.length) {
    close()
    return
  }
  fitPopup()
  if (!currentItems.value.some(item => item.id === activeId.value)) {
    hoveredId.value = undefined
    activeId.value = currentItems.value[0]?.id
    focusActiveItem()
  }
}, { flush: 'post' })

watch(origin, (point, _, onCleanup) => {
  if (!point)
    return
  document.addEventListener('pointerdown', onOutsidePress, true)
  window.addEventListener('resize', updateViewport)
  onCleanup(() => {
    document.removeEventListener('pointerdown', onOutsidePress, true)
    window.removeEventListener('resize', updateViewport)
  })
})

defineExpose<Ui5RadialMenuPublicApi>({ openAt, openBy, openContextMenu, close: () => close() })
</script>

<template>
  <slot name="trigger" :trigger-props="triggerProps" :open-context-menu="openContextMenu">
    <button v-bind="triggerProps" type="button" class="sapMBtnBase sapMBtn" :disabled="!items.length">
      <span class="sapMBtnInner sapMBtnHoverable sapMBtnDefault sapMBtnText">
        <span class="sapMBtnContent">{{ triggerLabel }}</span>
      </span>
    </button>
  </slot>

  <Teleport to="body">
    <div
      v-if="origin"
      ref="popup"
      v-bind="$attrs"
      class="ui5-radial-menu"
      :class="{ 'ui5-radial-menu--list': listMode, 'ui5-radial-menu--compact': compact }"
      :style="popupStyle"
      @focusout="onFocusout"
      @keydown="onKeydown"
      @contextmenu.prevent
    >
      <button
        type="button"
        tabindex="-1"
        class="ui5-radial-menu__center"
        :aria-label="currentParent ? backLabel : closeLabel"
        @click="goBackOrClose"
      >
        <span class="ui5-radial-menu__current">{{ listMode ? currentLabel : highlighted?.label ?? currentLabel }}</span>
        <span class="ui5-radial-menu__dismiss">{{ currentParent ? backLabel : closeLabel }}</span>
      </button>
      <div :id="menuId" class="ui5-radial-menu__items" role="menu" :aria-label="currentLabel">
        <button
          v-for="({ item, icon, style }) in entries"
          :key="item.id"
          type="button"
          role="menuitem"
          class="ui5-radial-menu__item"
          :class="{ 'ui5-radial-menu__item--highlighted': item.id === highlighted?.id }"
          :style="style"
          :tabindex="activeId === item.id ? 0 : -1"
          :aria-disabled="item.disabled || undefined"
          :aria-haspopup="item.children?.length ? 'menu' : undefined"
          :aria-label="item.label"
          @focus="activeId = item.id"
          @pointerenter="hoveredId = item.id"
          @pointerleave="hoveredId = undefined"
          @click="selectItem(item)"
        >
          <span class="ui5-radial-menu__item-content">
            <span
              v-if="icon"
              class="sapUiIcon ui5-radial-menu__icon"
              :class="{ sapUiIconMirrorInRTL: !icon.suppressMirroring }"
              :data-sap-ui-icon-content="icon.content"
              aria-hidden="true"
            />
            <span class="ui5-radial-menu__label">{{ item.label }}</span>
            <span v-if="item.children?.length" class="ui5-radial-menu__chevron" aria-hidden="true" />
          </span>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.ui5-radial-menu {
  --radial-surface: var(--sapGroup_ContentBackground, #fff);
  --radial-ring: var(--sapList_Background, #fff);
  --radial-item: color-mix(in srgb, var(--sapList_BorderColor, #d9d9d9) 22%, var(--radial-ring));
  --radial-accent: var(--sapHighlightColor, #0070f2);
  --radial-border: var(--sapContent_ForegroundBorderColor, #a7b3c0);
  position: fixed;
  isolation: isolate;
  transform: translate(-50%, -50%);
  aspect-ratio: 1;
  box-sizing: border-box;
  color: var(--sapTextColor, #18263a);
  font-family: var(--sapFontFamily, sans-serif);
  pointer-events: none;
  animation: ui5-radial-menu-enter 140ms ease-out;
}

.ui5-radial-menu:not(.ui5-radial-menu--list)::before {
  position: absolute;
  inset: 0;
  border: 1px solid var(--radial-border);
  border-radius: 50%;
  background: var(--radial-surface);
  box-shadow: var(--sapContent_Shadow2, 0 10px 30px #172b4140);
  pointer-events: auto;
  content: '';
}

.ui5-radial-menu__center,
.ui5-radial-menu__item {
  box-sizing: border-box;
  border: 0;
  padding: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.ui5-radial-menu__center {
  position: absolute;
  z-index: 1;
  inset: 28%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 7px;
  padding: 10%;
  border-radius: 50%;
  background: color-mix(in srgb, var(--sapPageHeader_Background, var(--radial-surface)) 95%, var(--radial-accent));
  box-shadow: inset 0 0 0 1px var(--radial-border);
  text-align: center;
  pointer-events: auto;
}

.ui5-radial-menu__center:is(:hover, :focus-visible) {
  background: var(--sapList_Hover_Background, #eff4fa);
}

.ui5-radial-menu__current {
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: 0.9375rem;
  font-weight: 700;
  line-height: 1.18;
}

.ui5-radial-menu__dismiss {
  color: var(--sapContent_LabelColor, #536273);
  font-size: 0.75rem;
  line-height: 1.15;
}

.ui5-radial-menu__items {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.ui5-radial-menu__item {
  position: absolute;
  inset: 0;
  pointer-events: auto;
  background: var(--radial-item);
}

.ui5-radial-menu__item--highlighted {
  background: var(--sapList_SelectionBackgroundColor, #deefff);
  color: color-mix(in srgb, var(--sapLinkColor, #0064d9) 72%, var(--sapTextColor, #18263a));
}

.ui5-radial-menu__item[aria-disabled='true'] {
  cursor: default;
}

.ui5-radial-menu__item[aria-disabled='true'] .ui5-radial-menu__item-content {
  opacity: var(--sapContent_DisabledOpacity, 0.5);
}

.ui5-radial-menu__item-content {
  position: absolute;
  left: var(--item-x);
  top: var(--item-y);
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  gap: 5px;
  width: 23%;
  padding: 3px 2px;
  border-radius: 5px;
  pointer-events: none;
}

.ui5-radial-menu__item:focus-visible .ui5-radial-menu__item-content {
  outline: 1px dashed var(--sapContent_FocusColor, #0057d2);
  outline-offset: 1px;
}

.ui5-radial-menu__icon {
  display: block;
  font-family: SAP-icons;
  font-size: 1.2rem;
  line-height: 1;
}

.ui5-radial-menu__label {
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.15;
  text-align: center;
}

.ui5-radial-menu__chevron {
  position: absolute;
  top: 9px;
  inset-inline-end: 7px;
  width: 5px;
  height: 5px;
  border-block-start: 1px solid currentColor;
  border-inline-end: 1px solid currentColor;
  transform: rotate(45deg);
}

.ui5-radial-menu__chevron:dir(rtl) {
  transform: rotate(-45deg);
}

.ui5-radial-menu--list {
  aspect-ratio: auto;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 4px;
  border: 1px solid var(--radial-border);
  border-radius: 0.75rem;
  background: var(--radial-surface);
  box-shadow: var(--sapContent_Shadow2, 0 10px 30px #172b4140);
  pointer-events: auto;
}

.ui5-radial-menu--list .ui5-radial-menu__center,
.ui5-radial-menu--list .ui5-radial-menu__items,
.ui5-radial-menu--list .ui5-radial-menu__item,
.ui5-radial-menu--list .ui5-radial-menu__item-content {
  position: static;
  transform: none;
  width: 100%;
}

.ui5-radial-menu--list .ui5-radial-menu__center {
  flex-direction: row;
  justify-content: space-between;
  gap: 8px;
  padding: 10px;
  border-radius: 0.5rem;
  box-shadow: none;
  text-align: start;
}

.ui5-radial-menu--list .ui5-radial-menu__items {
  display: grid;
  gap: 2px;
  padding-block-start: 4px;
}

.ui5-radial-menu--list .ui5-radial-menu__item {
  position: relative;
  min-height: 38px;
  border-radius: 0.5rem;
}

.ui5-radial-menu--list .ui5-radial-menu__item-content {
  flex-direction: row;
  gap: 10px;
  padding: 7px 24px 7px 10px;
}

.ui5-radial-menu--list .ui5-radial-menu__label {
  font-size: 0.875rem;
  text-align: start;
}

.ui5-radial-menu--list .ui5-radial-menu__chevron {
  top: calc(50% - 3px);
  inset-inline-end: 12px;
}

.ui5-radial-menu--compact .ui5-radial-menu__center {
  gap: 4px;
}

.ui5-radial-menu--compact .ui5-radial-menu__current {
  font-size: 0.8125rem;
}

.ui5-radial-menu--compact .ui5-radial-menu__dismiss {
  font-size: 0.6875rem;
}

.ui5-radial-menu--compact .ui5-radial-menu__item-content {
  gap: 3px;
}

.ui5-radial-menu--compact .ui5-radial-menu__icon {
  font-size: 1rem;
}

.ui5-radial-menu--compact .ui5-radial-menu__label {
  font-size: 0.65625rem;
}

.ui5-radial-menu--compact.ui5-radial-menu--list .ui5-radial-menu__center {
  padding: 7px 9px;
}

.ui5-radial-menu--compact.ui5-radial-menu--list .ui5-radial-menu__item {
  min-height: 30px;
}

.ui5-radial-menu--compact.ui5-radial-menu--list .ui5-radial-menu__item-content {
  gap: 8px;
  padding-block: 5px;
}

.ui5-radial-menu--compact.ui5-radial-menu--list .ui5-radial-menu__label {
  font-size: 0.8125rem;
}

@keyframes ui5-radial-menu-enter {
  from {
    opacity: 0;
    scale: 0.94;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui5-radial-menu {
    animation: none;
  }
}

@media (forced-colors: active) {
  .ui5-radial-menu__item--highlighted {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}
</style>
