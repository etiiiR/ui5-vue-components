<script setup lang="ts">
import type { Ui5NavigationListGroupProps, Ui5NavigationListPressEvent } from './ui5NavigationList'
import { computed, inject, provide, ref, useId, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5IconInfo } from './ui5IconTexts'
import { createUi5NavigationListPressEvent, ui5NavigationListHighlight, ui5NavigationListKey, ui5NavigationListParentKey } from './ui5NavigationList'

/**
 * sap.tnt.NavigationListGroup (SAPUI5 1.153): a collapsible group header with its first-level items, followed by a
 * separator (and preceded by one when it is the first group). In a collapsed list only the items and separators render.
 */
defineOptions({ name: 'Ui5NavigationListGroup' })
const props = withDefaults(defineProps<Ui5NavigationListGroupProps>(), { text: '', enabled: true, visible: true, expanded: true, hasExpander: true, tooltip: undefined, _firstGroup: false })
const emit = defineEmits<{
  'press': [event: Ui5NavigationListPressEvent]
  'update:expanded': [value: boolean]
}>()
const slots = defineSlots<{ default?: () => unknown }>()
const list = inject(ui5NavigationListKey)!
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-navigation-list-group-${generatedId}`)
const localExpanded = ref(props.expanded)
watch(() => props.expanded, value => localExpanded.value = value)
// Items in a group are first level; a disabled group disables them (NavigationListGroup#render).
provide(ui5NavigationListParentKey, { level: 0, enabled: computed(() => props.enabled) })
const itemCount = computed(() => ui5SlotChildren(slots.default?.()).length)
const listExpanded = computed(() => list.expanded.value)
const expandIcon = computed(() => sapIconRegistry[localExpanded.value ? 'navigation-down-arrow' : 'navigation-right-arrow'])
const expandTooltip = computed(() => !props.enabled ? '' : getUi5IconInfo(localExpanded.value ? 'sap-icon://collapse' : 'sap-icon://expand')?.text ?? '')
const textSegments = computed(() => ui5NavigationListHighlight(props.text, list.highlightedText.value))

function setExpanded(value: boolean) {
  if (!props.enabled || localExpanded.value === value || !props.hasExpander || !itemCount.value)
    return false
  localExpanded.value = value
  emit('update:expanded', value)
  return true
}
/** NavigationListItemBase#ontap with the group header as expander activation target. */
function onClick(event: MouseEvent) {
  if (props.enabled && !(event.target as HTMLElement | null)?.closest('.sapTntNLIExpandIcon')) {
    const press = createUi5NavigationListPressEvent({ id: id.value, key: id.value, text: props.text }, event)
    emit('press', press)
    if (press.defaultPrevented || !list.pressItem(press))
      return
  }
  if (!props.enabled)
    return
  setExpanded(!localExpanded.value)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === ' ')
    event.preventDefault()
  const rtl = document.documentElement.dir === 'rtl'
  if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft') || event.key === '-') {
    setExpanded(false)
    event.preventDefault()
    event.stopPropagation()
  }
  else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight') || event.key === '+') {
    setExpanded(true)
    event.preventDefault()
    event.stopPropagation()
  }
}

defineExpose({ getId: () => id.value, getExpanded: () => localExpanded.value, expand: () => setExpanded(true), collapse: () => setExpanded(false) })
</script>

<template>
  <template v-if="visible">
    <li v-if="_firstGroup" class="sapTntNLSeparator" role="none" />
    <template v-if="!listExpanded">
      <slot />
    </template>
    <li v-else :id="id" role="none">
      <div
        class="sapTntNLI sapTntNLGroup"
        :class="{ sapTntNLIDisabled: !enabled }"
        tabindex="-1"
        role="treeitem"
        :aria-owns="`${id}-subtree`"
        :aria-expanded="localExpanded ? 'true' : 'false'"
        :title="tooltip || text || undefined"
        @click="onClick"
        @keydown="onKeydown"
      >
        <span class="sapTntNLGroupText"><template v-for="(segment, index) in textSegments" :key="index"><span v-if="segment.highlight" class="sapTntNLIHighlight">{{ segment.text }}</span><template v-else>{{ segment.text }}</template></template></span>
        <span v-if="hasExpander && itemCount" :id="`${id}-expandIcon`" class="sapUiIcon sapUiIconMirrorInRTL sapTntNLIExpandIcon sapTntNLGroupIcon" :data-sap-ui-icon-content="expandIcon?.content" role="presentation" aria-hidden="true" :aria-label="expandTooltip || undefined" style="font-family: SAP-icons"><span v-if="expandTooltip" class="sapUiIconTitle" :title="expandTooltip" aria-hidden="true" /></span>
        <span v-else :id="`sap-ui-invisible-${id}-expandIcon`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
      </div>
      <ul :id="`${id}-subtree`" class="sapTntNLIItemsContainer" :class="{ sapTntNLIItemsContainerHidden: !localExpanded }" role="group" :aria-label="text">
        <slot />
      </ul>
    </li>
    <li class="sapTntNLSeparator" role="none" />
  </template>
</template>
