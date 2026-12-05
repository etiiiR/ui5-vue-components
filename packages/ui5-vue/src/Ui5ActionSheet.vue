<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ActionSheetButtonInfo } from './ui5ActionSheet'
import type { Ui5PopoverPlacement } from './ui5Popover'
import { cloneVNode, computed, h, nextTick, ref, useId, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { ui5ActionSheetButtonType, ui5ActionSheetNavigationIndex } from './ui5ActionSheet'
import { getUi5ActionSheetMessage } from './ui5ActionSheetMessages'
import Ui5Button from './Ui5Button.vue'
import { isUi5PhoneDevice } from './ui5Device'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5Popover from './Ui5Popover.vue'

/**
 * sap.m.ActionSheet (SAPUI5 1.153 ActionSheetRenderer): the Button slots shown in a Popover opened by openBy (a Dialog
 * with a Cancel button on a phone). Buttons become Transparent unless Accept / Reject, get the inverted ActionSheet
 * classes and an "Item n of m" description; a button press closes the sheet.
 */
const props = withDefaults(defineProps<{
  id?: string
  open?: boolean
  openBy?: string | HTMLElement | null
  placement?: Ui5PopoverPlacement
  showCancelButton?: boolean
  cancelButtonText?: string | null
  title?: string | null
  tooltip?: string
}>(), { open: false, openBy: null, placement: 'Bottom', showCancelButton: true, cancelButtonText: null, title: null, tooltip: undefined })
const emit = defineEmits<{
  'update:open': [value: boolean]
  'beforeOpen': []
  'afterOpen': []
  'beforeClose': [event: { origin: string | null }]
  'afterClose': [event: { origin: string | null }]
  'cancelButtonPress': []
  /** @deprecated Use cancelButtonPress. */
  'cancelButtonTap': []
}>()
const slots = defineSlots<{ default?: () => unknown }>()
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-action-sheet-${generatedId}`)
const onPhone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const isOpen = ref(props.open)
watch(() => props.open, value => isOpen.value = value)
const opener = ref<string | HTMLElement | null>(props.openBy)
watch(() => props.openBy, value => opener.value = value)
function setOpen(value: boolean) {
  if (isOpen.value === value)
    return
  isOpen.value = value
  emit('update:open', value)
}

function buttonNodes(): Array<{ node: VNode, info: Ui5ActionSheetButtonInfo }> {
  return ui5SlotChildren(slots.default?.()).map((node, index) => {
    const p = (node.props ?? {}) as Record<string, unknown>
    return { node, info: { id: typeof p.id === 'string' ? p.id : `${id.value}-button${index}`, icon: typeof p.icon === 'string' ? p.icon : '', visible: p.visible !== false, enabled: p.enabled !== false, type: typeof p.type === 'string' ? p.type : 'Default' } }
  })
}
/** The action chosen by mouse (ActionSheet#onmousedown) or, on a phone, the pressed button: the close origin. */
let actionSelected: string | null = null
function onButtonPress(buttonId: string) {
  if (onPhone)
    actionSelected = buttonId
  setOpen(false)
}
/** ActionSheet#_preProcessActionButton and #_addAriaHiddenTexts, rendered inline (the slot content drives it). */
function sheetContent() {
  const buttons = buttonNodes()
  const visibleCount = buttons.filter(button => button.info.visible).length
  let visibleIndex = 0
  return buttons.flatMap(({ node, info }) => {
    const describedBy = [...((node.props?.ariaDescribedBy ?? node.props?.['aria-described-by'] ?? []) as string[]), `${info.id}-actionSheetHiddenText`]
    const button = cloneVNode(node, {
      id: info.id,
      type: ui5ActionSheetButtonType(info.type),
      class: ['sapMBtnInverted', { sapMActionSheetButtonNoIcon: !info.icon }, 'sapMActionSheetButton'],
      ariaDescribedBy: describedBy,
      onPress: () => onButtonPress(info.id),
      onMousedown: () => actionSelected = info.id,
    })
    if (!info.visible)
      return [button]
    visibleIndex++
    return [button, h('span', { 'id': `${info.id}-actionSheetHiddenText`, 'class': 'sapUiInvisibleText', 'aria-hidden': 'true' }, getUi5ActionSheetMessage('ACTIONSHEET_BUTTON_INDEX', visibleIndex, visibleCount))]
  })
}
const mixed = computed(() => buttonNodes().some(button => button.info.icon && button.info.visible))
const cancelText = computed(() => props.cancelButtonText || getUi5ActionSheetMessage('ACTIONSHEET_CANCELBUTTON_TEXT'))
const hiddenLabelId = computed(() => `${id.value}-popupHiddenLabel`)

/** sap.ui.core.delegate.ItemNavigation over the enabled, visible buttons (and the Cancel button), without cycling. */
const root = ref<HTMLElement | null>(null)
function navigationItems(): HTMLElement[] {
  return Array.from(root.value?.querySelectorAll<HTMLButtonElement>(':scope > button.sapMActionSheetButton') ?? []).filter(button => !button.disabled && button.style.display !== 'none')
}
const focusIndex = ref(0)
function focusItem(index: number) {
  const items = navigationItems()
  const target = items[Math.min(index, items.length - 1)]
  if (!target)
    return
  focusIndex.value = items.indexOf(target)
  items.forEach((item, i) => item.setAttribute('tabindex', i === focusIndex.value ? '0' : '-1'))
  target.focus()
}
function onKeydown(event: KeyboardEvent) {
  // ActionSheet#onsaptabnext / onsaptabprevious keep the focus inside.
  if (event.key === 'Tab') {
    event.preventDefault()
    return
  }
  const items = navigationItems()
  const current = items.indexOf(event.target as HTMLElement)
  const rtl = root.value ? getComputedStyle(root.value).direction === 'rtl' : false
  const next = ui5ActionSheetNavigationIndex(event, current < 0 ? focusIndex.value : current, items.length, rtl)
  if (next === undefined)
    return
  event.preventDefault()
  focusItem(next)
}
function onFocusIn(event: FocusEvent) {
  // ItemNavigation#onfocusin: focusing the root forwards to the current item.
  if (event.target === root.value)
    focusItem(focusIndex.value)
  else if (navigationItems().includes(event.target as HTMLElement))
    focusIndex.value = navigationItems().indexOf(event.target as HTMLElement)
}
/** ActionSheet#sapfocusleave */
function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget as Node | null
  if (next && !root.value?.closest('.sapMPopover, .sapMDialog')?.contains(next))
    setOpen(false)
}

function onBeforeOpen() {
  actionSelected = null
  emit('beforeOpen')
}
async function onAfterOpen() {
  focusIndex.value = 0
  await nextTick()
  focusItem(0)
  emit('afterOpen')
}
function onBeforeClose() {
  emit('beforeClose', { origin: onPhone ? actionSelected : null })
}
function onAfterClose() {
  // Desktop: the Popover's afterClose reports a cancel whenever showCancelButton is set (ActionSheet#openBy).
  if (!onPhone && props.showCancelButton) {
    emit('cancelButtonTap')
    emit('cancelButtonPress')
  }
  const origin = actionSelected
  actionSelected = null
  emit('afterClose', { origin })
}
function onCancel() {
  setOpen(false)
  emit('cancelButtonTap')
  emit('cancelButtonPress')
}

defineExpose({
  getId: () => id.value,
  openBy(control: string | HTMLElement) {
    opener.value = control
    setOpen(true)
  },
  close: () => setOpen(false),
  isOpen: () => isOpen.value,
  getPopupHiddenLabelId: () => hiddenLabelId.value,
})
</script>

<template>
  <component
    :is="onPhone ? Ui5Dialog : Ui5Popover"
    v-bind="onPhone
      ? { type: 'Standard', title: title ?? undefined, showHeader: Boolean(title), ariaLabelledBy: title ? [] : [hiddenLabelId] }
      : { openBy: opener, placement, showHeader: false, ariaLabelledBy: [hiddenLabelId], _ariaRoleApplication: true }"
    :class="onPhone ? ['sapMActionSheetDialog', { sapMActionSheetDialogWithTitle: Boolean(title) }] : 'sapMActionSheetPopover'"
    :open="isOpen"
    @update:open="setOpen"
    @before-open="onBeforeOpen"
    @after-open="onAfterOpen"
    @before-close="onBeforeClose"
    @after-close="onAfterClose"
  >
    <div
      :id="id"
      ref="root"
      class="sapMActionSheet"
      :class="{ sapMActionSheetMixedButtons: mixed }"
      :title="tooltip || undefined"
      role="presentation"
      tabindex="0"
      @keydown="onKeydown"
      @focusin="onFocusIn"
      @focusout="onFocusOut"
    >
      <component :is="node" v-for="(node, index) in sheetContent()" :key="index" />
      <Ui5Button v-if="onPhone && showCancelButton" :id="`${id}-cancelBtn`" class="sapMActionSheetButton sapMActionSheetCancelButton sapMBtnTransparent sapMBtnInverted" type="Reject" :text="cancelText" @press="onCancel" />
    </div>
  </component>
  <Teleport to="body">
    <span :id="hiddenLabelId" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5ActionSheetMessage('ACTIONSHEET_AVAILABLE_ACTIONS') }}</span>
  </Teleport>
</template>
