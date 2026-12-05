<script setup lang="ts">
import type { Component, VNode } from 'vue'
import type { Ui5NavigationListItemInfo, Ui5NavigationListItemProps, Ui5NavigationListPressEvent, Ui5NavigationListSelectEvent } from './ui5NavigationList'
import { cloneVNode, computed, getCurrentInstance, h, inject, onBeforeUnmount, onMounted, provide, ref, useId, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5IconInfo } from './ui5IconTexts'
import { createUi5NavigationListPressEvent, ui5NavigationListHighlight, ui5NavigationListKey, ui5NavigationListParentKey } from './ui5NavigationList'
import Ui5NavigationList from './Ui5NavigationList.vue'
import Ui5Popover from './Ui5Popover.vue'
import { getUi5TntMessage } from './ui5TntMessages'

/**
 * sap.tnt.NavigationListItem (SAPUI5 1.153): a first-level item (with its sub items in a group subtree) or a second-level
 * item. Selection goes through the NavigationList; the expander (or the whole item when it is not selectable) expands
 * and collapses the sub items; href / target open a link on selection.
 */
defineOptions({ name: 'Ui5NavigationListItem' })
const props = withDefaults(defineProps<Ui5NavigationListItemProps>(), { text: '', itemKey: undefined, icon: '', enabled: true, visible: true, selectable: true, expanded: true, hasExpander: true, href: null, target: null, design: 'Default', ariaHasPopup: 'None', textDirection: 'Inherit', tooltip: undefined, _overflow: false })
const emit = defineEmits<{
  'select': [event: Ui5NavigationListSelectEvent]
  'press': [event: Ui5NavigationListPressEvent]
  'update:expanded': [value: boolean]
}>()
const slots = defineSlots<{ default?: () => unknown, tag?: () => unknown }>()
const list = inject(ui5NavigationListKey)!
const parent = inject(ui5NavigationListParentKey, undefined)
const level = parent?.level ?? 0
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-navigation-list-item-${generatedId}`)
const key = computed(() => props.itemKey || id.value)
const info = computed<Ui5NavigationListItemInfo>(() => ({ id: id.value, key: key.value, text: props.text, href: props.href, target: props.target }))

const localExpanded = ref(props.expanded)
watch(() => props.expanded, value => localExpanded.value = value)
const parentsEnabled = computed(() => parent?.enabled.value ?? true)
const disabled = computed(() => !props.enabled || !parentsEnabled.value)
provide(ui5NavigationListParentKey, { level: level + 1, enabled: computed(() => props.enabled && parentsEnabled.value) })

/** The sub items (generated ids so the parent knows their keys). */
function childNodes(): VNode[] {
  return ui5SlotChildren(slots.default?.()).map((node, index) => node.props?.id ? node : cloneVNode(node, { id: `${id.value}-${index}` }))
}
function childKey(node: VNode) {
  const p = node.props ?? {}
  return String(p.itemKey ?? p['item-key'] ?? p.id ?? '')
}
const allChildren = computed(() => level === 0 ? childNodes() : [])
const visibleChildren = computed(() => allChildren.value.filter(node => node.props?.visible !== false))
const listExpanded = computed(() => list.expanded.value)
const childSelected = computed(() => Boolean(list.selectedKey.value) && visibleChildren.value.some(node => childKey(node) === list.selectedKey.value))
const selfSelected = computed(() => props.selectable && list.selectedKey.value === key.value)
const selected = computed(() => selfSelected.value || (level === 0 && (!listExpanded.value || !localExpanded.value) && childSelected.value))
const expanderVisible = computed(() => Boolean(visibleChildren.value.length) && props.hasExpander)
const externalLink = computed(() => Boolean(props.href) && props.target === '_blank')
const rel = computed(() => props.target && props.target !== '_self' ? 'noopener noreferrer' : undefined)
const iconInfo = computed(() => props.icon.startsWith('sap-icon://') ? sapIconRegistry[props.icon.slice('sap-icon://'.length)] : undefined)
/** RenderManager#icon (title null): labelled by the icon text, else its name. */
const iconLabel = computed(() => {
  const info = getUi5IconInfo(props.icon)
  return info ? info.text || info.name : undefined
})
const expandIcon = computed(() => sapIconRegistry[localExpanded.value ? 'navigation-down-arrow' : 'navigation-right-arrow'])
/** NavigationListItemBase#_getExpandIconTooltip */
const expandTooltip = computed(() => disabled.value ? '' : getUi5IconInfo(localExpanded.value ? 'sap-icon://collapse' : 'sap-icon://expand')?.text ?? '')
const textSegments = computed(() => ui5NavigationListHighlight(props.text, props._overflow ? '' : list.highlightedText.value))
const tagText = computed(() => String(ui5SlotChildren(slots.tag?.())[0]?.props?.text ?? ''))
const hasTag = computed(() => Boolean(ui5SlotChildren(slots.tag?.()).length))
const externalTextId = computed(() => `${id.value}-externalLinkText`)
const keyboardTextId = computed(() => `${id.value}-invDescribedbyText`)
const inPopover = list.popup
let unregister: (() => void) | undefined
onMounted(() => {
  unregister = list.registerItem?.(id.value, {
    info: () => info.value,
    activateFromMenu(source) {
      if (!firePress(source ?? {}))
        return
      if (props.href)
        window.open(props.href, props.target || '_self')
      if (props.selectable) {
        emit('select', { item: info.value })
        list.selectItem(info.value)
      }
    },
  })
})
onBeforeUnmount(() => unregister?.())
const self = getCurrentInstance()!.type as Component

/**
 * NavigationListItem#createListForPopup / NavigationList#_openPopover: in a collapsed list an item with sub items opens
 * a popover (sapTntNLPopover) with a popup list of its copy (expanded, no expander) and its visible sub items. A
 * selection there selects the real item.
 */
const popupOpen = ref(false)
const anchor = ref<HTMLElement | null>(null)
const popupTitleId = computed(() => `${id.value}-popupTitle`)
function openPopup() {
  anchor.value = document.getElementById(`${id.value}-a`)
  popupOpen.value = true
}
function closePopup() {
  popupOpen.value = false
}
function onPopupSelect(item: Ui5NavigationListItemInfo) {
  closePopup()
  if (item.key === key.value) {
    selectItem()
    return
  }
  const real = { ...item, id: item.id.replace(/-popup$/, '') }
  list.selectItem(real)
  if (real.href)
    window.open(real.href, real.target || '_self')
}
function onPopupPress(event: Ui5NavigationListPressEvent) {
  if (event.item.key === key.value) {
    emit('press', event)
    if (event.defaultPrevented)
      return false
  }
  return list.pressItem(event)
}
const popupInitialFocus = computed(() => {
  const selectedChild = visibleChildren.value.find(node => childKey(node) === list.selectedKey.value)
  return selectedChild ? `${String(selectedChild.props?.id)}-popup-a` : null
})
// Rendered inline (a prop-less functional component would not update when only the slot content changes).
function popupList() {
  const children = visibleChildren.value.map(node => cloneVNode(node, { id: `${String(node.props?.id)}-popup`, itemKey: childKey(node) }))
  const parentCopy = h(self, {
    id: `${id.value}-popup`,
    itemKey: key.value,
    text: props.text,
    enabled: props.enabled,
    selectable: props.selectable,
    href: props.href,
    target: props.target,
    tooltip: props.tooltip,
    textDirection: props.textDirection,
    expanded: true,
    hasExpander: false,
  }, { default: () => children, ...(slots.tag ? { tag: slots.tag } : {}) })
  return h(Ui5NavigationList, {
    _popup: true,
    _popupSelectedKey: list.selectedKey.value,
    _closePopup: closePopup,
    _popupSelect: onPopupSelect,
    _popupPress: onPopupPress,
    highlightedText: list.highlightedText.value,
  }, () => parentCopy)
}

/** NavigationListItem#renderMainElement / renderSecondLevelNavItem link ARIA. */
const linkAria = computed(() => {
  const describedBy: string[] = []
  const aria: Record<string, string | undefined> = { 'aria-labelledby': `${id.value}-text` }
  if (props.ariaHasPopup !== 'None')
    aria['aria-haspopup'] = props.ariaHasPopup.toLowerCase()
  if (level > 0) {
    aria.role = 'treeitem'
    aria['aria-current'] = listExpanded.value && selfSelected.value ? 'page' : undefined
    aria['aria-selected'] = String(selfSelected.value)
    if (hasTag.value)
      describedBy.push(`${id.value}-tag-inv-text`)
  }
  else if (!listExpanded.value) {
    aria.role = props.selectable ? 'menuitemradio' : 'menuitem'
    if (visibleChildren.value.length)
      aria['aria-haspopup'] = 'tree'
    if (props.selectable) {
      aria['aria-checked'] = String(list.selectedKey.value === key.value)
      aria['aria-selected'] = String(selected.value)
    }
    else {
      aria['aria-selected'] = 'false'
    }
    if (props._overflow) {
      aria['aria-haspopup'] = 'menu'
      aria['aria-label'] = getUi5TntMessage('NAVIGATION_LIST_OVERFLOW_ITEM_LABEL')
    }
    if (hasTag.value)
      describedBy.push(`${id.value}-tag-inv-text`)
    aria['aria-roledescription'] = getUi5TntMessage('NAVIGATION_LIST_ITEM_ROLE_DESCRIPTION_MENUITEM')
  }
  else {
    if (props.selectable && allChildren.value.length)
      describedBy.push(keyboardTextId.value)
    if (hasTag.value)
      describedBy.push(`${id.value}-tag-inv-text`)
    aria.role = 'treeitem'
    aria['aria-selected'] = props.selectable ? String(selected.value) : 'false'
    if (selected.value)
      aria['aria-current'] = 'page'
    if (visibleChildren.value.length) {
      aria['aria-owns'] = `${id.value}-subtree`
      aria['aria-expanded'] = String(localExpanded.value)
    }
  }
  // NavigationListItem#_renderStartLink: an external link is described by the static "opens in a new window" text.
  aria['aria-describedby'] = externalLink.value ? externalTextId.value : describedBy.join(' ') || undefined
  if (disabled.value)
    aria['aria-disabled'] = 'true'
  return aria
})

function expand() {
  if (!props.enabled || localExpanded.value || !props.hasExpander || !allChildren.value.length || level !== 0)
    return false
  localExpanded.value = true
  emit('update:expanded', true)
  return true
}
function collapse() {
  if (!props.enabled || !localExpanded.value || !props.hasExpander || !allChildren.value.length || level !== 0)
    return false
  localExpanded.value = false
  emit('update:expanded', false)
  return true
}
/** NavigationListItem#_selectItem */
function selectItem() {
  emit('select', { item: info.value })
  if (props.selectable || inPopover)
    list.selectItem(info.value)
  // In the popover the opener follows the link of the real item.
  if (props.href && !inPopover)
    window.open(props.href, props.target || '_self')
}
/** NavigationListItemBase#_firePress */
function firePress(source: Partial<KeyboardEvent> | MouseEvent) {
  if (!props.enabled)
    return false
  const event = createUi5NavigationListPressEvent(info.value, source)
  emit('press', event)
  if (event.defaultPrevented)
    return false
  return list.pressItem(event)
}
/** NavigationListItemBase#ontap / NavigationListItem#ontap */
function onTap(event: MouseEvent | KeyboardEvent) {
  const target = event.target as HTMLElement | null
  const onExpandIcon = Boolean(target?.closest('.sapTntNLIExpandIcon'))
  // NavigationList#_overflowPress: the overflow item opens the menu with the hidden items (no press).
  if (props._overflow) {
    if (target)
      list.openOverflowMenu?.(document.getElementById(`${id.value}-a`) ?? target)
    return
  }
  if (props.enabled && !onExpandIcon && !(!listExpanded.value && visibleChildren.value.length)) {
    if (!firePress(event))
      return
  }
  if (disabled.value)
    return
  // _handleExpanderClick: not for Enter / Space.
  const keyboard = event instanceof KeyboardEvent && (event.key === 'Enter' || event.key === ' ')
  const activation = !props.selectable && !externalLink.value ? '.sapTntNLIFirstLevel' : '.sapTntNLIExpandIcon'
  if (listExpanded.value && level === 0 && target?.closest(activation) && !keyboard) {
    if (localExpanded.value)
      collapse()
    else
      expand()
    return
  }
  if (level > 0 || listExpanded.value || !visibleChildren.value.length)
    selectItem()
  else
    openPopup()
}
function onClick(event: MouseEvent) {
  // NavigationListItem#onclick: the link opens through the selection.
  if (props.href)
    event.preventDefault()
  onTap(event)
}
function isRtl() {
  return typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
}
/** NavigationListItem#onkeydown / NavigationListItemBase#onkeydown */
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter')
    onTap(event)
  if (event.key === ' ')
    event.preventDefault()
  const forward = isRtl() ? 'ArrowLeft' : 'ArrowRight'
  const backward = isRtl() ? 'ArrowRight' : 'ArrowLeft'
  if (inPopover) {
    if (event.key === backward)
      list.closePopup?.()
    if (event.key === forward || event.key === backward)
      event.stopPropagation()
    return
  }
  if (!listExpanded.value) {
    if (event.key === forward && visibleChildren.value.length)
      onTap(event)
    if (event.key === forward || event.key === backward)
      event.stopPropagation()
    return
  }
  if (level !== 0) {
    if (event.key === forward || event.key === backward)
      event.stopPropagation()
    return
  }
  if (event.key === backward || event.key === '-' || (event.key === '_' && event.shiftKey)) {
    collapse()
    event.preventDefault()
    event.stopPropagation()
  }
  else if (event.key === forward || event.key === '+') {
    expand()
    event.preventDefault()
    event.stopPropagation()
  }
}
function onKeyup(event: KeyboardEvent) {
  if (event.key === ' ')
    onTap(event)
}

defineExpose({
  getId: () => id.value,
  getKey: () => key.value,
  getLevel: () => level,
  getExpanded: () => localExpanded.value,
  expand,
  collapse,
})
</script>

<template>
  <template v-if="visible">
    <li
      v-if="level === 0"
      :id="id"
      role="none"
      v-bind="!listExpanded && visibleChildren.length && (enabled || parentsEnabled) ? { class: 'sapTntNLINotExpandedTriangle' } : _overflow ? { class: 'sapTntNLOverflow sapTntNLIHidden' } : {}"
    >
      <div
        class="sapTntNLI sapTntNLIFirstLevel"
        :class="{
          sapTntNLIDisabled: disabled,
          sapTntNLIExternalLink: externalLink,
          sapTntNLISelected: selected,
          sapTntNLIWithExpander: expanderVisible,
          sapTntNLITwoClickAreas: selectable && visibleChildren.length,
          sapTntNLIAction: design === 'Action',
          sapTntNLIUnselectable: !selectable,
          sapTntNLIInPopover: inPopover,
          sapTntNLIActive: popupOpen || (_overflow && list.overflowMenuOpen?.value),
        }"
        @click="onClick"
        @keydown="onKeydown"
        @keyup="onKeyup"
      >
        <a :id="`${id}-a`" v-bind="linkAria" :title="tooltip || undefined" tabindex="-1" :href="href || undefined" :target="target || undefined" :rel="rel">
          <span v-if="iconInfo" :id="`${id}-icon`" class="sapUiIcon sapTntNLIIcon" :class="{ sapUiIconMirrorInRTL: !iconInfo.suppressMirroring }" :data-sap-ui-icon-content="iconInfo.content" role="presentation" aria-hidden="true" :aria-label="iconLabel" style="font-family: SAP-icons" />
          <!-- RenderManager#icon without a font icon URI renders an image (an empty one without icon). -->
          <img v-else class="sapTntNLIIcon" :src="icon" alt="" role="presentation" aria-hidden="true">
          <div class="sapTntNLITextAndTagContainer">
            <span :id="`${id}-text`" class="sapMText sapTntNLIText" :class="{ sapMTextNoWrap: design === 'Action' || !listExpanded }" :dir="textDirection === 'Inherit' ? undefined : textDirection.toLowerCase()" style="text-align: left"><template v-for="(segment, index) in textSegments" :key="index"><span v-if="segment.highlight" class="sapTntNLIHighlight">{{ segment.text }}</span><template v-else>{{ segment.text }}</template></template></span>
            <span v-if="hasTag" class="sapTntNLITagContainer"><slot name="tag" /><span :id="`${id}-tag-inv-text`" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5TntMessage('NAVIGATION_LIST_ITEM_TAG_TEXT', tagText) }}</span></span>
          </div>
          <span v-if="externalLink" class="sapUiIcon sapUiIconMirrorInRTL sapTntNLIExternalLinkIcon" :data-sap-ui-icon-content="sapIconRegistry['arrow-right']?.content" role="presentation" aria-hidden="true" style="font-family: SAP-icons" />
          <template v-if="listExpanded">
            <span v-if="expanderVisible" :id="`${id}-expandIcon`" class="sapUiIcon sapUiIconMirrorInRTL sapTntNLIExpandIcon" :data-sap-ui-icon-content="expandIcon?.content" role="presentation" aria-hidden="true" :aria-label="expandTooltip || undefined" style="font-family: SAP-icons"><span v-if="expandTooltip" class="sapUiIconTitle" :title="expandTooltip" aria-hidden="true" /></span>
            <span v-else :id="`sap-ui-invisible-${id}-expandIcon`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
          </template>
          <span v-else-if="allChildren.length" :id="`${id}-expandIcon`" class="sapUiIcon sapUiIconMirrorInRTL sapTntNLIExpandIcon" :data-sap-ui-icon-content="sapIconRegistry['navigation-right-arrow']?.content" role="presentation" aria-hidden="true" :aria-label="expandTooltip || undefined" style="font-family: SAP-icons"><span v-if="expandTooltip" class="sapUiIconTitle" :title="expandTooltip" aria-hidden="true" /></span>
        </a>
      </div>
      <ul v-if="listExpanded && visibleChildren.length" :id="`${id}-subtree`" class="sapTntNLIItemsContainer" :class="{ sapTntNLIItemsContainerHidden: !localExpanded }" role="group" :aria-label="text">
        <component :is="node" v-for="node in visibleChildren" :key="String(node.props?.id)" />
      </ul>
    </li>
    <li
      v-else
      :id="id"
      class="sapTntNLI sapTntNLISecondLevel"
      :class="{ sapTntNLISelected: selfSelected, sapTntNLIDisabled: disabled, sapTntNLIExternalLink: externalLink, sapTntNLIInPopover: inPopover }"
      role="none"
      @click="onClick"
      @keydown="onKeydown"
      @keyup="onKeyup"
    >
      <a :id="`${id}-a`" v-bind="linkAria" :title="tooltip || undefined" tabindex="-1" :href="href || undefined" :target="target || undefined" :rel="rel">
        <div class="sapTntNLITextAndTagContainer">
          <span :id="`${id}-text`" class="sapMText sapTntNLIText" :dir="textDirection === 'Inherit' ? undefined : textDirection.toLowerCase()" style="text-align: left"><template v-for="(segment, index) in textSegments" :key="index"><span v-if="segment.highlight" class="sapTntNLIHighlight">{{ segment.text }}</span><template v-else>{{ segment.text }}</template></template></span>
          <span v-if="hasTag" class="sapTntNLITagContainer"><slot name="tag" /><span :id="`${id}-tag-inv-text`" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5TntMessage('NAVIGATION_LIST_ITEM_TAG_TEXT', tagText) }}</span></span>
        </div>
        <span v-if="externalLink" class="sapUiIcon sapUiIconMirrorInRTL sapTntNLIExternalLinkIcon" :data-sap-ui-icon-content="sapIconRegistry['arrow-right']?.content" role="presentation" aria-hidden="true" style="font-family: SAP-icons" />
      </a>
    </li>
    <Ui5Popover
      v-if="popupOpen"
      class="sapContrast sapContrastPlus sapTntNLPopover"
      :open="popupOpen"
      :open-by="anchor"
      placement="Right"
      :show-header="false"
      :show-arrow="false"
      :horizontal-scrolling="false"
      :vertical-scrolling="true"
      :initial-focus="popupInitialFocus"
      :aria-labelled-by="[popupTitleId]"
      :_align-top="true"
      :_side-gap="8"
      @update:open="value => popupOpen = value"
    >
      <component :is="popupList()" />
    </Ui5Popover>
    <Teleport to="body">
      <span v-if="popupOpen" :id="popupTitleId" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5TntMessage('NAVIGATION_LIST_DIALOG_TITLE') }}</span>
      <span v-if="externalLink" :id="externalTextId" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5TntMessage('NAVIGATION_LIST_EXTERNAL_LINK_DESCRIPTION') }}</span>
      <span v-if="level === 0 && listExpanded && selectable && allChildren.length" :id="keyboardTextId" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5TntMessage('NAVIGATION_LIST_KEYBOARD_NAVIGATION', text) }}</span>
    </Teleport>
  </template>
</template>
