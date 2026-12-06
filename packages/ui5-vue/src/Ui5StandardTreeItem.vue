<script setup lang="ts">
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseActionNode, Ui5ListItemBaseEvent, Ui5ListItemBaseProperty } from './ui5ListItemBaseApi'
import type { Ui5StandardTreeItemProps, Ui5StandardTreeItemPublicApi } from './ui5StandardTreeItem'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, ref, shallowReactive, useId, useSlots } from 'vue'
import { syncUi5PropChanges } from './internal/useUi5PropState'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { sapIconRegistry } from './ui5IconRegistry'
import { createUi5ListItemBasePropertyApi, getListItemBaseMessage } from './ui5ListItemBaseApi'
import Ui5RadioButton from './Ui5RadioButton.vue'
import { ui5StandardTreeItemMetadata } from './ui5StandardTreeItemMetadata'
import { getTreeItemBindingContext, getTreeItemIndentation, handleUi5TreeItemBaseKeydown } from './ui5TreeItemBase'
import Ui5TreeItemExpander from './Ui5TreeItemExpander.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5StandardTreeItemProps>(), {
  visible: true,
  type: 'Inactive',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  title: '',
  icon: null,
  level: undefined,
  leaf: false,
  expanded: false,
})
const emit = defineEmits<{
  'press': [event: Ui5ListItemBaseEvent<Ui5StandardTreeItemPublicApi>]
  'tap': [event: Ui5ListItemBaseEvent<Ui5StandardTreeItemPublicApi>]
  'detailTap': [event: Ui5ListItemBaseEvent<Ui5StandardTreeItemPublicApi>]
  'detailPress': [event: Ui5ListItemBaseEvent<Ui5StandardTreeItemPublicApi>]
  'update:actions': [value: Ui5ListItemBaseActionNode[]]
  'update:title': [value: string]
  'update:icon': [value: string | null]
  'update:visible': [value: boolean]
  'update:type': [value: NonNullable<Ui5StandardTreeItemProps['type']>]
  'update:unread': [value: boolean]
  'update:selected': [value: boolean]
  'update:counter': [value: number | null]
  'update:highlight': [value: NonNullable<Ui5StandardTreeItemProps['highlight']>]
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
syncUi5PropChanges(props, values)
const id = computed(() => values.id || `ui5-standard-tree-item-${generatedId}`)
const treeLocaleLanguage = useUi5LocaleLanguage()
const level = computed(() => values.treeContext?.level ?? values.level)
const leaf = computed(() => values.treeContext?.leaf ?? values.leaf ?? false)
const expanded = computed(() => values.treeContext?.expanded ?? values.expanded ?? false)
const padding = computed(() => getTreeItemIndentation(level.value, values.treeContext?.deepestLevel))
const iconName = computed(() => values.icon?.startsWith('sap-icon://') ? values.icon.slice('sap-icon://'.length).split('/').at(-1) ?? '' : '')
const iconInfo = computed(() => iconName.value ? sapIconRegistry[iconName.value] : undefined)
const iconUrl = computed(() => values.icon && !values.icon.startsWith('sap-icon://') ? values.icon : undefined)
let publicApi!: Ui5StandardTreeItemPublicApi
function setProperty(name: Ui5ListItemBaseProperty | 'title' | 'icon', value: string | number | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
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
const classes = computed(() => ['sapMLIB', 'sapMLIB-CTX', 'sapMLIBShowSeparator', 'sapMLIBFocusable', 'sapMTreeItemBase', (level.value ?? 0) > 0 && 'sapMTreeItemBaseChildren', leaf.value && 'sapMTreeItemBaseLeaf', 'sapMSTI', `sapMLIBType${baseApi.getEffectiveType()}`, values.selected && 'sapMLIBSelected', values.unread && 'sapMLIBUnread', pressed.value && 'sapMLIBActive'])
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
publicApi = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5StandardTreeItemMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5StandardTreeItemMetadata.isA(name),
  toString: () => `Element sap.m.StandardTreeItem#${id.value}`,
  ...baseApi,
  getBindingContext: (name?: string) => getTreeItemBindingContext(values.treeContext, name) ?? baseApi.getBindingContext(name),
  getBindingContextPath: (name?: string) => getTreeItemBindingContext(values.treeContext, name)?.getPath() ?? baseApi.getBindingContextPath(name),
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
  getTitle: () => values.title,
  setTitle: value => setProperty('title', value),
  getIcon: () => values.icon ?? '',
  setIcon: value => setProperty('icon', value),
  getContentAnnouncement: () => values.title,
}
defineExpose(withUi5ControlBase(publicApi, ui5StandardTreeItemMetadata, { instance: getCurrentInstance() }))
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
    @pointerdown="pressed = true"
    @pointerup="pressed = false"
    @pointerleave="pressed = false"
    @keydown="handleKeydown"
  >
    <div v-if="values.highlight !== 'None'" class="sapMLIBHighlight" :class="`sapMLIBHighlight${values.highlight}`" />
    <Ui5TreeItemExpander :item-id="id" :expanded="expanded" />
    <Ui5CheckBox
      v-if="values.treeContext?.mode === 'MultiSelect'"
      :id="`${id}-selectMulti`"
      class="sapMLIBSelectM"
      :selected="baseApi.getSelected()"
      :aria-label="`Select ${values.title || id}`"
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
      :aria-label="`Select ${values.title || id}`"
      :tab-index="-1"
      :active-handling="false"
      @click.stop
      @update:selected="baseApi.setSelected($event)"
    />
    <div class="sapMLIBContent">
      <img v-if="iconUrl" :id="`${id}-icon`" :src="iconUrl" alt="" class="sapMSTIIcon">
      <span v-else-if="iconInfo" :id="`${id}-icon`" role="presentation" aria-hidden="true" :data-sap-ui-icon-content="iconInfo.content" class="sapUiIcon sapMSTIIcon" :class="{ sapUiIconMirrorInRTL: !iconInfo.suppressMirroring }" style="font-family: 'SAP-icons'" />
      <!-- StandardTreeItemRenderer#renderLIContent writes the title as plain text. -->
      {{ values.title }}
      <slot />
    </div>
    <div v-if="baseApi.getActions().length" :id="`${id}-actions`" class="sapMLIBActions">
      <component :is="action" v-for="(action, index) in baseApi.getActions()" :key="action.key ?? index" />
    </div>
    <div v-if="values.navigated" class="sapMLIBNavigated" />
  </li>
</template>
