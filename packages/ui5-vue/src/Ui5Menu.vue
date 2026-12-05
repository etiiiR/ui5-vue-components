<script setup lang="ts">
import type { Ui5MenuCloseEvent, Ui5MenuEvent, Ui5MenuProps, Ui5MenuPublicApi } from './ui5Menu'
import type { Ui5MenuItemPressEvent, Ui5MenuItemPublicApi, Ui5MenuItemSettings } from './ui5MenuItem'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { registerUi5MenuInstance } from './ui5Menu'
import Ui5MenuItem from './Ui5MenuItem.vue'
import { ui5MenuMetadata } from './ui5MenuMetadata'
import { ui5StandaloneMessages } from './ui5StandaloneMessages'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5MenuProps>(), {
  id: undefined,
  title: null,
  items: () => [],
  open: false,
  keepOpenOnSelect: false,
})

const emit = defineEmits<{
  'update:title': [value: string]
  'update:items': [value: Ui5MenuItemSettings[]]
  'update:open': [value: boolean]
  'itemSelected': [event: Ui5MenuEvent<'itemSelected', { item: Ui5MenuItemPublicApi }>]
  'closed': [event: Ui5MenuEvent<'closed'>]
  'open': [event: Ui5MenuEvent<'open'>]
  'beforeClose': [event: Ui5MenuCloseEvent]
}>()

const messages = useUi5Messages(ui5StandaloneMessages)

const uid = useId()
const menuRef = ref<HTMLElement | null>(null)
const activeIndex = ref(-1)
const visible = ref(props.open)
const currentTitle = ref(props.title ?? '')
const currentItems = shallowRef([...props.items])
const position = ref({ left: 0, top: 0 })
const isPhone = ref(typeof window !== 'undefined' && window.innerWidth < 600)
const opener = shallowRef<HTMLElement | null>(null)
const contextPoint = shallowRef<{ x: number, y: number } | null>(null)
const menuId = computed(() => `${props.id || `ui5-menu-${uid}`}-rp`)
const controlId = computed(() => props.id || `ui5-menu-${uid}`)
const visibleItems = computed(() => currentItems.value.map((item, index) => ({ item, index })).filter(({ item }) => item.visible !== false))
const hasAnyIcon = computed(() => visibleItems.value.some(({ item }) => Boolean(item.icon)))
const enabledItemIndexes = computed(() => currentItems.value.flatMap((item, index) => item.visible !== false && item.enabled !== false ? [index] : []))
let api!: Ui5MenuPublicApi
let unregisterMenuInstance = () => {}

watch(() => props.open, value => value ? openMenu() : closeMenu())
watch(() => props.title, value => currentTitle.value = value ?? '')
watch(() => props.items, value => currentItems.value = [...value])
watch(visible, (value, previous) => {
  if (value === previous)
    return
  emit('update:open', value)
  if (value) {
    emit('open', makeEvent('open', {}))
    nextTick(() => {
      updatePosition()
      focusActiveItem()
    })
  }
  else {
    emit('closed', makeEvent('closed', {}))
    if (opener.value?.isConnected)
      opener.value.focus()
  }
}, { flush: 'post' })

function makeEvent<TName extends string, TParameters extends Record<string, unknown>>(type: TName, parameters: TParameters): Ui5MenuEvent<TName, TParameters> {
  const immutableParameters = Object.freeze({ ...parameters })
  return {
    type,
    target: api,
    parameters: immutableParameters,
    getId: () => type,
    getSource: () => api,
    getParameter: name => immutableParameters[name],
    getParameters: () => immutableParameters,
  }
}

function setItems(value: Ui5MenuItemSettings[]) {
  currentItems.value = [...value]
  emit('update:items', currentItems.value)
  return api
}

function addItem(value: Ui5MenuItemSettings) {
  return setItems([...currentItems.value, value])
}

function insertItem(value: Ui5MenuItemSettings, index: number) {
  const next = [...currentItems.value]
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index))), 0, value)
  return setItems(next)
}

function removeItem(value: Ui5MenuItemSettings | number) {
  const index = typeof value === 'number' ? Math.trunc(value) : currentItems.value.indexOf(value)
  if (index < 0 || index >= currentItems.value.length)
    return null
  const next = [...currentItems.value]
  const [removed] = next.splice(index, 1)
  setItems(next)
  return removed ?? null
}

function removeAllItems() {
  const removed = [...currentItems.value]
  setItems([])
  return removed
}

function resolveOpener(target?: HTMLElement | { getDomRef: () => HTMLElement | null } | null) {
  if (!target)
    return null
  return target instanceof HTMLElement ? target : target.getDomRef()
}

function updatePosition() {
  if (typeof window === 'undefined')
    return
  isPhone.value = window.innerWidth < 600
  const margin = 8
  const menu = menuRef.value
  const width = menu?.offsetWidth || 240
  const height = menu?.offsetHeight || Math.min(visibleItems.value.length * 44, window.innerHeight - 2 * margin)
  if (contextPoint.value) {
    position.value = {
      left: Math.max(margin, Math.min(contextPoint.value.x, window.innerWidth - width - margin)),
      top: Math.max(margin, Math.min(contextPoint.value.y, window.innerHeight - height - margin)),
    }
    return
  }
  const rect = opener.value?.getBoundingClientRect()
  if (!rect) {
    position.value = { left: margin, top: margin }
    return
  }
  const rtl = opener.value ? getComputedStyle(opener.value).direction === 'rtl' : false
  const left = rtl ? rect.right - width : rect.left
  const top = rect.bottom + 1
  position.value = {
    left: Math.max(margin, Math.min(left, window.innerWidth - width - margin)),
    top: top + height > window.innerHeight - margin ? Math.max(margin, rect.top - height - 1) : top,
  }
}

function focusActiveItem() {
  const items = menuRef.value?.querySelectorAll<HTMLElement>('.sapMMenuItem')
  if (!items?.length || !enabledItemIndexes.value.length)
    return
  activeIndex.value = Math.max(0, Math.min(activeIndex.value, enabledItemIndexes.value.length - 1))
  const targetIndex = enabledItemIndexes.value[activeIndex.value]
  items.forEach((item, index) => item.tabIndex = index === targetIndex ? 0 : -1)
  items[targetIndex ?? 0]?.focus()
}

function openMenu() {
  if (visible.value)
    return api
  activeIndex.value = 0
  updatePosition()
  visible.value = true
  return api
}

function openBy(target?: HTMLElement | { getDomRef: () => HTMLElement | null } | null) {
  opener.value = resolveOpener(target) ?? document.body
  contextPoint.value = null
  return openMenu()
}

function openAsContextMenu(event: MouseEvent | KeyboardEvent | { clientX?: number, clientY?: number, offsetX?: number, offsetY?: number }, target?: HTMLElement | { getDomRef: () => HTMLElement | null } | null) {
  const eventTarget = 'target' in event ? event.target : null
  opener.value = resolveOpener(target) ?? (eventTarget instanceof HTMLElement ? eventTarget : document.body)
  const rect = (opener.value ?? document.body).getBoundingClientRect()
  const pointEvent = event as MouseEvent
  const pointX = pointEvent.clientX || pointEvent.offsetX
  const pointY = pointEvent.clientY || pointEvent.offsetY
  contextPoint.value = pointX || pointY ? { x: pointX ?? 0, y: pointY ?? 0 } : { x: rect.left, y: rect.bottom }
  activeIndex.value = 0
  return openMenu()
}

function closeMenu(item?: Ui5MenuItemPublicApi) {
  if (!visible.value)
    return api
  let prevented = false
  const parameters = item ? { item } : {}
  const closeEvent: Ui5MenuCloseEvent = {
    ...makeEvent('beforeClose', parameters),
    preventDefault: () => prevented = true,
    isDefaultPrevented: () => prevented,
  }
  emit('beforeClose', closeEvent)
  if (!prevented)
    visible.value = false
  return api
}

function onItemPress(event: Ui5MenuItemPressEvent) {
  const item = event.getSource()
  emit('itemSelected', makeEvent('itemSelected', { item }))
  if (!props.keepOpenOnSelect)
    closeMenu(item)
}

function onKeydown(event: KeyboardEvent) {
  const items = enabledItemIndexes.value
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeMenu()
  }
  else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const delta = event.key === 'ArrowDown' ? 1 : -1
    activeIndex.value = items.length ? (activeIndex.value + delta + items.length) % items.length : -1
    focusActiveItem()
  }
  else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    activeIndex.value = event.key === 'Home' ? 0 : items.length - 1
    focusActiveItem()
  }
  else if (event.key === 'Tab') {
    closeMenu()
  }
}

function onDocumentPointerDown(event: PointerEvent) {
  if (visible.value && !menuRef.value?.contains(event.target as Node) && !opener.value?.contains(event.target as Node))
    closeMenu()
}

function attachListeners() {
  document.addEventListener('pointerdown', onDocumentPointerDown, true)
  window.addEventListener('resize', updatePosition)
  window.addEventListener('scroll', updatePosition, true)
}

function detachListeners() {
  document.removeEventListener('pointerdown', onDocumentPointerDown, true)
  window.removeEventListener('resize', updatePosition)
  window.removeEventListener('scroll', updatePosition, true)
}

watch(visible, value => value ? attachListeners() : detachListeners())
onBeforeUnmount(detachListeners)
onBeforeUnmount(() => unregisterMenuInstance())
onMounted(() => {
  unregisterMenuInstance = registerUi5MenuInstance(api)
  if (visible.value) {
    attachListeners()
    emit('open', makeEvent('open', {}))
    nextTick(() => {
      updatePosition()
      focusActiveItem()
    })
  }
})

function setTitle(value: string | null) {
  currentTitle.value = value ?? ''
  emit('update:title', currentTitle.value)
  return api
}

function getSelectedItems() {
  return currentItems.value.filter(item => item.selected && item.visible !== false)
}

api = {
  getId: () => controlId.value,
  getDomRef: () => menuRef.value,
  getDomRefId: () => menuRef.value?.id ?? '',
  getTitle: () => currentTitle.value,
  setTitle,
  getItems: () => currentItems.value,
  setItems,
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  indexOfItem: value => currentItems.value.indexOf(value),
  getSelectedItems,
  openBy,
  openAsContextMenu,
  close: closeMenu,
  isOpen: () => visible.value,
  getProperty: () => currentTitle.value,
  setProperty: (_name, value) => setTitle(value),
  getAggregation: () => currentItems.value,
  getMetadata: () => ui5MenuMetadata,
  isA: name => ui5MenuMetadata.isA(name),
  toString: () => `Element sap.m.Menu#${controlId.value}`,
}

defineExpose(withUi5ControlBase(api, ui5MenuMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      :id="menuId"
      ref="menuRef"
      class="sapMPopover sapMPopoverWithoutBar sapMMenu"
      :class="{ sapMDialog: isPhone, sapMDialogOpen: isPhone }"
      :style="isPhone ? undefined : { left: `${position.left}px`, top: `${position.top}px` }"
      :role="isPhone ? 'dialog' : 'menu'"
      tabindex="-1"
      :aria-label="currentTitle || messages.menuRole"
      @keydown="onKeydown"
    >
      <header v-if="isPhone" class="sapMMenuHeader">
        <span class="sapMMenuTitle">{{ currentTitle }}</span>
        <button type="button" class="sapMMenuCloseButton" @click="closeMenu()">
          {{ messages.menuClose }}
        </button>
      </header>
      <div class="sapMPopoverCont">
        <ul class="sapMMenuList" :class="{ sapMMenuNoIcons: !hasAnyIcon }">
          <Ui5MenuItem
            v-for="(item, index) in currentItems"
            :id="item.id || `${controlId}-item-${index}`"
            :key="item.id || item.key || index"
            :tab-index="enabledItemIndexes[activeIndex] === index ? 0 : -1"
            :text="item.text"
            :icon="item.icon"
            :enabled="item.enabled"
            :visible="item.visible"
            :selected="item.selected"
            :shortcut-text="item.shortcutText"
            :starts-section="item.startsSection"
            :text-direction="item.textDirection"
            :item-key="item.key"
            :items="item.items"
            :tooltip="item.tooltip"
            @press="onItemPress"
          />
        </ul>
      </div>
    </div>
  </Teleport>
</template>

<style>
.sapMMenu.sapMPopover {
  position: fixed;
  z-index: 10000;
  width: max-content;
  max-width: min(24rem, calc(100vw - 1rem));
  max-height: calc(100vh - 1rem);
  overflow: auto;
  box-shadow: var(--sapContent_Shadow2);
}

.sapMMenu.sapMPopover.sapMDialog {
  inset: 0;
  width: 100vw;
  max-width: none;
  max-height: 100dvh;
  height: 100dvh;
  border-radius: 0;
}

.sapMMenu .sapMMenuHeader {
  display: flex;
  min-height: 3rem;
  align-items: center;
  justify-content: space-between;
  padding-inline: 1rem;
  border-bottom: 1px solid var(--sapGroup_ContentBorderColor);
  font-weight: 600;
}

.sapMMenu .sapMMenuCloseButton {
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
}

.sapUiSizeCompact .sapMMenu .sapMMenuItem {
  height: var(--_sap_m_Menu_ItmHeightCompact, 2rem);
  padding-inline: var(--_sap_m_Menu_ItmPaddingCompact, 0.5rem);
}
</style>
