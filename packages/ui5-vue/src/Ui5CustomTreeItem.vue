<script setup lang="ts">
import type { VNodeChild } from 'vue'
import type { Ui5CustomTreeItemProps, Ui5CustomTreeItemPublicApi } from './ui5CustomTreeItem'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseActionNode, Ui5ListItemBaseEvent, Ui5ListItemBaseProperty } from './ui5ListItemBaseApi'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, defineComponent, Fragment, getCurrentInstance, h, ref, shallowReactive, shallowRef, useId, useSlots } from 'vue'
import { syncUi5PropChanges } from './internal/useUi5PropState'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5CustomTreeItemMetadata } from './ui5CustomTreeItemMetadata'
import { createUi5ListItemBasePropertyApi, getListItemBaseMessage } from './ui5ListItemBaseApi'
import Ui5RadioButton from './Ui5RadioButton.vue'
import { getTreeItemBindingContext, getTreeItemIndentation, handleUi5TreeItemBaseKeydown } from './ui5TreeItemBase'
import Ui5TreeItemExpander from './Ui5TreeItemExpander.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5CustomTreeItemProps>(), {
  visible: true,
  type: 'Inactive',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  level: undefined,
  leaf: false,
  expanded: false,
  content: () => [],
})
const emit = defineEmits<{
  'press': [event: Ui5ListItemBaseEvent<Ui5CustomTreeItemPublicApi>]
  'tap': [event: Ui5ListItemBaseEvent<Ui5CustomTreeItemPublicApi>]
  'detailTap': [event: Ui5ListItemBaseEvent<Ui5CustomTreeItemPublicApi>]
  'detailPress': [event: Ui5ListItemBaseEvent<Ui5CustomTreeItemPublicApi>]
  'update:actions': [value: Ui5ListItemBaseActionNode[]]
  'update:content': [value: VNodeChild[]]
  'update:visible': [value: boolean]
  'update:type': [value: NonNullable<Ui5CustomTreeItemProps['type']>]
  'update:unread': [value: boolean]
  'update:selected': [value: boolean]
  'update:counter': [value: number | null]
  'update:highlight': [value: NonNullable<Ui5CustomTreeItemProps['highlight']>]
  'update:highlightText': [value: string]
  'update:navigated': [value: boolean]
  'update:ariaLabelledBy': [value: string[]]
  'expanderPress': [expanded: boolean]
}>()
const generatedId = useId()
const slots = useSlots()
const values = shallowReactive({ ...props })
const root = ref<HTMLElement | null>(null)
const pressed = ref(false)
const contentOverride = shallowRef<VNodeChild[] | null>(null)
syncUi5PropChanges(props, values)
const id = computed(() => values.id || `ui5-custom-tree-item-${generatedId}`)
const treeLocaleLanguage = useUi5LocaleLanguage()
const level = computed(() => values.treeContext?.level ?? values.level)
const leaf = computed(() => values.treeContext?.leaf ?? values.leaf ?? false)
const expanded = computed(() => values.treeContext?.expanded ?? values.expanded ?? false)
const padding = computed(() => getTreeItemIndentation(level.value, values.treeContext?.deepestLevel))
const contentNodes = computed(() => contentOverride.value ?? (values.content?.length ? values.content : slots.default?.() ?? []))
const VNodeRenderer = defineComponent({
  name: 'Ui5CustomTreeItemVNodeRenderer',
  props: { node: { type: null, required: true } },
  setup: vnodeProps => () => h(Fragment, null, [vnodeProps.node as VNodeChild]),
})
let publicApi!: Ui5CustomTreeItemPublicApi
function setProperty(name: Ui5ListItemBaseProperty, value: string | number | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}
function getContent(): VNodeChild[] {
  return contentOverride.value ? [...contentOverride.value] : [...(values.content?.length ? values.content : slots.default?.() ?? [])]
}
function setContent(content: VNodeChild[]) {
  contentOverride.value = [...content]
  emit('update:content', [...contentOverride.value])
  return publicApi
}
function updateContent(update: (items: VNodeChild[]) => VNodeChild[]) {
  return setContent(update(getContent()))
}
const baseApi = createUi5ListItemBasePropertyApi(
  values,
  setProperty,
  () => publicApi,
  () => values.treeContext?.mode ?? 'None',
  value => emit('update:ariaLabelledBy', value),
  {
    getAriaRole: () => 'tree',
    informSelectedChange: selected => values.treeContext?.informSelectedChange?.(selected),
  },
  () => slots.actions?.() ?? [],
  (name, event) => emit(name as never, event as never),
  actions => emit('update:actions', actions),
)
const classes = computed(() => [
  'sapMLIB',
  'sapMLIB-CTX',
  'sapMLIBShowSeparator',
  'sapMLIBFocusable',
  'sapMTreeItemBase',
  (level.value ?? 0) > 0 && 'sapMTreeItemBaseChildren',
  leaf.value && 'sapMTreeItemBaseLeaf',
  'sapMCTI',
  `sapMLIBType${baseApi.getEffectiveType()}`,
  values.selected && 'sapMLIBSelected',
  values.unread && 'sapMLIBUnread',
  pressed.value && 'sapMLIBActive',
])
function informTree(eventName: string, nextExpanded?: boolean) {
  if (eventName === 'ExpanderPressed')
    emit('expanderPress', nextExpanded ?? !expanded.value)
  return undefined
}
function handleClick(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('.sapMTreeItemBaseExpander')) {
    if (!leaf.value)
      informTree('ExpanderPressed')
    return
  }
  baseApi.fireTap()
  if (baseApi.isActionable())
    baseApi.firePress()
}
function handleKeydown(event: KeyboardEvent) {
  if (handleUi5TreeItemBaseKeydown(event, { leaf: leaf.value, expanded: expanded.value, topLevel: (level.value ?? 0) === 0, informTree }))
    return
  // ListItemBase#onsapspace/onsapenter ignore events from content controls.
  if (event.target !== event.currentTarget)
    return
  if (event.key === ' ') {
    event.preventDefault()
    const mode = values.treeContext?.mode ?? 'None'
    if (baseApi.isSelectable())
      baseApi.setSelected(mode === 'MultiSelect' ? !baseApi.getSelected() : true)
  }
  else if (event.key === 'Enter') {
    const mode = values.treeContext?.mode ?? 'None'
    const includeInSelection = mode === 'SingleSelectMaster'
      || (values.treeContext?.includeItemInSelection && ['SingleSelect', 'SingleSelectLeft', 'MultiSelect'].includes(mode))
    if (includeInSelection && baseApi.isSelectable()) {
      event.preventDefault()
      baseApi.setSelected(mode === 'MultiSelect' ? !baseApi.getSelected() : true)
      return
    }
    event.preventDefault()
    baseApi.fireTap()
    if (baseApi.isActionable())
      baseApi.firePress()
  }
}
function getContentAnnouncement() {
  const getText = (node: VNodeChild): string => {
    if (typeof node === 'string' || typeof node === 'number')
      return String(node)
    if (Array.isArray(node))
      return node.map(getText).filter(Boolean).join(' ')
    if (node && typeof node === 'object' && 'props' in node) {
      const nodeProps = node.props as Record<string, unknown> | null
      const text = nodeProps?.['aria-label'] ?? nodeProps?.ariaLabel ?? nodeProps?.text ?? nodeProps?.title
      if (typeof text === 'string' || typeof text === 'number')
        return String(text)
      if (typeof node.children === 'string')
        return node.children
    }
    return ''
  }
  return getContent().map(getText).filter(Boolean).join(' ').trim()
}
publicApi = {
  getId: () => id.value,
  getDomRef: () => values.visible ? root.value : null,
  getMetadata: () => ui5CustomTreeItemMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5CustomTreeItemMetadata.isA(name),
  toString: () => `Element sap.m.CustomTreeItem#${id.value}`,
  getProperty: name => values[name] as string | number | boolean | null,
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
  getTree: () => values.treeContext?.tree,
  getAccessibilityType: () => getListItemBaseMessage(treeLocaleLanguage.value, 'ACC_CTR_TYPE_TREEITEM'),
  getList: () => values.treeContext?.tree,
  getItemNodeContext: () => values.treeContext?.context,
  getParentNode: () => values.treeContext?.resolveParentItem?.() ?? values.treeContext?.parentItem,
  getParentNodeContext: () => values.treeContext?.parentContext,
  isLeaf: () => leaf.value,
  isTopLevel: () => level.value === 0,
  getLevel: () => level.value,
  getExpanded: () => expanded.value,
  getPadding: () => padding.value,
  informTree,
  getContentAnnouncement,
  ...baseApi,
  getBindingContext: (name?: string) => getTreeItemBindingContext(values.treeContext, name) ?? baseApi.getBindingContext(name),
  getBindingContextPath: (name?: string) => getTreeItemBindingContext(values.treeContext, name)?.getPath() ?? baseApi.getBindingContextPath(name),
} as Ui5CustomTreeItemPublicApi
defineExpose(withUi5ControlBase(publicApi, ui5CustomTreeItemMetadata, { instance: getCurrentInstance() }))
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
    :class="classes"
    role="treeitem"
    tabindex="-1"
    :aria-selected="baseApi.isSelectable() ? baseApi.getSelected() : undefined"
    :aria-level="(level ?? 0) + 1"
    :aria-expanded="leaf ? undefined : expanded"
    :aria-labelledby="values.ariaLabelledBy.length ? values.ariaLabelledBy.join(' ') : undefined"
    :style="{ paddingInlineStart: `${padding}rem` }"
    @click="handleClick"
    @pointerdown="pressed = baseApi.isActionable()"
    @pointerup="pressed = false"
    @pointerleave="pressed = false"
    @keydown="handleKeydown"
    @keyup="pressed = false"
  >
    <div v-if="values.highlight !== 'None'" class="sapMLIBHighlight" :class="`sapMLIBHighlight${values.highlight}`" />
    <Ui5TreeItemExpander :item-id="id" :expanded="expanded" />
    <Ui5CheckBox
      v-if="values.treeContext?.mode === 'MultiSelect'"
      :id="`${id}-selectMulti`"
      class="sapMLIBSelectM"
      :selected="baseApi.getSelected()"
      :aria-label="`Select ${getContentAnnouncement() || id}`"
      :tab-index="-1"
      :active-handling="false"
      @click.stop
      @update:selected="baseApi.setSelected($event)"
    />
    <Ui5RadioButton
      v-else-if="['SingleSelect', 'SingleSelectLeft', 'SingleSelectMaster'].includes(values.treeContext?.mode ?? '')"
      :id="`${id}-selectSingle`"
      class="sapMLIBSelectS"
      :group-name="`${(values.treeContext?.tree as { getId?: () => string } | undefined)?.getId?.() ?? id}-selectGroup`"
      :selected="baseApi.getSelected()"
      :aria-label="`Select ${getContentAnnouncement() || id}`"
      :tab-index="-1"
      :active-handling="false"
      @click.stop
      @update:selected="baseApi.setSelected($event)"
    />
    <div :id="`${id}-content`" class="sapMLIBContent">
      <slot v-if="contentOverride === null && !values.content.length" />
      <VNodeRenderer v-for="(contentNode, index) in contentNodes" v-else :key="index" :node="contentNode" />
    </div>
    <div v-if="baseApi.getActions().length" :id="`${id}-actions`" class="sapMLIBActions">
      <component :is="action" v-for="(action, index) in baseApi.getActions()" :key="action.key ?? index" />
    </div>
    <div v-if="values.navigated" class="sapMLIBNavigated" />
  </li>
</template>
