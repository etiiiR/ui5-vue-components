<script setup lang="ts">
import type { FunctionalComponent, VNodeChild } from 'vue'
import type { Ui5UnifiedMenuAnchor, Ui5UnifiedMenuDock, Ui5UnifiedMenuItemSelectEvent, Ui5UnifiedMenuProps, Ui5UnifiedMenuRow, Ui5UnifiedMenuTextChangeEvent, Ui5UnifiedMenuTextFieldItem } from './ui5UnifiedMenu'
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, h, nextTick, onBeforeUnmount, ref, useId, watch, watchEffect } from 'vue'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5PopupNextZIndex } from './ui5PopupZIndex'
import { ensureUi5StaticInvisibleText } from './ui5Token'
import { ui5UnifiedItemRole, ui5UnifiedMenuPosition, ui5UnifiedMenuRows, ui5UnifiedToggleSelection } from './ui5UnifiedMenu'
import { ui5UnifiedMenuMessages } from './ui5UnifiedMenuMessages'

/**
 * sap.ui.unified.Menu (SAPUI5 1.153) with MenuItem, MenuItemGroup (none / single / multi selection) and MenuTextFieldItem,
 * as a data-driven popup: nested submenus, keyboard navigation, outside click and Escape closing, focus restoration.
 * It is separate from sap.m.Menu (Ui5Menu).
 */
defineOptions({ name: 'Ui5UnifiedMenu' })
const props = withDefaults(defineProps<Ui5UnifiedMenuProps>(), {
  id: undefined,
  open: false,
  items: () => [],
  enabled: true,
  maxVisibleItems: 0,
  pageSize: 5,
  tooltip: null,
  ariaLabelledBy: () => [],
  of: null,
  my: 'BeginTop',
  at: 'BeginBottom',
  offset: '0 0',
  submenu: false,
  submenuOf: undefined,
})
const emit = defineEmits<{
  'itemSelect': [event: Ui5UnifiedMenuItemSelectEvent]
  'textChange': [event: Ui5UnifiedMenuTextChangeEvent]
  'beforeClose': [event: { preventDefault: () => void }]
  'closed': []
  'update:open': [open: boolean]
  'closeAll': []
}>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-unified-menu-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const rows = computed(() => ui5UnifiedMenuRows(props.items, controlId.value))
/** A role=group wrapper for grouped items, the plain items otherwise. */
const Segment: FunctionalComponent<{ grouped: boolean }> = (segmentProps, { slots }) => segmentProps.grouped ? h('div', { role: 'group' }, slots.default?.()) : (slots.default?.() ?? [])
Segment.props = ['grouped']
/** Renders a MenuItem endContent render function. */
const EndContent: FunctionalComponent<{ render: () => VNodeChild }> = endContentProps => endContentProps.render() as ReturnType<FunctionalComponent>
EndContent.props = ['render']
// MenuRenderer: consecutive items of a group share one role=group wrapper.
const segments = computed(() => {
  const result: Array<{ key: string, grouped: boolean, rows: Ui5UnifiedMenuRow[] }> = []
  for (const row of rows.value) {
    const last = result.at(-1)
    if (last && row.group && !row.groupStart)
      last.rows.push(row)
    else
      result.push({ key: row.key, grouped: !!row.group, rows: [row] })
  }
  return result
})
const hasIcons = computed(() => rows.value.some(row => 'icon' in row.entry && row.entry.icon))
const hasSubmenus = computed(() => rows.value.some(row => row.entry.submenu?.length))
const total = computed(() => rows.value.length)

const selected = ref(new Set<string>())
watch(() => props.items, () => {
  const next = new Set<string>()
  for (const row of rows.value) {
    if ('selected' in row.entry && row.entry.selected && (row.group?.itemSelectionMode ?? 'None') !== 'None')
      next.add(row.key)
  }
  selected.value = next
}, { immediate: true })
// The menu opens through `v-model:open` or the imperative Menu#open / #openAsContextMenu API.
const openState = ref(props.open)
watch(() => props.open, value => openState.value = value)
function setOpenState(value: boolean) {
  openState.value = value
  emit('update:open', value)
}
/** Position settings of the imperative open() / openAsContextMenu(); the props apply otherwise. */
const imperative = ref<{ of: HTMLElement | Ui5UnifiedMenuAnchor | null, my: Ui5UnifiedMenuDock, at: Ui5UnifiedMenuDock, offset: string, contextPoint?: { x: number, y: number } } | null>(null)
const textValues = ref<Record<string, string>>({})
const messages = useUi5Messages(ui5UnifiedMenuMessages)
/** MenuTextFieldItem#_fnInvisibleDescriptionFactory: a static "Type in text {n} of {total}" description of the input. */
function textFieldDescriptionId(row: Ui5UnifiedMenuRow) {
  return `${controlId.value}-${row.key}-tfDescr`
}
watchEffect(() => {
  if (!openState.value || typeof document === 'undefined')
    return
  for (const row of rows.value) {
    if (row.entry.kind === 'textField')
      ensureUi5StaticInvisibleText(textFieldDescriptionId(row), `${messages.value.UNIFIED_MENU_ITEM_HINT_TEXT} ${formatUi5Message(messages.value.UNIFIED_MENU_ITEM_COUNT_TEXT, row.index, total.value)}`)
  }
})

const hovered = ref<string | null>(null)
const expanded = ref<string | null>(null)
const position = ref({ left: -10000, top: -10000 })
const zIndex = ref(0)
let opener: HTMLElement | null = null
let submenuTimer: ReturnType<typeof setTimeout> | undefined

function isEnabled(row: Ui5UnifiedMenuRow) {
  return props.enabled && row.entry.enabled !== false
}
function iconContent(uri?: string) {
  return uri ? sapIconRegistry[uri.replace('sap-icon://', '')]?.content : undefined
}
function offsetOf(offset: string) {
  const [x = 0, y = 0] = offset.split(/\s+/).map(Number)
  return { x, y }
}
function reposition() {
  const el = root.value
  const settings = imperative.value ?? { of: props.of, my: props.my, at: props.at, offset: props.offset }
  if (!el || !settings.of)
    return
  const rect = settings.of instanceof HTMLElement ? settings.of.getBoundingClientRect() : { left: settings.of.x, top: settings.of.y, width: 0, height: 0 }
  const viewport = { width: document.documentElement.clientWidth || window.innerWidth, height: document.documentElement.clientHeight || window.innerHeight }
  const size = { width: el.offsetWidth, height: el.offsetHeight }
  const point = imperative.value?.contextPoint
  if (point) {
    // Menu#_handleOpened: a context menu opens at the pointer and flips above / to the left when it would overflow.
    const rtl = document.documentElement.dir === 'rtl'
    let left = rtl ? point.x - size.width : point.x
    let top = point.y
    if (top + size.height > viewport.height)
      top -= size.height
    if (!rtl && left + size.width > viewport.width)
      left -= size.width
    position.value = { left: Math.max(0, Math.min(left, viewport.width - size.width)), top: Math.max(0, Math.min(top, viewport.height - size.height)) }
    return
  }
  position.value = ui5UnifiedMenuPosition({
    size,
    anchor: rect,
    my: settings.my,
    at: settings.at,
    offset: offsetOf(settings.offset),
    viewport,
    rtl: document.documentElement.dir === 'rtl',
  })
}
function itemElement(key: string) {
  return [...(root.value?.querySelectorAll<HTMLElement>('[data-key]') ?? [])].find(item => item.dataset.key === key) ?? null
}
function anchorFor(key: string) {
  return itemElement(key)
}
function focusRow(key: string | null) {
  hovered.value = key
  if (!key)
    return
  const el = itemElement(key)
  const input = el?.querySelector<HTMLInputElement>('input')
  ;(input ?? el)?.focus()
}
function focusable() {
  return rows.value.filter(row => isEnabled(row) || row.entry.kind === 'textField')
}

watch(openState, async (open) => {
  if (open) {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    zIndex.value = getUi5PopupNextZIndex()
    await nextTick()
    checkAndLimitHeight()
    reposition()
    if (props.submenu)
      root.value?.focus()
    else
      focusRow(focusable()[0]?.key ?? null)
    document.addEventListener('mousedown', onOutside, true)
    window.addEventListener('resize', reposition)
  }
  else {
    imperative.value = null
    document.removeEventListener('mousedown', onOutside, true)
    window.removeEventListener('resize', reposition)
    expanded.value = null
    hovered.value = null
    emit('closed')
    if (!props.submenu)
      opener?.focus?.()
    opener = null
  }
}, { immediate: true, flush: 'post' })
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onOutside, true)
  window.removeEventListener('resize', reposition)
  clearTimeout(submenuTimer)
})

function close() {
  let prevented = false
  const preventDefault = () => {
    prevented = true
  }
  emit('beforeClose', { preventDefault })
  if (prevented)
    return
  setOpenState(false)
}
function onOutside(event: MouseEvent) {
  if (props.submenu)
    return
  const target = event.target as Node
  if (root.value?.contains(target) || [...document.querySelectorAll(`[data-submenu-of="${controlId.value}"]`)].some(el => el.contains(target)))
    return
  close()
}

function openSubmenu(row: Ui5UnifiedMenuRow, focusFirst = false) {
  if (!row.entry.submenu?.length || !isEnabled(row))
    return
  expanded.value = row.key
  if (focusFirst)
    void nextTick(() => document.querySelector<HTMLElement>(`[data-submenu-of="${controlId.value}"] [role^="menuitem"]`)?.focus())
}
function onHover(row: Ui5UnifiedMenuRow) {
  hovered.value = row.key
  clearTimeout(submenuTimer)
  if (!isEnabled(row) && row.entry.kind !== 'textField')
    return
  if (expanded.value && expanded.value !== row.key)
    expanded.value = null
  if (row.entry.submenu?.length)
    submenuTimer = setTimeout(openSubmenu, 300, row)
}
function activate(row: Ui5UnifiedMenuRow) {
  if (!isEnabled(row) || row.entry.kind === 'textField')
    return
  if (row.entry.submenu?.length) {
    openSubmenu(row, true)
    return
  }
  selected.value = ui5UnifiedToggleSelection(selected.value, row, rows.value)
  emit('itemSelect', { item: row.entry, id: row.key })
  emit('closeAll')
  if (!props.submenu)
    setOpenState(false)
}
/** MenuTextFieldItem#_checkCursorPosForNav: the caret is at the edge the arrow key leaves through (RTL aware). */
function caretAtEdge(input: HTMLInputElement, forward: boolean) {
  const rtl = document.documentElement.dir === 'rtl'
  const back = forward ? rtl : !rtl
  const length = input.value.length
  const position = rtl ? length - (input.selectionStart ?? 0) : (input.selectionStart ?? 0)
  return back ? position === 0 : position === length
}
/** MenuItem#_handleContentNavigation: Left / Right move the focus between the endContent controls (clamped at the ends). */
function navigateEndContent(row: Ui5UnifiedMenuRow, event: KeyboardEvent) {
  const container = itemElement(row.key)?.querySelector<HTMLElement>('.sapUiMnuEndContent')
  const controls = Array.from(container?.children ?? []) as HTMLElement[]
  if (!controls.length)
    return false
  const current = controls.findIndex(control => control.contains(event.target as Node))
  const next = event.key === 'ArrowLeft' ? Math.max(0, current - 1) : Math.min(controls.length - 1, current + 1)
  const control = controls[next]!
  ;(control.matches('button, input, [tabindex]') ? control : control.querySelector<HTMLElement>('button, input, [tabindex]') ?? control).focus()
  event.preventDefault()
  event.stopPropagation()
  return true
}
function onKeydown(event: KeyboardEvent) {
  const list = focusable()
  const at = list.findIndex(row => row.key === hovered.value)
  const move = (index: number) => focusRow(list[(index + list.length) % list.length]?.key ?? null)
  const target = event.target as HTMLElement
  const inInput = target instanceof HTMLInputElement
  const hoveredRow = rows.value.find(r => r.key === hovered.value)
  if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && hoveredRow?.entry.kind !== 'textField' && hoveredRow && 'endContent' in hoveredRow.entry && hoveredRow.entry.endContent && !hoveredRow.entry.submenu?.length) {
    if (navigateEndContent(hoveredRow, event))
      return
  }
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      move(at + 1)
      break
    case 'ArrowUp':
      event.preventDefault()
      move(at < 0 ? list.length - 1 : at - 1)
      break
    case 'Home':
      if (!inInput || caretAtEdge(target, false)) {
        event.preventDefault()
        move(0)
      }
      break
    case 'End':
      if (!inInput || caretAtEdge(target, true)) {
        event.preventDefault()
        move(list.length - 1)
      }
      break
    case 'PageDown':
      event.preventDefault()
      focusRow(list[Math.min(list.length - 1, Math.max(at, 0) + props.pageSize)]?.key ?? null)
      break
    case 'PageUp':
      event.preventDefault()
      focusRow(list[Math.max(0, at - props.pageSize)]?.key ?? null)
      break
    case 'ArrowRight': {
      const row = rows.value.find(r => r.key === hovered.value)
      if (row?.entry.submenu?.length && (!inInput || caretAtEdge(target, true))) {
        event.preventDefault()
        openSubmenu(row, true)
      }
      break
    }
    case 'ArrowLeft':
      if (props.submenu && (!inInput || caretAtEdge(target, false))) {
        event.preventDefault()
        event.stopPropagation()
        setOpenState(false)
      }
      break
    case 'Enter':
    case ' ': {
      if (inInput && event.key === ' ')
        break
      const row = rows.value.find(r => r.key === hovered.value)
      if (row) {
        event.preventDefault()
        if (row.entry.kind === 'textField') {
          emit('textChange', { item: row.entry as Ui5UnifiedMenuTextFieldItem, value: textValues.value[row.key] ?? (row.entry as Ui5UnifiedMenuTextFieldItem).value ?? '' })
          emit('itemSelect', { item: row.entry, id: row.key })
          emit('closeAll')
          if (!props.submenu)
            setOpenState(false)
        }
        else {
          activate(row)
        }
      }
      break
    }
    case 'Escape':
      event.preventDefault()
      event.stopPropagation()
      if (props.submenu)
        setOpenState(false)
      else close()
      break
    case 'Tab':
      close()
      break
  }
}
function onCloseAll() {
  emit('closeAll')
  if (!props.submenu)
    setOpenState(false)
}
// Menu checkAndLimitHeight: the limit is the first item's outer height times maxVisibleItems (capped at the viewport height
// minus 10px); a taller menu gets that max-height in px and the sapUiMnuScroll class.
const scrollMaxHeight = ref<number | null>(null)
function checkAndLimitHeight() {
  const menu = root.value
  if (!menu)
    return
  let maxHeight = (document.documentElement.clientHeight || window.innerHeight) - 10
  const firstItem = menu.querySelector<HTMLElement>('.sapUiMnuItm')
  if (props.maxVisibleItems > 0 && firstItem) {
    const style = getComputedStyle(firstItem)
    const outer = firstItem.getBoundingClientRect().height + (Number.parseFloat(style.marginTop) || 0) + (Number.parseFloat(style.marginBottom) || 0)
    maxHeight = Math.min(maxHeight, outer * props.maxVisibleItems)
  }
  const style = getComputedStyle(menu)
  const menuOuter = menu.getBoundingClientRect().height + (Number.parseFloat(style.marginTop) || 0) + (Number.parseFloat(style.marginBottom) || 0)
  scrollMaxHeight.value = maxHeight > 0 && menuOuter > maxHeight ? maxHeight : null
}
function itemClasses(row: Ui5UnifiedMenuRow) {
  return {
    sapUiMnuItm: true,
    sapUiMnuTfItm: row.entry.kind === 'textField',
    sapUiMnuItmFirst: row.index === 1,
    sapUiMnuItmLast: row.index !== 1 && row.index === total.value,
    sapUiMnuItmDsbl: !isEnabled(row),
    sapUiMnuItmSepBefore: !!row.entry.startsSection,
    sapUiMnuItmHov: hovered.value === row.key,
    sapUiMnuItmSubMnuOpen: expanded.value === row.key,
  }
}
function selectionOf(row: Ui5UnifiedMenuRow) {
  return row.group?.itemSelectionMode ?? 'None'
}

/** Menu#open(bWithKeyboard, oOpenerRef, my, at, of, offset): opens at `of` (the opener by default) without v-model. */
function openMenu(_withKeyboard = false, openerRef: HTMLElement | null = null, my: Ui5UnifiedMenuDock = 'BeginTop', at: Ui5UnifiedMenuDock = 'BeginBottom', of: HTMLElement | Ui5UnifiedMenuAnchor | null = openerRef, offset = '0 0') {
  if (openState.value)
    return
  imperative.value = { of, my, at, offset }
  setOpenState(true)
}
/** Menu#openAsContextMenu: opens at the pointer of a mouse event, or at `{ left, top }` / opener + `{ offsetX, offsetY }`. */
function openAsContextMenu(event: MouseEvent | { offsetX?: number, offsetY?: number, left?: number, top?: number }, openerRef: HTMLElement | null = null) {
  if (openState.value)
    return
  let point: { x: number, y: number }
  if (event instanceof MouseEvent) {
    point = { x: event.clientX, y: event.clientY }
  }
  else {
    const rect = openerRef?.getBoundingClientRect()
    point = rect ? { x: rect.left + (event.offsetX ?? 0), y: rect.top + (event.offsetY ?? 0) } : { x: event.left ?? 0, y: event.top ?? 0 }
  }
  imperative.value = { of: { x: point.x, y: point.y }, my: 'BeginTop', at: 'BeginTop', offset: '0 0', contextPoint: point }
  setOpenState(true)
}
defineExpose({
  open: openMenu,
  openAsContextMenu,
  close: () => {
    if (openState.value)
      setOpenState(false)
  },
  isOpen: () => openState.value,
})
</script>

<template>
  <Teleport to="body">
    <template v-if="openState">
      <div
        :id="controlId" ref="root" :data-submenu-of="submenuOf" tabindex="-1" class="sapUiMnu sapUiShd" :class="{ sapUiSubmenu: submenu, sapUiMnuScroll: scrollMaxHeight !== null }"
        :style="{ left: `${position.left}px`, top: `${position.top}px`, zIndex, maxHeight: scrollMaxHeight === null ? undefined : `${scrollMaxHeight}px` }" :title="tooltip || undefined" :aria-labelledby="ariaLabelledBy.join(' ') || undefined"
        @keydown="onKeydown"
      >
        <ul role="menu" class="sapUiMnuLst" :class="{ sapUiMnuNoIco: !hasIcons, sapUiMnuNoSbMnu: !hasSubmenus }">
          <Segment v-for="segment in segments" :key="segment.key" :grouped="segment.grouped">
            <template v-for="row in segment.rows" :key="row.key">
              <li v-if="row.separatorBefore" role="separator" class="sapUiMnuDiv">
                <div class="sapUiMnuDivL" /><hr aria-hidden="true"><div class="sapUiMnuDivR" />
              </li>
              <li
                v-if="row.entry.kind !== 'textField'" :id="`${controlId}-${row.key}`" :data-key="row.key" tabindex="0" :class="itemClasses(row)"
                :role="ui5UnifiedItemRole(selectionOf(row))" :aria-disabled="!isEnabled(row)" :aria-posinset="row.index" :aria-setsize="total"
                :aria-checked="selectionOf(row) !== 'None' ? selected.has(row.key) : undefined" :aria-keyshortcuts="!row.entry.submenu?.length && row.entry.shortcutText ? row.entry.shortcutText : undefined"
                :aria-haspopup="row.entry.submenu?.length ? 'menu' : undefined" :aria-expanded="row.entry.submenu?.length ? expanded === row.key : undefined"
                :title="row.entry.tooltip || undefined" :aria-labelledby="`${controlId}-${row.key}-txt`" @mouseenter="onHover(row)" @focusin="hovered = row.key" @click="activate(row)"
              >
                <div class="sapUiMnuItmIco">
                  <span v-if="row.entry.icon" role="presentation" aria-hidden="true" :data-sap-ui-icon-content="iconContent(row.entry.icon)" class="sapUiIcon sapUiIconMirrorInRTL" style="font-family: SAP-icons;" />
                </div>
                <div :id="`${controlId}-${row.key}-txt`" class="sapUiMnuItmTxt">
                  {{ row.entry.text }}
                </div>
                <div :id="`${controlId}-${row.key}-scuttxt`" class="sapUiMnuItmSCut">
                  {{ !row.entry.submenu?.length ? row.entry.shortcutText : '' }}
                </div>
                <div v-if="row.entry.submenu?.length" class="sapUiMnuItmSbMnu">
                  <div class="sapUiIconMirrorInRTL" />
                </div>
                <template v-else>
                  <div v-if="row.entry.endContent" :id="`${controlId}-${row.key}-endContent`" class="sapUiMnuEndContent" @click.stop>
                    <EndContent :render="row.entry.endContent" />
                  </div>
                  <div v-if="selectionOf(row) !== 'None' && selected.has(row.key)" :id="`${controlId}-${row.key}-sel`" class="sapUiMnuItmSel" />
                </template>
              </li>
              <li
                v-else :id="`${controlId}-${row.key}`" :data-key="row.key" tabindex="0" :class="itemClasses(row)" role="menuitem" :aria-posinset="row.index"
                :aria-setsize="total" :aria-disabled="!isEnabled(row)" @mouseenter="onHover(row)" @focusin="hovered = row.key"
              >
                <div v-if="row.entry.icon" class="sapUiMnuItmIco">
                  <span role="presentation" aria-hidden="true" :data-sap-ui-icon-content="iconContent(row.entry.icon)" class="sapUiIcon sapUiIconMirrorInRTL" style="font-family: SAP-icons;" />
                </div>
                <div :id="`${controlId}-${row.key}-txt`" class="sapUiMnuItmTxt">
                  <label :id="`${controlId}-${row.key}-lbl`" class="sapUiMnuTfItemLbl">{{ row.entry.label }}</label>
                  <div :id="`${controlId}-${row.key}-str`" class="sapUiMnuTfItmStretch" />
                  <div class="sapUiMnuTfItemWrppr">
                    <input
                      :id="`${controlId}-${row.key}-tf`" tabindex="-1" role="textbox" class="sapUiMnuTfItemTf"
                      :class="[isEnabled(row) ? 'sapUiMnuTfItemTfEnbl' : 'sapUiMnuTfItemTfDsbl', { sapUiMnuTfItemTfErr: row.entry.valueState === 'Error', sapUiMnuTfItemTfWarn: row.entry.valueState === 'Warning' }]"
                      :disabled="!isEnabled(row) || undefined" :value="textValues[row.key] ?? row.entry.value ?? ''"
                      :aria-labelledby="`${controlId}-${row.key}-lbl`" :aria-describedby="textFieldDescriptionId(row)"
                      @input="textValues[row.key] = ($event.target as HTMLInputElement).value" @click.stop
                    >
                  </div>
                </div>
              </li>
            </template>
          </Segment>
        </ul>
      </div>
      <Ui5UnifiedMenu
        v-for="row in rows.filter(r => r.entry.submenu?.length && expanded === r.key)" :id="`${controlId}-sub-${row.key}`" :key="`sub-${row.key}`"
        :submenu-of="controlId" open submenu :items="row.entry.submenu" :enabled="enabled" :of="anchorFor(row.key)"
        my="BeginTop" at="EndTop" @item-select="emit('itemSelect', $event)" @close-all="onCloseAll" @update:open="expanded = null; focusRow(row.key)"
      />
    </template>
  </Teleport>
</template>
