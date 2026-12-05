<script setup lang="ts">
import type { Ui5ButtonEvent } from './ui5Button'
import type { Ui5ListItemActionPublicApi } from './ui5ListItemAction'
import type { Ui5ListItemBaseActionNode } from './ui5ListItemBaseApi'
import type { Ui5MenuEvent, Ui5MenuPublicApi } from './ui5Menu'
import type { Ui5MenuItemPublicApi, Ui5MenuItemSettings } from './ui5MenuItem'
import { cloneVNode, computed, inject, ref, shallowReactive } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { ui5ListBaseItemActionPressKey } from './ui5ListBaseActionContext'
import { getListItemBaseMessage } from './ui5ListItemBaseApi'
import Ui5Menu from './Ui5Menu.vue'

const props = defineProps<{
  id: string
  actions: Ui5ListItemBaseActionNode[]
  listItem: {
    getEffectiveType: () => string
    fireDetailTap: () => unknown
    fireDetailPress: () => unknown
  }
}>()
const emit = defineEmits<{ navigatePress: [] }>()

const listBaseActionContext = inject(ui5ListBaseItemActionPressKey, null)
const locale = typeof navigator === 'undefined' ? 'en' : navigator.language
const overflowMenu = ref<Ui5MenuPublicApi | null>(null)
const actionApis = shallowReactive(new Map<number, Ui5ListItemActionPublicApi>())
const itemActions = computed(() => props.actions.map((action, index) => ({ action, index })))
const maxActionCount = computed(() => {
  const value = listBaseActionContext?.getItemActionCount() ?? -1
  return Math.min(2, Math.max(-1, Math.trunc(value)))
})
const effectiveType = computed(() => props.listItem.getEffectiveType())
const renderActions = computed(() => Boolean(listBaseActionContext) && maxActionCount.value > 0)
const renderTypeControl = computed(() => maxActionCount.value < 0
  ? ['Detail', 'DetailAndActive', 'Navigation'].includes(effectiveType.value)
  : maxActionCount.value === 0 && effectiveType.value === 'Navigation')

function actionType(action: Ui5ListItemBaseActionNode) {
  return String(action.props?.type ?? 'Custom')
}

function isListItemAction(action: Ui5ListItemBaseActionNode) {
  const component = typeof action.type === 'object' && action.type !== null
    ? action.type as { name?: string, __name?: string }
    : undefined
  return ['Ui5ListItemAction', 'ListItemAction'].includes(component?.name ?? component?.__name ?? '')
}

const effectiveActions = computed(() => itemActions.value.filter(({ action }) => isListItemAction(action) && actionType(action) !== 'Navigation'))
const visibleActions = computed(() => effectiveActions.value.filter(({ action }) => action.props?.visible !== false))
const actionsToRender = computed(() => {
  const maxCount = maxActionCount.value
  if (effectiveActions.value.length <= maxCount)
    return effectiveActions.value
  const visibleCount = visibleActions.value.length > maxCount ? maxCount - 1 : maxCount
  return visibleActions.value.slice(0, visibleCount)
})
const overflowActions = computed(() => visibleActions.value.filter(({ index }) => !actionsToRender.value.some(action => action.index === index)))
const menuItems = computed<Ui5MenuItemSettings[]>(() => overflowActions.value.map(({ action, index }) => {
  const actionApi = actionApis.get(index)
  const info = actionApi?.getActionInfo()
  const type = actionType(action)
  return {
    id: `${props.id}-overflow-${index}`,
    key: String(index),
    text: info?.text || String(action.props?.text || (type === 'Edit' ? getListItemBaseMessage(locale, 'LIST_ITEM_EDIT') : type === 'Delete' ? getListItemBaseMessage(locale, 'LIST_ITEM_DELETE') : '')),
    icon: info?.icon || String(action.props?.icon || (type === 'Edit' ? 'sap-icon://edit' : type === 'Delete' ? 'sap-icon://decline' : '')),
  }
}))

function renderAction(action: Ui5ListItemBaseActionNode, index: number) {
  let actionApi: Ui5ListItemActionPublicApi | undefined
  return cloneVNode(action, {
    onVnodeMounted: (vnode: Ui5ListItemBaseActionNode) => {
      actionApi = vnode.component?.exposed as Ui5ListItemActionPublicApi | undefined
      if (actionApi)
        actionApis.set(index, actionApi)
    },
    onVnodeUnmounted: () => actionApis.delete(index),
    onActionPress: () => {
      if (actionApi)
        listBaseActionContext?.itemActionPress(actionApi, props.listItem)
    },
  })
}

function openOverflowMenu(event: Ui5ButtonEvent) {
  overflowMenu.value?.openBy(event.getSource())
}

function onOverflowItemSelected(event: Ui5MenuEvent<'itemSelected', { item: Ui5MenuItemPublicApi }>) {
  const action = actionApis.get(Number(event.getParameter('item').getKey()))
  if (action)
    listBaseActionContext?.itemActionPress(action, props.listItem)
}

function onDetailPress() {
  props.listItem.fireDetailTap()
  props.listItem.fireDetailPress()
}
</script>

<template>
  <div v-if="renderActions" :id="`${id}-actions`" class="sapMLIBActions" @click.stop @pointerdown.stop>
    <template v-for="entry in actionsToRender" :key="entry.action.key ?? entry.index">
      <div v-if="entry.action.props?.visible === false" :id="`${entry.action.props?.id || `${id}-action-${entry.index}`}-hidden`" class="sapMLIBActionHidden" />
      <component :is="renderAction(entry.action, entry.index)" v-else />
    </template>
    <div v-if="overflowActions.length" style="display: none" aria-hidden="true">
      <component :is="renderAction(entry.action, entry.index)" v-for="entry in overflowActions" :key="entry.action.key ?? entry.index" />
    </div>
    <Ui5Button
      v-if="overflowActions.length"
      :id="`${id}-overflow`"
      icon="sap-icon://overflow"
      type="Transparent"
      :tooltip="getListItemBaseMessage(locale, 'LIST_ITEM_ACTION_MORE')"
      :aria-label="getListItemBaseMessage(locale, 'LIST_ITEM_ACTION_MORE')"
      aria-has-popup="menu"
      @press="openOverflowMenu"
    />
    <Ui5Button
      v-if="effectiveType === 'Navigation'"
      :id="`${id}-imgNav`"
      class="sapMLIBType sapMLIBImgNav"
      icon="sap-icon://slim-arrow-right"
      :tooltip="getListItemBaseMessage(locale, 'LIST_ITEM_NAVIGATION_ICON')"
      :aria-label="getListItemBaseMessage(locale, 'LIST_ITEM_NAVIGATION_ICON')"
      type="Transparent"
      @press="emit('navigatePress')"
    />
  </div>
  <Ui5Button
    v-else-if="renderTypeControl && effectiveType === 'Navigation'"
    :id="`${id}-imgNav`"
    class="sapMLIBType sapMLIBImgNav"
    icon="sap-icon://slim-arrow-right"
    :tooltip="getListItemBaseMessage(locale, 'LIST_ITEM_NAVIGATION_ICON')"
    :aria-label="getListItemBaseMessage(locale, 'LIST_ITEM_NAVIGATION_ICON')"
    type="Transparent"
    @press="emit('navigatePress')"
  />
  <Ui5Button
    v-else-if="renderTypeControl && (effectiveType === 'Detail' || effectiveType === 'DetailAndActive')"
    :id="`${id}-imgDet`"
    class="sapMLIBType sapMLIBIconDet"
    icon="sap-icon://edit"
    :tooltip="getListItemBaseMessage(locale, 'LIST_ITEM_EDIT')"
    :aria-label="getListItemBaseMessage(locale, 'LIST_ITEM_EDIT')"
    type="Transparent"
    @press="onDetailPress"
  />
  <Ui5Menu :id="`${id}-overflow-menu`" ref="overflowMenu" :items="menuItems" @item-selected="onOverflowItemSelected" />
</template>
