<script setup lang="ts">
import type { Ui5ListItemBaseEvent, Ui5ListItemBaseProperty, Ui5ListItemBasePropertyValue } from './ui5ListItemBaseApi'
import type { Ui5ObjectListItemProps, Ui5ObjectListItemPublicApi } from './ui5ObjectListItem'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, inject, onMounted, onUpdated, reactive, ref, toRaw, useId, useSlots, watch } from 'vue'
import Ui5ListItemSelectionControl from './internal/Ui5ListItemSelectionControl.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Image from './Ui5Image.vue'
import { ui5ListBaseItemActionPressKey, ui5ListBaseListItemContextKey } from './ui5ListBaseActionContext'
import Ui5ListItemActions from './Ui5ListItemActions.vue'
import { createUi5ListItemBasePropertyApi, getListItemBaseMessage } from './ui5ListItemBaseApi'
import Ui5ObjectAttribute from './Ui5ObjectAttribute.vue'
import { ui5ObjectListItemMetadata } from './ui5ObjectListItemMetadata'
import Ui5ObjectMarker from './Ui5ObjectMarker.vue'
import Ui5ObjectNumber from './Ui5ObjectNumber.vue'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'
import Ui5Text from './Ui5Text.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ObjectListItemProps>(), {
  visible: true,
  type: 'Inactive',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  title: null,
  number: null,
  numberUnit: null,
  intro: null,
  icon: null,
  activeIcon: null,
  iconDensityAware: true,
  markFavorite: null,
  markFlagged: null,
  showMarkers: null,
  numberState: 'None',
  titleTextDirection: 'Inherit',
  introTextDirection: 'Inherit',
  numberTextDirection: 'Inherit',
  markLocked: false,
  attributes: () => [],
  firstStatus: null,
  secondStatus: null,
  markers: () => [],
})
const emit = defineEmits<{
  'press': [event: Ui5ListItemBaseEvent<Ui5ObjectListItemPublicApi>]
  'tap': [event: Ui5ListItemBaseEvent<Ui5ObjectListItemPublicApi>]
  'detailPress': [event: Ui5ListItemBaseEvent<Ui5ObjectListItemPublicApi>]
  'detailTap': [event: Ui5ListItemBaseEvent<Ui5ObjectListItemPublicApi>]
  'update:title': [value: string | null]
  'update:number': [value: string | null]
  'update:numberUnit': [value: string | null]
  'update:intro': [value: string | null]
  'update:icon': [value: string | null]
  'update:numberState': [value: Ui5ObjectListItemProps['numberState']]
  'update:attributes': [value: Ui5ObjectListItemProps['attributes']]
  'update:visible': [value: boolean]
  'update:selected': [value: boolean]
}>()
const uid = useId()
const id = props.id || `ui5-object-list-item-${uid}`
const values = reactive({ ...props })
const root = ref<HTMLElement | null>(null)
const slots = useSlots()
const pressed = ref(false)
watch(() => ({ ...props }), value => Object.assign(values, value))
const introDirection = computed(() => values.introTextDirection === 'Inherit' ? undefined : values.introTextDirection.toLowerCase())
const numberDirection = computed(() => values.numberTextDirection === 'Inherit' ? undefined : values.numberTextDirection.toLowerCase())
const iconSource = computed(() => pressed.value && values.activeIcon ? values.activeIcon : values.icon)
const iconInfo = computed(() => iconSource.value?.startsWith('sap-icon://') ? sapIconRegistry[iconSource.value.slice('sap-icon://'.length).split('/').at(-1) ?? ''] : undefined)
const iconUrl = computed(() => iconSource.value && !iconSource.value.startsWith('sap-icon://') ? iconSource.value : undefined)
const markers = computed(() => {
  if (values.markers.length)
    return values.markers
  if (!values.showMarkers)
    return []
  if (values.markFavorite || values.markFlagged || values.markLocked) {
    return [
      values.markFavorite && { type: 'Favorite' as const, visibility: 'IconOnly' as const },
      values.markFlagged && { type: 'Flagged' as const, visibility: 'IconOnly' as const },
      values.markLocked && { type: 'Locked' as const, visibility: 'IconOnly' as const },
    ].filter(Boolean) as NonNullable<Ui5ObjectListItemProps['markers']>
  }
  return []
})
// Stable ids so the item can reference its aggregated controls (ObjectListItemRenderer#getAriaLabelledBy).
const attributeItems = computed(() => values.attributes.map((attribute, index) => ({ ...attribute, id: attribute.id || `${id}-attribute-${index}` })))
const statusItem = (status: Ui5ObjectListItemProps['firstStatus'], name: string) => status ? { ...status, id: status.id || `${id}-${name}` } : null
const firstStatusItem = computed(() => statusItem(values.firstStatus, 'firstStatus'))
const secondStatusItem = computed(() => statusItem(values.secondStatus, 'secondStatus'))
const markerItems = computed(() => markers.value.filter(marker => marker.visible !== false).map((marker, index) => ({ ...marker, id: marker.id || `${id}-marker-${index}` })))
const isAttributeEmpty = (attribute: { title?: string | null, text?: string | null }) => !attribute.title && !attribute.text
const isStatusEmpty = (status: { text?: string | null, title?: string | null, icon?: string | null } | null) => !status || (!status.text && !status.title && !status.icon)
const rows = computed(() => {
  const attributes = attributeItems.value.filter(attribute => attribute.visible !== false && !isAttributeEmpty(attribute))
  const statuses = [
    markerItems.value.length ? markerItems.value : null,
    firstStatusItem.value,
    secondStatusItem.value,
  ].filter(status => status && (Array.isArray(status) ? status.length > 0 : !isStatusEmpty(status)))
  const count = Math.max(attributes.length, statuses.length)
  return Array.from({ length: count }, (_, index) => ({ attribute: attributes[index], status: statuses[index] }))
})
const listContext = inject(ui5ListBaseListItemContextKey, null)
const listBaseActionContext = inject(ui5ListBaseItemActionPressKey, null)
const localeLanguage = useUi5LocaleLanguage()
const markerLabelIds = ref<string[]>([])
function updateMarkerLabelIds() {
  const ids = markerItems.value.flatMap(marker => [`${marker.id}-text-icon`, `${marker.id}-text`]).filter(markerId => document.getElementById(markerId))
  if (ids.join(' ') !== markerLabelIds.value.join(' '))
    markerLabelIds.value = ids
}
onMounted(updateMarkerLabelIds)
onUpdated(updateMarkerLabelIds)
const ariaLabelledBy = computed(() => [
  ...values.ariaLabelledBy,
  values.intro && `${id}-intro`,
  values.title && `${id}-titleText`,
  values.number && `${id}-ObjectNumber`,
  ...attributeItems.value.filter(attribute => !isAttributeEmpty(attribute)).map(attribute => attribute.id),
  !isStatusEmpty(firstStatusItem.value) && firstStatusItem.value?.id,
  !isStatusEmpty(secondStatusItem.value) && secondStatusItem.value?.id,
  ...markerLabelIds.value,
].filter(Boolean).join(' ') || undefined)
let api!: Ui5ObjectListItemPublicApi
function updateProperty(name: Ui5ListItemBaseProperty | 'title' | 'number' | 'numberUnit' | 'intro' | 'icon' | 'numberState', value: Ui5ListItemBasePropertyValue) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return api
}
function setAttributes(next: Ui5ObjectListItemProps['attributes']) {
  values.attributes = [...(next ?? [])]
  emit('update:attributes', [...values.attributes])
}
const baseApi = createUi5ListItemBasePropertyApi(
  values,
  updateProperty,
  () => api,
  () => '',
  (next) => { values.ariaLabelledBy = [...next] },
  { getAriaRole: () => 'list', getShowUnread: () => true },
  () => slots.actions?.() ?? [],
  (type, event) => emit(type as never, event as never),
)
api = {
  getId: () => id,
  getDomRef: () => root.value,
  getMetadata: () => ui5ObjectListItemMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5ObjectListItemMetadata.isA(type)) : ui5ObjectListItemMetadata.isA(name),
  ...baseApi,
  getTitle: () => values.title ?? null,
  setTitle: value => updateProperty('title', value),
  getNumber: () => values.number ?? null,
  setNumber: value => updateProperty('number', value),
  getNumberUnit: () => values.numberUnit ?? null,
  setNumberUnit: value => updateProperty('numberUnit', value),
  getIntro: () => values.intro ?? null,
  setIntro: value => updateProperty('intro', value),
  getIcon: () => values.icon ?? null,
  setIcon: value => updateProperty('icon', value),
  getNumberState: () => values.numberState,
  setNumberState: value => updateProperty('numberState', value ?? 'None'),
  getAttributes: () => [...values.attributes],
  addAttribute: (attribute) => {
    setAttributes([...values.attributes, attribute])
    return api
  },
  insertAttribute: (attribute, index) => {
    const next = [...values.attributes]
    next.splice(Math.max(0, Math.min(index, next.length)), 0, attribute)
    setAttributes(next)
    return api
  },
  removeAttribute: (attribute) => {
    const index = typeof attribute === 'number' ? attribute : values.attributes.findIndex(item => toRaw(item) === toRaw(attribute))
    if (index < 0 || index >= values.attributes.length)
      return null
    const next = [...values.attributes]
    const [removed] = next.splice(index, 1)
    setAttributes(next)
    return removed ?? null
  },
  removeAllAttributes: () => {
    const removed = [...values.attributes]
    setAttributes([])
    return removed
  },
}
function handleClick() {
  api.fireTap()
  if (api.isActionable())
    api.firePress()
}
function handleNavigationPress() {
  api.fireTap()
  api.firePress()
}
const rowClasses = computed(() => {
  const type = api.getEffectiveType()
  return [
    'sapMLIB',
    'sapMLIB-CTX',
    'sapMLIBShowSeparator',
    ((listBaseActionContext?.getItemActionCount() ?? -1) === -1 || !type.startsWith('Detail')) && `sapMLIBType${type}`,
    api.isActionable(true) && ['sapMLIBActionable', 'sapMLIBHoverable'],
    api.getSelected() && 'sapMLIBSelected',
    listContext?.getShowUnread() && values.unread && 'sapMLIBUnread',
    'sapMLIBFocusable',
    'sapMObjLItem',
    'sapMObjLListModeDiv',
    pressed.value && 'sapMLIBActive',
  ]
})
defineExpose(withUi5ControlBase(api, ui5ObjectListItemMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <li
    v-if="!values.visible" :id="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true"
  />
  <li
    v-else :id="id" ref="root" v-bind="$attrs"
    :class="rowClasses"
    role="listitem"
    tabindex="-1"
    :aria-labelledby="ariaLabelledBy"
    :aria-current="values.navigated ? 'true' : undefined"
    @click="handleClick" @keydown.enter.prevent="handleClick" @keydown.space.prevent="handleClick"
    @pointerdown="pressed = api.isActionable()" @pointerup="pressed = false" @pointerleave="pressed = false"
  >
    <div v-if="values.highlight !== 'None'" class="sapMLIBHighlight" :class="`sapMLIBHighlight${values.highlight}`" />
    <Ui5ListItemSelectionControl :item-id="id" position="leading" :selected="baseApi.getSelected()" :selectable="baseApi.isSelectable()" @select="baseApi.setSelected($event)" />
    <div :id="`${id}-content`" class="sapMLIBContent">
      <div v-if="values.intro" :id="`${id}-intro`" class="sapMObjLIntro">
        <span :dir="introDirection">{{ values.intro }}</span>
      </div>
      <div class="sapMObjLTopRow">
        <div v-if="values.icon" class="sapMObjLIconDiv">
          <Ui5Image v-if="iconUrl" :id="`${id}-img`" class="sapMObjLIcon" :src="iconUrl" :density-aware="values.iconDensityAware" decorative />
          <span
            v-else-if="iconInfo" :id="`${id}-img`" role="presentation" aria-hidden="true" :data-sap-ui-icon-content="iconInfo.content"
            class="sapUiIcon sapMObjLIcon" :class="{ sapUiIconMirrorInRTL: !iconInfo.suppressMirroring }"
            style="font-family: SAP-icons; width: 2.5rem; height: 2.5rem; line-height: 2.5rem; font-size: 2.5rem;"
          />
        </div>
        <div class="sapMObjLNumberDiv">
          <Ui5ObjectNumber v-if="values.number" :id="`${id}-ObjectNumber`" :number="values.number" :number-unit="values.numberUnit" :state="values.numberState" :text-direction="values.numberTextDirection" :text-align="numberDirection === 'rtl' ? 'Left' : 'Right'" emphasized />
        </div>
        <div style="display: flex; overflow: hidden;">
          <Ui5Text v-if="values.title" :id="`${id}-titleText`" class="sapMObjLTitle" :text="values.title" :text-direction="values.titleTextDirection" :max-lines="2" />
        </div>
      </div>
      <div style="clear: both;" />
      <div v-if="rows.length || values.showMarkers || values.markLocked" class="sapMObjLBottomRow">
        <div v-for="(row, index) in rows" :key="index" class="sapMObjLAttrRow">
          <div v-if="row.attribute" class="sapMObjLAttrDiv" :class="{ sapMObjAttrWithMarker: Array.isArray(row.status) }" :style="row.status ? undefined : { width: '100%' }">
            <Ui5ObjectAttribute v-bind="row.attribute" :id="row.attribute.id" />
          </div>
          <div v-if="row.status" class="sapMObjLStatusDiv" :class="{ sapMObjStatusMarker: Array.isArray(row.status) }" :style="row.attribute ? undefined : { width: '100%' }">
            <template v-if="Array.isArray(row.status)">
              <Ui5ObjectMarker v-for="marker in row.status" :key="marker.id" v-bind="marker" />
            </template>
            <template v-else>
              <Ui5ObjectStatus v-bind="row.status" />
            </template>
          </div>
        </div>
        <slot name="attributes" />
        <slot name="firstStatus" />
        <slot name="secondStatus" />
        <slot name="markers" />
      </div>
    </div>
    <div v-if="values.counter" :id="`${id}-counter`" class="sapMLIBCounter" :aria-label="getListItemBaseMessage(localeLanguage, 'LIST_ITEM_COUNTER').replace('{0}', String(values.counter))">
      {{ values.counter }}
    </div>
    <Ui5ListItemActions :id="id" :actions="api.getActions()" :list-item="api" @navigate-press="handleNavigationPress" />
    <div v-if="values.navigated" class="sapMLIBNavigated" />
    <Ui5ListItemSelectionControl :item-id="id" position="trailing" :selected="baseApi.getSelected()" :selectable="baseApi.isSelectable()" @select="baseApi.setSelected($event)" />
  </li>
</template>
