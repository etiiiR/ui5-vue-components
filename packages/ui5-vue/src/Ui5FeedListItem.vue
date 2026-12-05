<script setup lang="ts">
import type { Ui5ButtonPublicApi } from './ui5Button'
import type { Ui5FeedListItemEvent, Ui5FeedListItemEventHandler, Ui5FeedListItemProperty, Ui5FeedListItemProps, Ui5FeedListItemPublicApi } from './ui5FeedListItem'
import type { Ui5FeedListItemActionPublicApi } from './ui5FeedListItemAction'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseActionNode, Ui5ListItemBaseEventName, Ui5ListItemBaseProperty, Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'
import type { Ui5MenuEvent, Ui5MenuPublicApi } from './ui5Menu'
import type { Ui5MenuItemPublicApi, Ui5MenuItemSettings } from './ui5MenuItem'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { cloneVNode, computed, getCurrentInstance, nextTick, reactive, ref, shallowReactive, shallowRef, useId, useSlots, watch } from 'vue'
import Ui5ListItemSelectionControl from './internal/Ui5ListItemSelectionControl.vue'
import Ui5Avatar from './Ui5Avatar.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5FeedListItemActionsMessages } from './ui5FeedListItemActionsMessages'
import { getUi5FeedListItemMessage } from './ui5FeedListItemMessages'
import { ui5FeedListItemMetadata } from './ui5FeedListItemMetadata'
import { convertUi5FormattedTextLinks, sanitizeUi5FormattedText } from './ui5FormattedTextPolicy'
import Ui5Link from './Ui5Link.vue'
import { createUi5ListItemBasePropertyApi } from './ui5ListItemBaseApi'
import Ui5Menu from './Ui5Menu.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5FeedListItemProps>(), {
  visible: true,
  type: 'Inactive',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  icon: null,
  iconDisplayShape: 'Circle',
  iconInitials: '',
  iconSize: 'S',
  activeIcon: null,
  sender: null,
  text: null,
  moreLabel: null,
  lessLabel: null,
  info: null,
  timestamp: null,
  senderActive: true,
  iconActive: true,
  iconDensityAware: true,
  showIcon: true,
  convertLinksToAnchorTags: 'None',
  convertedLinksDefaultTarget: '_blank',
  maxCharacters: null,
  disableStyleAttribute: false,
})
const emit = defineEmits<{
  'tap': [event: ReturnType<Ui5ListItemBasePropertyApi<Ui5FeedListItemPublicApi>['fireTap']>]
  'detailTap': [event: ReturnType<Ui5ListItemBasePropertyApi<Ui5FeedListItemPublicApi>['fireDetailTap']>]
  'press': [event: ReturnType<Ui5ListItemBasePropertyApi<Ui5FeedListItemPublicApi>['firePress']>]
  'detailPress': [event: ReturnType<Ui5ListItemBasePropertyApi<Ui5FeedListItemPublicApi>['fireDetailPress']>]
  'senderPress': [event: Ui5FeedListItemEvent<'senderPress'>]
  'iconPress': [event: Ui5FeedListItemEvent<'iconPress'>]
  'update:actions': [value: import('./ui5ListItemBaseApi').Ui5ListItemBaseActionNode[]]
  'update:visible': [value: boolean]
  'update:type': [value: NonNullable<Ui5FeedListItemProps['type']>]
  'update:unread': [value: boolean]
  'update:selected': [value: boolean]
  'update:counter': [value: number | null]
  'update:highlight': [value: NonNullable<Ui5FeedListItemProps['highlight']>]
  'update:highlightText': [value: string]
  'update:navigated': [value: boolean]
  'update:ariaLabelledBy': [value: string[]]
  'update:icon': [value: string | null]
  'update:iconDisplayShape': [value: Ui5FeedListItemProps['iconDisplayShape']]
  'update:iconInitials': [value: string]
  'update:iconSize': [value: Ui5FeedListItemProps['iconSize']]
  'update:activeIcon': [value: string | null]
  'update:sender': [value: string | null]
  'update:text': [value: string | null]
  'update:moreLabel': [value: string | null]
  'update:lessLabel': [value: string | null]
  'update:info': [value: string | null]
  'update:timestamp': [value: string | null]
  'update:senderActive': [value: boolean]
  'update:iconActive': [value: boolean]
  'update:iconDensityAware': [value: boolean]
  'update:showIcon': [value: boolean]
  'update:convertLinksToAnchorTags': [value: Ui5FeedListItemProps['convertLinksToAnchorTags']]
  'update:convertedLinksDefaultTarget': [value: string]
  'update:maxCharacters': [value: number | null]
  'update:disableStyleAttribute': [value: boolean]
}>()
const messages = useUi5Messages(ui5FeedListItemActionsMessages)
const emitEvent = emit as unknown as (eventName: string, value: unknown) => void
const generatedId = useId()
const slots = useSlots()
const id = computed(() => props.id || `ui5-feed-list-item-${generatedId}`)
const root = ref<HTMLLIElement | null>(null)
const actionButton = shallowRef<Ui5ButtonPublicApi | null>(null)
const actionMenu = shallowRef<Ui5MenuPublicApi | null>(null)
const actionApis = shallowReactive(new Map<number, Ui5FeedListItemActionPublicApi>())
const expanded = ref(false)
const pressed = ref(false)
const values = reactive({ ...props })
watch(() => ({ ...props }), next => Object.assign(values, next))
let api!: Ui5FeedListItemPublicApi
let baseApi!: Ui5ListItemBasePropertyApi<Ui5FeedListItemPublicApi>
const effectiveType = computed(() => values.type === 'Navigation' ? 'Active' : baseApi.getEffectiveType())
const textHtml = computed(() => {
  const converted = convertUi5FormattedTextLinks(values.text ?? '', values.convertLinksToAnchorTags, values.convertedLinksDefaultTarget)
  return sanitizeUi5FormattedText(converted, { disableStyleAttribute: values.disableStyleAttribute }).replace(/\n/g, '<br>')
})
const textPlain = computed(() => {
  if (typeof document === 'undefined')
    return (values.text ?? '').replace(/<[^>]*>/g, ' ')
  const template = document.createElement('template')
  template.innerHTML = textHtml.value
  return template.content.textContent ?? ''
})
const characterLimit = computed(() => values.maxCharacters && values.maxCharacters > 0 ? values.maxCharacters : (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 300 : 500))
const isExpandable = computed(() => textPlain.value.length > characterLimit.value)
const displayHtml = computed(() => {
  if (!isExpandable.value || expanded.value)
    return textHtml.value
  let visible = textPlain.value.slice(0, characterLimit.value)
  const lastSpace = visible.lastIndexOf(' ')
  if (lastSpace > characterLimit.value * 0.65)
    visible = visible.slice(0, lastSpace)
  return sanitizeUi5FormattedText(visible)
})
function getActionNodes() {
  const actions = baseApi.getActions()
  if (actions.some(action => !isFeedListItemAction(action)))
    throw new TypeError('FeedListItem actions must be Ui5FeedListItemAction elements.')
  return actions
}
function getVisibleActionNodes() {
  return getActionNodes().filter(action => action.props?.visible !== false)
}
function getActionMenuItems(): Ui5MenuItemSettings[] {
  return getActionNodes().map((action, index) => {
    const actionApi = actionApis.get(index)
    return {
      id: `${id.value}-actionMenu-${index}`,
      key: actionApi?.getKey() ?? String(action.props?.itemKey ?? ''),
      icon: actionApi?.getIcon() ?? String(action.props?.icon ?? ''),
      text: actionApi?.getText() ?? String(action.props?.text ?? ''),
      visible: actionApi?.getVisible() ?? action.props?.visible !== false,
      enabled: actionApi?.getEnabled() ?? action.props?.enabled !== false,
    }
  })
}
const rowClasses = computed(() => [
  'sapMLIB',
  'sapMLIB-CTX',
  'sapMLIBShowSeparator',
  'sapMFeedListItemTitleDiv',
  'sapMFeedListShowSeparatorsAll',
  typeof window === 'undefined' || !window.matchMedia?.('(pointer: coarse)')?.matches ? 'sapMLIBFocusable' : undefined,
  `sapMLIBType${effectiveType.value}`,
  baseApi.isActionable(true) && ['sapMLIBActionable', 'sapMLIBHoverable'],
  values.selected && 'sapMLIBSelected',
  values.unread && 'sapMLIBUnread',
  pressed.value && 'sapMLIBActive',
])
const figureSizeClass = computed(() => `sapMFeedListItemFigure${values.iconSize}`)

function setProperty(name: Ui5FeedListItemProperty | Ui5ListItemBaseProperty, value: string | number | boolean | null) {
  Object.assign(values, { [name]: value })
  if (name === 'text')
    expanded.value = false
  emitEvent(`update:${name}`, value)
  return api
}
type ListenerHandler = (event: never, data?: unknown) => unknown
const listeners: Record<'senderPress' | 'iconPress', Array<{ handler: ListenerHandler, listener?: unknown, data?: unknown }>> = { senderPress: [], iconPress: [] }
function fire(name: 'senderPress' | 'iconPress') {
  const element = name === 'senderPress' ? root.value?.querySelector<HTMLElement>(`.sapMFeedListItemTextName`) ?? null : root.value?.querySelector<HTMLElement>('.sapMFeedListItemFigure') ?? null
  const parameters = Object.freeze({ domRef: element, getDomRef: () => element })
  const event = Object.freeze({ type: name, target: api, parameters, getId: () => name, getSource: () => api, getParameter: (key: 'domRef' | 'getDomRef') => parameters[key], getParameters: () => parameters }) as Ui5FeedListItemEvent<typeof name>
  emitEvent(name, event)
  for (const entry of listeners[name])
    entry.handler.call(entry.listener ?? api, event as never, entry.data)
}
function attach(name: 'senderPress' | 'iconPress', dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) {
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler : handlerOrListener
  if (typeof handler === 'function')
    listeners[name].push({ handler: handler as ListenerHandler, listener: typeof dataOrHandler === 'function' ? handlerOrListener : listener, data: typeof dataOrHandler === 'function' ? undefined : dataOrHandler })
  return api
}
function detach(name: 'senderPress' | 'iconPress', handler: Ui5FeedListItemEventHandler<'senderPress'> | Ui5FeedListItemEventHandler<'iconPress'>, listener?: unknown) {
  listeners[name] = listeners[name].filter(entry => entry.handler !== handler || (listener !== undefined && entry.listener !== listener))
  return api
}
baseApi = createUi5ListItemBasePropertyApi(values, setProperty, () => api, () => '', next => emit('update:ariaLabelledBy', next), {}, () => slots.actions?.() ?? [], (eventName: Ui5ListItemBaseEventName, event) => emit(eventName as never, event as never), actions => emit('update:actions', actions))

function isFeedListItemAction(action: Ui5ListItemBaseActionNode) {
  const component = typeof action.type === 'object' && action.type !== null
    ? action.type as { name?: string, __name?: string }
    : undefined
  return ['Ui5FeedListItemAction', 'FeedListItemAction'].includes(component?.name ?? component?.__name ?? '')
}

function renderAction(action: Ui5ListItemBaseActionNode, index: number) {
  return cloneVNode(action, {
    onVnodeMounted: (vnode: Ui5ListItemBaseActionNode) => {
      const actionApi = vnode.component?.exposed as Ui5FeedListItemActionPublicApi | undefined
      if (actionApi)
        actionApis.set(index, actionApi)
    },
    onVnodeUpdated: (vnode: Ui5ListItemBaseActionNode) => {
      const actionApi = vnode.component?.exposed as Ui5FeedListItemActionPublicApi | undefined
      if (actionApi)
        actionApis.set(index, actionApi)
    },
    onVnodeUnmounted: () => actionApis.delete(index),
  })
}

async function openActionMenu() {
  await nextTick()
  actionMenu.value?.setItems(getActionMenuItems())
  actionMenu.value?.openBy(actionButton.value)
}

function onActionMenuItemSelected(event: Ui5MenuEvent<'itemSelected', { item: Ui5MenuItemPublicApi }>) {
  const itemId = event.getParameter('item').getId()
  const index = Number(itemId.slice(`${id.value}-actionMenu-`.length))
  actionApis.get(index)?.firePress({ item: api })
}
const suffixes = ['Icon', 'IconDisplayShape', 'IconInitials', 'IconSize', 'ActiveIcon', 'Sender', 'Text', 'MoreLabel', 'LessLabel', 'Info', 'Timestamp', 'SenderActive', 'IconActive', 'IconDensityAware', 'ShowIcon', 'ConvertLinksToAnchorTags', 'ConvertedLinksDefaultTarget', 'MaxCharacters', 'DisableStyleAttribute'] as const
const keys = ['icon', 'iconDisplayShape', 'iconInitials', 'iconSize', 'activeIcon', 'sender', 'text', 'moreLabel', 'lessLabel', 'info', 'timestamp', 'senderActive', 'iconActive', 'iconDensityAware', 'showIcon', 'convertLinksToAnchorTags', 'convertedLinksDefaultTarget', 'maxCharacters', 'disableStyleAttribute'] as const
const propertyApi = Object.fromEntries(keys.flatMap((key, index) => {
  const suffix = suffixes[index]!
  return [[`get${suffix}`, () => values[key]], [`set${suffix}`, (value: unknown) => setProperty(key, value as never)]]
}))
api = {
  getId: () => id.value,
  getDomRef: () => values.visible ? root.value : null,
  getMetadata: () => ui5FeedListItemMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5FeedListItemMetadata.isA(name),
  toString: () => `Element sap.m.FeedListItem#${id.value}`,
  getProperty: name => values[name] as string | number | boolean | null,
  setProperty: (name, value) => setProperty(name, value),
  attachSenderPress: ((handlerOrData: unknown, handlerOrListener?: unknown, listener?: unknown) => attach('senderPress', handlerOrData, handlerOrListener, listener)) as Ui5FeedListItemPublicApi['attachSenderPress'],
  detachSenderPress: (handler, listener) => detach('senderPress', handler, listener),
  attachIconPress: ((handlerOrData: unknown, handlerOrListener?: unknown, listener?: unknown) => attach('iconPress', handlerOrData, handlerOrListener, listener)) as Ui5FeedListItemPublicApi['attachIconPress'],
  detachIconPress: (handler, listener) => detach('iconPress', handler, listener),
  ...propertyApi,
  ...baseApi,
} as Ui5FeedListItemPublicApi
defineExpose(withUi5ControlBase(api, ui5FeedListItemMetadata, { instance: getCurrentInstance() }))

function handleClick(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('.sapMFeedListItemFigure')) {
    return
  }
  // The sender Link fires senderPress itself; the expand/collapse Link toggles the text. Neither is a row press.
  if (event.target instanceof Element && event.target.closest('.sapMFeedListItemTextName, .sapMFeedListItemLinkExpandCollapse'))
    return
  baseApi.fireTap()
  if (baseApi.isActionable())
    baseApi.firePress()
}
</script>

<template>
  <li v-if="!values.visible" :id="`sap-ui-invisible-${id}`" :data-sap-ui="`sap-ui-invisible-${id}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
  <li v-else v-bind="$attrs" :id="id" ref="root" :class="rowClasses" role="listitem" tabindex="-1" :aria-labelledby="values.ariaLabelledBy.length ? values.ariaLabelledBy.join(' ') : undefined" :aria-current="values.navigated ? 'true' : undefined" @click="handleClick" @pointerdown="pressed = baseApi.isActionable()" @pointerup="pressed = false" @pointerleave="pressed = false" @keyup="pressed = false">
    <div v-if="values.highlight && values.highlight !== 'None'" class="sapMLIBHighlight" :class="`sapMLIBHighlight${values.highlight}`" />
    <Ui5ListItemSelectionControl :item-id="id" position="leading" :selected="Boolean(values.selected)" :selectable="baseApi.isSelectable()" @select="baseApi.setSelected($event)" />
    <div class="sapMLIBContent">
      <div class="sapMFeedListItem">
        <figure v-if="values.showIcon" class="sapMFeedListItemFigure" :class="[figureSizeClass, !values.icon && 'sapMFeedListItemIsDefaultIcon']">
          <Ui5Avatar :id="`${id}-avatar`" :class="values.iconActive ? 'sapMFeedListItemImage' : 'sapMFeedListItemImageInactive'" :src="pressed && values.activeIcon ? values.activeIcon : values.icon" :initials="values.iconInitials" :display-shape="values.iconDisplayShape" :display-size="values.iconSize" :enabled="values.iconActive" decorative @press="fire('iconPress')" />
        </figure>
        <div class="sapMFeedListItemText" :class="values.showIcon && `sapMFeedListItemHasFigure sapMFeedListItemHasFigure${values.iconSize}`">
          <div :id="`${id}-text`" class="sapMFeedListItemTextText sapUiSelectable">
            <!-- FeedListItemRenderer / _getLinkSender(true): a sap.m.Link with the sender and the COLON text, enabled by senderActive. -->
            <span v-if="values.sender" :id="`${id}-name`" class="sapMFeedListItemTextName sapUiSelectable"><Ui5Link :id="`${id}-senderLink`" :text="`${values.sender}${getUi5FeedListItemMessage('COLON')}`" :enabled="values.senderActive" @press="fire('senderPress')" /></span>
            <span :id="`${id}-realtext`" class="sapMFeedListItemTextString sapMFeedListItemText sapUiSelectable" v-html="displayHtml" />
            <span v-if="isExpandable" class="sapMFeedListItemTextString"> ... </span>
            <!-- _getLinkExpandCollapse: a sap.m.Link with the localized TEXT_SHOW_MORE / TEXT_SHOW_LESS unless moreLabel/lessLabel are set. -->
            <Ui5Link v-if="isExpandable" :id="`${id}-expandCollapse`" class="sapMFeedListItemLinkExpandCollapse" :text="expanded ? (values.lessLabel || getUi5FeedListItemMessage('TEXT_SHOW_LESS')) : (values.moreLabel || getUi5FeedListItemMessage('TEXT_SHOW_MORE'))" @press="expanded = !expanded" />
          </div>
          <p v-if="values.info || values.timestamp" class="sapMFeedListItemFooter sapUiSelectable">
            <span v-if="values.info" :id="`${id}-info`" class="sapMFeedListItemInfoText sapUiSelectable" :class="{ 'sapMFeedListItem-Unread': values.unread }">{{ values.info }}</span>
            <span v-if="values.info && values.timestamp">&nbsp;&nbsp;·&nbsp;&nbsp;</span>
            <span v-if="values.timestamp" :id="`${id}-timestamp`" class="sapMFeedListItemTimestampText sapUiSelectable" :class="{ 'sapMFeedListItem-Unread': values.unread }">{{ values.timestamp }}</span>
          </p>
        </div>
        <div v-if="getVisibleActionNodes().length" :id="`${id}-action-button`" class="sapMFeedListItemActionButton">
          <Ui5Button :id="`${id}-actionButton`" ref="actionButton" icon="sap-icon://overflow" type="Transparent" :aria-label="messages.moreActions" aria-has-popup="menu" @press="openActionMenu" />
        </div>
      </div>
      <div v-if="getActionNodes().length" style="display: none" aria-hidden="true">
        <component :is="renderAction(action, index)" v-for="(action, index) in getActionNodes()" :key="action.key ?? index" />
      </div>
    </div>
    <Ui5Menu :id="`${id}-actionMenu`" ref="actionMenu" :items="getActionMenuItems()" @item-selected="onActionMenuItemSelected" />
    <Ui5ListItemSelectionControl :item-id="id" position="trailing" :selected="Boolean(values.selected)" :selectable="baseApi.isSelectable()" @select="baseApi.setSelected($event)" />
  </li>
</template>
