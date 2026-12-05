<script setup lang="ts">
import type { Ui5ActionListItemProperty, Ui5ActionListItemProps, Ui5ActionListItemPublicApi } from './ui5ActionListItem'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseActionNode, Ui5ListItemBaseEvent } from './ui5ListItemBaseApi'
import { computed, getCurrentInstance, reactive, ref, useId, useSlots, watch } from 'vue'
import { ui5ActionListItemMetadata } from './ui5ActionListItemMetadata'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import Ui5ListItemActions from './Ui5ListItemActions.vue'
import { createUi5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ActionListItemProps>(), {
  id: undefined,
  visible: true,
  type: 'Active',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  text: null,
})
const emit = defineEmits<{
  'update:text': [value: string | null]
  'update:visible': [value: boolean | null]
  'update:type': [value: Ui5ActionListItemProps['type'] | null]
  'update:unread': [value: boolean | null]
  'update:selected': [value: boolean | null]
  'update:counter': [value: number | null]
  'update:highlight': [value: Ui5ActionListItemProps['highlight'] | null]
  'update:highlightText': [value: string | null]
  'update:navigated': [value: boolean | null]
  'update:ariaLabelledBy': [value: string[]]
  'press': [event: Ui5ListItemBaseEvent<Ui5ActionListItemPublicApi>]
  'tap': [event: Ui5ListItemBaseEvent<Ui5ActionListItemPublicApi>]
  'detailTap': [event: Ui5ListItemBaseEvent<Ui5ActionListItemPublicApi>]
  'detailPress': [event: Ui5ListItemBaseEvent<Ui5ActionListItemPublicApi>]
  'update:actions': [value: Ui5ListItemBaseActionNode[]]
}>()

const generatedId = useId()
const slots = useSlots()
const values = reactive({ ...props })
const root = ref<HTMLElement | null>(null)
const active = ref(false)
const styleClasses = ref<string[]>([])
watch(() => ({ ...props }), next => Object.assign(values, next))
const id = computed(() => values.id || `ui5-action-list-item-${generatedId}`)
const highlightClass = computed(() => values.highlight && values.highlight !== 'None' ? `sapMLIBHighlight${values.highlight}` : undefined)

function getProperty(name: Ui5ActionListItemProperty) {
  return values[name] as string | number | boolean | null
}

let publicApi!: Ui5ActionListItemPublicApi
function setProperty(name: Ui5ActionListItemProperty, value: string | number | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}

const listItemBaseApi = createUi5ListItemBasePropertyApi(
  values,
  setProperty,
  () => publicApi,
  () => 'None',
  value => emit('update:ariaLabelledBy', value),
  {},
  () => slots.actions?.() ?? [],
  (eventName, event) => emit(eventName as never, event as never),
  actions => emit('update:actions', actions),
)
const itemTypeClass = computed(() => `sapMLIBType${listItemBaseApi.getEffectiveType()}`)

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => publicApi,
)

function press() {
  if (values.visible) {
    publicApi.fireTap()
    publicApi.firePress()
  }
}

function handleNavigationPress() {
  listItemBaseApi.fireTap()
  listItemBaseApi.firePress()
}

function handleRowClick(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('.sapMLIBImgNav'))
    return
  press()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    press()
  }
}

publicApi = {
  getId: () => id.value,
  getDomRef: () => values.visible ? root.value : null,
  getMetadata: () => ui5ActionListItemMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5ActionListItemMetadata.isA(name),
  toString: () => `Element sap.m.ActionListItem#${id.value}`,
  ...listItemBaseApi,
  getProperty,
  setProperty,
  ...styleClassApi,
  getText: () => values.text,
  setText: value => setProperty('text', value),
  getMode: () => 'None',
  getContentAnnouncement: () => values.text,
  press,
}
defineExpose(withUi5ControlBase(publicApi, ui5ActionListItemMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <li
    v-if="!values.visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <li
    v-else
    v-bind="$attrs"
    :id="id"
    ref="root"
    class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBFocusable sapMLIBActionable sapMLIBHoverable sapMALI"
    :class="[styleClasses, itemTypeClass, { sapMLIBUnread: values.unread, sapMLIBActive: active }]"
    role="listitem"
    tabindex="-1"
    @click="handleRowClick"
    @keydown="onKeydown"
    @pointerdown="active = true"
    @pointerup="active = false"
    @pointerleave="active = false"
  >
    <div v-if="highlightClass" class="sapMLIBHighlight" :class="highlightClass" />
    <div :id="`${id}-content`" class="sapMLIBContent">
      <div v-if="values.text" class="sapMALIText">
        {{ values.text }}
      </div>
    </div>
    <Ui5ListItemActions :id="id" :actions="listItemBaseApi.getActions()" :list-item="publicApi" @navigate-press="handleNavigationPress" />
    <div v-if="values.navigated" class="sapMLIBNavigated" />
  </li>
</template>

<style>
.sapMALI {
  padding: 0;
}

html.sap-desktop .sapMList .sapMLIB.sapMALI:hover:not(.sapMLIBActive) > .sapMLIBContent,
html.sapUI5Scope .sapMList .sapMLIB.sapMALI:hover:not(.sapMLIBActive) > .sapMLIBContent {
  background: var(--sapList_Hover_Background);
}
</style>
