<script setup lang="ts">
import type { PropType, VNodeChild } from 'vue'
import type { Ui5CustomListItemActionNode, Ui5CustomListItemEvent, Ui5CustomListItemProperty, Ui5CustomListItemProps, Ui5CustomListItemPublicApi } from './ui5CustomListItem'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps } from './ui5ListItemBase'
import type { Ui5ListItemBaseEventName, Ui5ListItemBaseProperty, Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, defineComponent, Fragment, getCurrentInstance, h, inject, reactive, ref, shallowRef, useId, useSlots } from 'vue'
import Ui5ListItemSelectionControl from './internal/Ui5ListItemSelectionControl.vue'
import { syncUi5PropChanges } from './internal/useUi5PropState'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5GridListItemMetadata } from './ui5GridList'
import { ui5ListBaseItemActionPressKey, ui5ListBaseListItemContextKey } from './ui5ListBaseActionContext'
import Ui5ListItemActions from './Ui5ListItemActions.vue'
import { createUi5ListItemBasePropertyApi, getListItemBaseMessage } from './ui5ListItemBaseApi'

/**
 * sap.f.GridListItem (SAPUI5 1.153 GridListItemRenderer): a ListItemBase whose `content` (default slot) sits in the
 * `sapFGLIWrapper` below the `-gridListItemToolbar`. The toolbar holds the leading selection control (MultiSelect,
 * SingleSelectLeft), a spacer, the counter, the type indicators and the trailing selection / delete control; it renders
 * only with a counter, a selection or delete mode, or a type other than Inactive / Active. `highlight` adds the colored bar.
 * Inside a Ui5GridList the item takes part in the ListBase selection, press, growing and keyboard handling.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ListItemBaseProps>(), {
  id: undefined,
  visible: true,
  type: 'Inactive',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
})
const emit = defineEmits<{
  'tap': [event: Ui5CustomListItemEvent]
  'detailTap': [event: Ui5CustomListItemEvent]
  'press': [event: Ui5CustomListItemEvent]
  'detailPress': [event: Ui5CustomListItemEvent]
  'update:actions': [value: Ui5CustomListItemActionNode[]]
  'update:content': [value: VNodeChild[]]
  'update:visible': [value: boolean]
  'update:type': [value: NonNullable<Ui5CustomListItemProps['type']>]
  'update:unread': [value: boolean]
  'update:selected': [value: boolean]
  'update:counter': [value: number | null]
  'update:highlight': [value: NonNullable<Ui5CustomListItemProps['highlight']>]
  'update:highlightText': [value: string]
  'update:navigated': [value: boolean]
  'update:ariaLabelledBy': [value: string[]]
}>()

const generatedId = useId()
const slots = useSlots()
const values = reactive<Ui5CustomListItemProps>({ ...props })
const root = ref<HTMLElement | null>(null)
const pressed = ref(false)
const contentOverride = shallowRef<VNodeChild[] | null>(null)
syncUi5PropChanges(props, values)
const id = computed(() => values.id || `ui5-grid-list-item-${generatedId}`)
const contentNodes = computed(() => contentOverride.value ?? [])
let publicApi!: Ui5CustomListItemPublicApi
let listItemBaseApi!: Ui5ListItemBasePropertyApi<Ui5CustomListItemPublicApi>
const effectiveType = computed(() => listItemBaseApi.getEffectiveType())
const listBaseActionContext = inject(ui5ListBaseItemActionPressKey, null)
const listContext = inject(ui5ListBaseListItemContextKey, null)
const listMode = computed(() => listContext?.getMode() ?? 'None')
/** GridListItemRenderer#renderToolbar: no toolbar without counter in None / SingleSelectMaster mode for Inactive / Active items. */
const showToolbar = computed(() => Boolean(values.counter) || !['', 'None', 'SingleSelectMaster'].includes(listMode.value) || !['Inactive', 'Active'].includes(values.type ?? 'Inactive'))
const localeLanguage = useUi5LocaleLanguage()
const counterLabel = computed(() => getListItemBaseMessage(localeLanguage.value, 'LIST_ITEM_COUNTER').replace('{0}', String(values.counter)))
const highlightClass = computed(() => values.highlight && values.highlight !== 'None' ? `sapMLIBHighlight${values.highlight}` : undefined)
const rowClasses = computed(() => [
  'sapMLIB',
  'sapMLIB-CTX',
  'sapMLIBShowSeparator',
  'sapFGLI',
  typeof window === 'undefined' || !window.matchMedia?.('(pointer: coarse)')?.matches ? 'sapMLIBFocusable' : undefined,
  // ListItemBaseRenderer: the type class is skipped for Detail types only when the list limits item actions.
  ((listBaseActionContext?.getItemActionCount() ?? -1) === -1 || !effectiveType.value.startsWith('Detail')) && `sapMLIBType${effectiveType.value}`,
  listItemBaseApi.isActionable(true) && ['sapMLIBActionable', 'sapMLIBHoverable'],
  values.selected && 'sapMLIBSelected',
  values.unread && 'sapMLIBUnread',
  pressed.value && 'sapMLIBActive',
])
const VNodeRenderer = defineComponent({
  name: 'Ui5GridListItemVNodeRenderer',
  props: { node: { type: null as unknown as PropType<VNodeChild>, required: true } },
  setup: vnodeProps => () => h(Fragment, null, [vnodeProps.node]),
})

function getContent(): VNodeChild[] {
  return contentOverride.value ? [...contentOverride.value] : slots.default?.() ?? []
}
function getContentAnnouncement() {
  const announcementFromVNode = (node: VNodeChild): string => {
    if (typeof node === 'string' || typeof node === 'number')
      return String(node)
    if (Array.isArray(node))
      return node.map(announcementFromVNode).filter(Boolean).join(' ')
    if (node && typeof node === 'object' && 'props' in node) {
      const props = node.props as Record<string, unknown> | null
      const accessibleText = props?.['aria-label'] ?? props?.ariaLabel ?? props?.text ?? props?.title
      if (typeof accessibleText === 'string' || typeof accessibleText === 'number')
        return String(accessibleText)
      if (typeof node.children === 'string' || typeof node.children === 'number')
        return String(node.children)
      if (Array.isArray(node.children))
        return node.children.map(announcementFromVNode).filter(Boolean).join(' ')
    }
    return ''
  }
  const announcedChildren = getContent().map(announcementFromVNode).filter(Boolean).join(' ').trim()
  return announcedChildren || root.value?.querySelector('.sapMLIBContent')?.textContent?.trim() || ''
}
function getProperty(name: Ui5CustomListItemProperty) {
  return values[name] as string | number | boolean | null
}
function setProperty(name: Ui5CustomListItemProperty | Ui5ListItemBaseProperty, value: string | number | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}
function setContent(content: VNodeChild[]) {
  contentOverride.value = [...content]
  emit('update:content', [...contentOverride.value])
  return publicApi
}
function updateContent(update: (items: VNodeChild[]) => VNodeChild[]) {
  return setContent(update(getContent()))
}
function handleClick(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('.sapMLIBImgNav'))
    return
  if (event.target instanceof Element && event.target.closest('.sapMLIBDetail')) {
    listItemBaseApi.fireDetailTap()
    listItemBaseApi.fireDetailPress()
    return
  }
  listItemBaseApi.fireTap()
  if (listItemBaseApi.isActionable())
    listItemBaseApi.firePress()
}
function handleNavigationPress() {
  listItemBaseApi.fireTap()
  listItemBaseApi.firePress()
}
listItemBaseApi = createUi5ListItemBasePropertyApi(
  values,
  setProperty,
  () => publicApi,
  () => '',
  next => emit('update:ariaLabelledBy', next),
  {},
  () => slots.actions?.() ?? [],
  (eventName: Ui5ListItemBaseEventName, event) => emit(eventName as never, event as never),
  actions => emit('update:actions', actions),
)
publicApi = {
  getId: () => id.value,
  getDomRef: () => values.visible ? root.value : null,
  getMetadata: () => ui5GridListItemMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5GridListItemMetadata.isA(name),
  toString: () => `Element sap.f.GridListItem#${id.value}`,
  getProperty,
  setProperty,
  getContent,
  setContent,
  addContent: content => updateContent(items => [...items, content]),
  insertContent: (content, index) => updateContent((items) => {
    items.splice(Math.max(0, Math.min(items.length, Math.trunc(index))), 0, content)
    return items
  }),
  removeContent: (content) => {
    const items = getContent()
    const index = typeof content === 'number' ? content : items.indexOf(content)
    if (index < 0 || index >= items.length)
      return null
    const [removed] = items.splice(index, 1)
    setContent(items)
    return removed ?? null
  },
  removeAllContent: () => {
    const items = getContent()
    setContent([])
    return items
  },
  destroyContent: () => setContent([]),
  indexOfContent: content => getContent().indexOf(content),
  getMode: () => listMode.value === 'None' ? '' : listMode.value as '',
  getContentAnnouncement,
  ...listItemBaseApi,
} as Ui5CustomListItemPublicApi
defineExpose(withUi5ControlBase(publicApi, ui5GridListItemMetadata, { instance: getCurrentInstance() }))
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
    :class="rowClasses"
    role="listitem"
    tabindex="-1"
    :aria-labelledby="values.ariaLabelledBy?.length ? values.ariaLabelledBy.join(' ') : undefined"
    :aria-current="values.navigated ? 'true' : undefined"
    @click="handleClick"
    @pointerdown="pressed = listItemBaseApi.isActionable()"
    @pointerup="pressed = false"
    @pointerleave="pressed = false"
    @keyup="pressed = false"
  >
    <div v-if="highlightClass" class="sapMLIBHighlight" :class="highlightClass" />
    <div class="sapFGLIWrapper">
      <div v-if="showToolbar" :id="`${id}-gridListItemToolbar`" class="sapFGLIToolbar">
        <Ui5ListItemSelectionControl v-if="listMode !== 'Delete'" :item-id="id" position="leading" :selected="Boolean(values.selected)" :selectable="listItemBaseApi.isSelectable()" @select="listItemBaseApi.setSelected($event)" />
        <div class="sapFGLIToolbarSpacer" />
        <div v-if="values.counter" :id="`${id}-counter`" class="sapMLIBCounter" :aria-label="counterLabel">
          {{ values.counter }}
        </div>
        <Ui5ListItemActions :id="id" :actions="listItemBaseApi.getActions()" :list-item="publicApi" @navigate-press="handleNavigationPress" />
        <div v-if="values.navigated" class="sapMLIBNavigated" />
        <Ui5ListItemSelectionControl :item-id="id" position="trailing" :selected="Boolean(values.selected)" :selectable="listItemBaseApi.isSelectable()" @select="listItemBaseApi.setSelected($event)" />
      </div>
      <div :id="`${id}-content`" class="sapMLIBContent">
        <slot v-if="contentOverride === null" />
        <VNodeRenderer v-for="(contentNode, index) in contentNodes" v-else :key="index" :node="contentNode" />
      </div>
    </div>
  </li>
</template>
