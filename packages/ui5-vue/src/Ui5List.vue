<script setup lang="ts">
import type { Ui5ListBackgroundDesign, Ui5ListEvent, Ui5ListProps, Ui5ListPublicApi } from './ui5List'
import type { Ui5ListBaseEvent } from './ui5ListBase'
import { ref, watch } from 'vue'
import Ui5ListBase from './Ui5ListBase.vue'
import { ui5ListMetadata } from './ui5ListMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ListProps>(), {
  backgroundDesign: 'Solid',
  showNoData: true,
  enableBusyIndicator: true,
  modeAnimationOn: true,
  rememberSelections: true,
  visible: true,
})
const emit = defineEmits<{
  'update:backgroundDesign': [design: Ui5ListBackgroundDesign]
  'update:items': [items: Ui5ListProps['items']]
  'update:selectedKeys': [keys: string[]]
  'update:mode': [mode: Ui5ListProps['mode']]
  'update:inset': [value: boolean]
  'update:width': [value: string]
  'update:headerText': [value: string | null]
  'update:headerLevel': [value: NonNullable<Ui5ListProps['headerLevel']>]
  'update:headerDesign': [value: NonNullable<Ui5ListProps['headerDesign']>]
  'update:keyboardMode': [value: NonNullable<Ui5ListProps['keyboardMode']>]
  'update:formsMode': [value: boolean]
  'update:multiSelectMode': [value: NonNullable<Ui5ListProps['multiSelectMode']>]
  'update:footerText': [value: string | null]
  'update:itemActionCount': [count: number]
  'update:noDataText': [text: string | null]
  'update:noData': [value: Ui5ListProps['noData']]
  'update:headerToolbar': [value: Ui5ListProps['headerToolbar']]
  'update:infoToolbar': [value: Ui5ListProps['infoToolbar']]
  'update:growing': [growing: boolean]
  'update:growingThreshold': [threshold: number]
  'update:growingTriggerText': [text: string | null]
  'update:growingScrollToLoad': [value: boolean]
  'update:growingDirection': [value: NonNullable<Ui5ListProps['growingDirection']>]
  'update:showUnread': [show: boolean]
  'update:enableBusyIndicator': [value: boolean]
  'update:includeItemInSelection': [value: boolean]
  'update:modeAnimationOn': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5ListProps['busyIndicatorSize']]
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:tooltip': [value: Ui5ListProps['tooltip']]
  'update:showNoData': [show: boolean]
  'update:showSeparators': [separators: NonNullable<Ui5ListProps['showSeparators']>]
  'update:rememberSelections': [value: boolean]
  'update:sticky': [value: NonNullable<Ui5ListProps['sticky']>]
  'update:swipeDirection': [direction: string]
  'update:swipeContent': [content: unknown]
  'update:contextMenu': [contextMenu: Ui5ListProps['contextMenu']]
  'update:fieldGroupIds': [ids: string[]]
  'update:ariaLabelledBy': [ids: string[]]
  'update:customData': [value: Ui5ListProps['customData']]
  'update:layoutData': [value: unknown | null]
  'update:dependents': [value: unknown[]]
  'update:dragDropConfig': [value: Ui5ListProps['dragDropConfig']]
  'update:fieldHelpDisplay': [value: Ui5ListProps['fieldHelpDisplay']]
  'selectionChange': [event: Ui5ListEvent]
  'select': [event: Ui5ListEvent]
  'delete': [event: Ui5ListEvent]
  'swipe': [event: Ui5ListEvent]
  'growingStarted': [event: Ui5ListEvent]
  'growingFinished': [event: Ui5ListEvent]
  'itemPress': [event: Ui5ListEvent]
  'beforeOpenContextMenu': [event: Ui5ListEvent]
  'itemActionPress': [event: Ui5ListEvent]
  'updateStarted': [event: Ui5ListEvent]
  'updateFinished': [event: Ui5ListEvent]
  'validateFieldGroup': [event: Ui5ListEvent]
  'validationSuccess': [event: Ui5ListEvent]
  'validationError': [event: Ui5ListEvent]
  'parseError': [event: Ui5ListEvent]
  'formatError': [event: Ui5ListEvent]
  'modelContextChange': [event: Ui5ListEvent]
}>()
const list = ref<InstanceType<typeof Ui5ListBase> | null>(null)
let api!: Ui5ListPublicApi
const ariaRole = ref<'list' | 'listbox'>('list')
const skipGroupHeaderFocus = ref(false)
const backgroundDesign = ref(props.backgroundDesign)
watch(() => props.backgroundDesign, value => backgroundDesign.value = value)
function getBackgroundDesign(): Ui5ListBackgroundDesign {
  return backgroundDesign.value
}
function setBackgroundDesign(design: Ui5ListBackgroundDesign) {
  backgroundDesign.value = design
  emit('update:backgroundDesign', design)
  return api
}
function getAriaRole() {
  return ariaRole.value
}
function applyAriaRole(role: 'list' | 'listbox') {
  ariaRole.value = role
  return api
}
function getSkipGroupHeaderFocus() {
  return skipGroupHeaderFocus.value && ariaRole.value === 'listbox'
}
function setSkipGroupHeaderFocus(skip: boolean) {
  skipGroupHeaderFocus.value = skip
  return api
}
function forwardEvent(type: Ui5ListEvent['type'], event: Ui5ListBaseEvent) {
  const forwarded: Ui5ListEvent = {
    type,
    target: api,
    parameters: event.parameters,
    getId: () => type,
    getSource: () => api,
    getParameters: () => event.parameters,
    preventDefault: event.preventDefault,
    isDefaultPrevented: event.isDefaultPrevented,
  }
  return forwarded
}
api = new Proxy({} as Ui5ListPublicApi, {
  get(_target, property) {
    if (property === 'getMetadata')
      return () => ui5ListMetadata
    if (property === 'getBackgroundDesign')
      return getBackgroundDesign
    if (property === 'setBackgroundDesign')
      return setBackgroundDesign
    if (property === 'getAriaRole')
      return getAriaRole
    if (property === 'applyAriaRole')
      return applyAriaRole
    if (property === 'getSkipGroupHeaderFocus')
      return getSkipGroupHeaderFocus
    if (property === 'setSkipGroupHeaderFocus')
      return setSkipGroupHeaderFocus
    const baseApi = list.value as unknown as Record<PropertyKey, unknown> | null
    const value = baseApi?.[property]
    return typeof value === 'function' ? value.bind(list.value) : value
  },
  has(_target, property) {
    return typeof property === 'string'
  },
  getOwnPropertyDescriptor(_target, property) {
    return Reflect.getOwnPropertyDescriptor(_target, property) ?? (typeof property === 'string' ? { configurable: true, enumerable: true } : undefined)
  },
})
defineExpose(api)
</script>

<template>
  <Ui5ListBase
    ref="list" v-bind="{ ...$attrs, ...props }" :aria-role="ariaRole" :background-design="backgroundDesign" :nested-grouping="ariaRole === 'list'" :skip-group-header-focus="getSkipGroupHeaderFocus()"
    @selection-change="emit('selectionChange', forwardEvent('selectionChange', $event))" @select="emit('select', forwardEvent('select', $event))"
    @delete="emit('delete', forwardEvent('delete', $event))" @swipe="emit('swipe', forwardEvent('swipe', $event))"
    @growing-started="emit('growingStarted', forwardEvent('growingStarted', $event))" @growing-finished="emit('growingFinished', forwardEvent('growingFinished', $event))"
    @item-press="emit('itemPress', forwardEvent('itemPress', $event))" @before-open-context-menu="emit('beforeOpenContextMenu', forwardEvent('beforeOpenContextMenu', $event))"
    @item-action-press="emit('itemActionPress', forwardEvent('itemActionPress', $event))"
    @update-started="emit('updateStarted', forwardEvent('updateStarted', $event))" @update-finished="emit('updateFinished', forwardEvent('updateFinished', $event))"
    @validate-field-group="emit('validateFieldGroup', forwardEvent('validateFieldGroup', $event))"
    @validation-success="emit('validationSuccess', forwardEvent('validationSuccess', $event))" @validation-error="emit('validationError', forwardEvent('validationError', $event))"
    @parse-error="emit('parseError', forwardEvent('parseError', $event))" @format-error="emit('formatError', forwardEvent('formatError', $event))"
    @model-context-change="emit('modelContextChange', forwardEvent('modelContextChange', $event))"
    @update:items="emit('update:items', $event)" @update:selected-keys="emit('update:selectedKeys', $event)" @update:mode="emit('update:mode', $event)" @update:field-group-ids="emit('update:fieldGroupIds', $event)" @update:aria-labelled-by="emit('update:ariaLabelledBy', $event)"
    @update:custom-data="emit('update:customData', $event)" @update:layout-data="emit('update:layoutData', $event)" @update:dependents="emit('update:dependents', $event)" @update:drag-drop-config="emit('update:dragDropConfig', $event)" @update:field-help-display="emit('update:fieldHelpDisplay', $event)"
    @update:inset="emit('update:inset', $event)" @update:width="emit('update:width', $event)"
    @update:header-text="emit('update:headerText', $event)" @update:footer-text="emit('update:footerText', $event)"
    @update:header-level="emit('update:headerLevel', $event)"
    @update:header-design="emit('update:headerDesign', $event)"
    @update:keyboard-mode="emit('update:keyboardMode', $event)" @update:forms-mode="emit('update:formsMode', $event)"
    @update:multi-select-mode="emit('update:multiSelectMode', $event)"
    @update:swipe-direction="emit('update:swipeDirection', $event)" @update:swipe-content="emit('update:swipeContent', $event)" @update:context-menu="emit('update:contextMenu', $event)"
    @update:item-action-count="emit('update:itemActionCount', $event)" @update:no-data-text="emit('update:noDataText', $event)" @update:no-data="emit('update:noData', $event)"
    @update:header-toolbar="emit('update:headerToolbar', $event)" @update:info-toolbar="emit('update:infoToolbar', $event)"
    @update:growing="emit('update:growing', $event)" @update:growing-threshold="emit('update:growingThreshold', $event)"
    @update:growing-scroll-to-load="emit('update:growingScrollToLoad', $event)" @update:growing-direction="emit('update:growingDirection', $event)"
    @update:growing-trigger-text="emit('update:growingTriggerText', $event)" @update:show-unread="emit('update:showUnread', $event)" @update:enable-busy-indicator="emit('update:enableBusyIndicator', $event)" @update:busy="emit('update:busy', $event)" @update:busy-indicator-delay="emit('update:busyIndicatorDelay', $event)" @update:busy-indicator-size="emit('update:busyIndicatorSize', $event)" @update:visible="emit('update:visible', $event)" @update:blocked="emit('update:blocked', $event)" @update:tooltip="emit('update:tooltip', $event)" @update:include-item-in-selection="emit('update:includeItemInSelection', $event)" @update:mode-animation-on="emit('update:modeAnimationOn', $event)" @update:show-no-data="emit('update:showNoData', $event)" @update:show-separators="emit('update:showSeparators', $event)" @update:remember-selections="emit('update:rememberSelections', $event)" @update:sticky="emit('update:sticky', $event)"
  >
    <template v-if="$slots.itemControls" #itemControls>
      <slot name="itemControls" />
    </template>
    <template v-if="$slots.header" #header="slotProps">
      <slot name="header" v-bind="slotProps" />
    </template>
    <template v-if="$slots.headerToolbar" #headerToolbar="slotProps">
      <slot name="headerToolbar" v-bind="slotProps" />
    </template>
    <template v-if="$slots.infoToolbar" #infoToolbar="slotProps">
      <slot name="infoToolbar" v-bind="slotProps" />
    </template>
    <template v-if="$slots.item" #item="slotProps">
      <slot name="item" v-bind="slotProps" />
    </template>
    <template v-if="$slots.swipeContent" #swipeContent="slotProps">
      <slot name="swipeContent" v-bind="slotProps" />
    </template>
    <template v-if="$slots.noData" #noData="slotProps">
      <slot name="noData" v-bind="slotProps" />
    </template>
    <template v-if="$slots.footer" #footer="slotProps">
      <slot name="footer" v-bind="slotProps" />
    </template>
  </Ui5ListBase>
</template>
