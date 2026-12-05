<script setup lang="ts">
import type { Ui5DisplayListItemProperty, Ui5DisplayListItemProps, Ui5DisplayListItemPublicApi } from './ui5DisplayListItem'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseActionNode, Ui5ListItemBaseEvent } from './ui5ListItemBaseApi'
import { computed, getCurrentInstance, reactive, ref, useId, useSlots, watch } from 'vue'
import Ui5ListItemSelectionControl from './internal/Ui5ListItemSelectionControl.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { ui5DisplayListItemMetadata } from './ui5DisplayListItemMetadata'
import Ui5ListItemActions from './Ui5ListItemActions.vue'
import { createUi5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5DisplayListItemProps>(), {
  visible: true,
  type: 'Inactive',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  label: null,
  value: null,
  valueTextDirection: 'Inherit',
})
const emit = defineEmits<{
  'tap': [event: Ui5ListItemBaseEvent<Ui5DisplayListItemPublicApi>]
  'detailTap': [event: Ui5ListItemBaseEvent<Ui5DisplayListItemPublicApi>]
  'press': [event: Ui5ListItemBaseEvent<Ui5DisplayListItemPublicApi>]
  'detailPress': [event: Ui5ListItemBaseEvent<Ui5DisplayListItemPublicApi>]
  'update:actions': [value: Ui5ListItemBaseActionNode[]]
  'update:visible': [value: boolean]
  'update:type': [value: Ui5DisplayListItemProps['type']]
  'update:unread': [value: boolean]
  'update:selected': [value: boolean]
  'update:counter': [value: number | null]
  'update:highlight': [value: Ui5DisplayListItemProps['highlight']]
  'update:highlightText': [value: string]
  'update:navigated': [value: boolean]
  'update:ariaLabelledBy': [value: string[]]
  'update:label': [value: string | null]
  'update:value': [value: string | null]
  'update:valueTextDirection': [value: Ui5DisplayListItemProps['valueTextDirection']]
}>()

const generatedId = useId()
const slots = useSlots()
const values = reactive({ ...props })
const root = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
watch(() => ({ ...props }), next => Object.assign(values, next))
const id = computed(() => values.id || `ui5-display-list-item-${generatedId}`)
const highlightClass = computed(() => values.highlight && values.highlight !== 'None' ? `sapMLIBHighlight${values.highlight}` : undefined)

function getProperty(name: Ui5DisplayListItemProperty) {
  return values[name] as string | number | boolean | null
}

let publicApi!: Ui5DisplayListItemPublicApi
function setProperty(name: Ui5DisplayListItemProperty, value: string | number | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}

function getContentAnnouncement() {
  return `${values.label} ${values.value}`
}

const listItemBaseApi = createUi5ListItemBasePropertyApi(
  values,
  setProperty,
  () => publicApi,
  () => '',
  value => emit('update:ariaLabelledBy', value),
  {},
  () => slots.actions?.() ?? [],
  (eventName, event) => emit(eventName as never, event as never),
  actions => emit('update:actions', actions),
)
const itemTypeClass = computed(() => {
  const effectiveType = listItemBaseApi.getEffectiveType()
  return effectiveType.startsWith('Detail') ? undefined : `sapMLIBType${effectiveType}`
})

function handleNavigationPress() {
  listItemBaseApi.fireTap()
  listItemBaseApi.firePress()
}

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => publicApi,
)

publicApi = {
  getId: () => id.value,
  getDomRef: () => values.visible ? root.value : null,
  getMetadata: () => ui5DisplayListItemMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5DisplayListItemMetadata.isA(name),
  toString: () => `Element sap.m.DisplayListItem#${id.value}`,
  ...listItemBaseApi,
  ...styleClassApi,
  getProperty,
  setProperty,
  getLabel: () => values.label,
  setLabel: value => setProperty('label', value),
  getValue: () => values.value,
  setValue: value => setProperty('value', value),
  getValueTextDirection: () => values.valueTextDirection,
  setValueTextDirection: value => setProperty('valueTextDirection', value),
  getContentAnnouncement,
  getMode: () => '',
}
defineExpose(withUi5ControlBase(publicApi, ui5DisplayListItemMetadata, { instance: getCurrentInstance() }))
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
    class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMDLI sapMLIBFocusable"
    :class="[styleClasses, itemTypeClass, { sapMLIBSelected: values.selected, sapMLIBUnread: values.unread }]"
    role="listitem"
    tabindex="-1"
    :aria-current="values.navigated ? 'true' : undefined"
  >
    <div v-if="highlightClass" class="sapMLIBHighlight" :class="highlightClass" />
    <Ui5ListItemSelectionControl :item-id="id" position="leading" :selected="Boolean(values.selected)" :selectable="listItemBaseApi.isSelectable()" @select="listItemBaseApi.setSelected($event)" />
    <div :id="`${id}-content`" class="sapMLIBContent">
      <label v-if="values.label" class="sapMDLILabel" :for="`${id}-value`">{{ values.label }}</label>
      <div
        v-if="values.value"
        :id="`${id}-value`"
        class="sapMDLIValue"
        :dir="values.valueTextDirection === 'Inherit' ? undefined : values.valueTextDirection.toLowerCase()"
      >
        {{ values.value }}
      </div>
    </div>
    <div v-if="values.counter" :id="`${id}-counter`" class="sapMLIBCounter" :aria-label="String(values.counter)">
      {{ values.counter }}
    </div>
    <Ui5ListItemActions :id="id" :actions="listItemBaseApi.getActions()" :list-item="publicApi" @navigate-press="handleNavigationPress" />
    <div v-if="values.navigated" class="sapMLIBNavigated" />
    <Ui5ListItemSelectionControl :item-id="id" position="trailing" :selected="Boolean(values.selected)" :selectable="listItemBaseApi.isSelectable()" @select="listItemBaseApi.setSelected($event)" />
  </li>
</template>
