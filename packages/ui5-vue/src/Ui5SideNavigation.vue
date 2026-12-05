<script setup lang="ts">
import type { Ui5NavigationListItemInfo, Ui5NavigationListPressEvent, Ui5NavigationListSelectEvent, Ui5SideNavigationDesign } from './ui5NavigationList'
import { cloneVNode, computed, inject, nextTick, provide, ref, useId, useTemplateRef, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { ui5SideNavigationKey } from './ui5NavigationList'
import { getUi5TntMessage } from './ui5TntMessages'
import { ui5ToolPageKey } from './ui5ToolPage'

/**
 * sap.tnt.SideNavigation (SAPUI5 1.153 SideNavigationRenderer): the flexible NavigationList (default slot), the fixed
 * one below a separator, a footer list and, while expanded, the filter section. Both lists share expanded and the
 * selection; inside a ToolPage the side content follows its sideExpanded.
 */
const props = withDefaults(defineProps<{
  id?: string
  width?: string
  expanded?: boolean
  selectedKey?: string
  ariaLabel?: string
  design?: Ui5SideNavigationDesign
}>(), { width: undefined, expanded: true, selectedKey: undefined, ariaLabel: undefined, design: 'Decorated' })
const emit = defineEmits<{
  'itemSelect': [event: Ui5NavigationListSelectEvent]
  'itemPress': [event: Ui5NavigationListPressEvent]
  'update:selectedKey': [value: string | undefined]
}>()
const slots = defineSlots<{ default?: () => unknown, fixedItem?: () => unknown, footer?: () => unknown, filterSection?: () => unknown }>()
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-side-navigation-${generatedId}`)
const toolPage = inject(ui5ToolPageKey, undefined)
// ToolPageRenderer#renderAsideContent: the ToolPage sets the side content's expanded state.
const expanded = computed(() => toolPage ? toolPage.sideExpanded.value : props.expanded)
const navigation = useTemplateRef('navigation')
const filterSection = useTemplateRef('filterSection')
let previousFilterFocus: HTMLElement | undefined
watch(expanded, async (isExpanded) => {
  const nav = navigation.value
  if (!nav)
    return
  const active = nav.ownerDocument.activeElement
  if (!isExpanded) {
    previousFilterFocus = active instanceof HTMLElement && filterSection.value?.contains(active) ? active : undefined
    if (previousFilterFocus)
      nav.focus({ preventScroll: true })
    return
  }
  const previous = previousFilterFocus
  previousFilterFocus = undefined
  if (!previous || active !== nav)
    return
  await nextTick()
  if (expanded.value && nav.ownerDocument.activeElement === nav && filterSection.value?.contains(previous))
    previous.focus({ preventScroll: true })
})
const selectedKey = ref(props.selectedKey)
watch(() => props.selectedKey, value => selectedKey.value = value)

provide(ui5SideNavigationKey, {
  expanded,
  selectedKey,
  /** SideNavigation#_itemSelectionHandler */
  selectItem(item: Ui5NavigationListItemInfo) {
    selectedKey.value = item.key
    emit('update:selectedKey', item.key)
    emit('itemSelect', { item })
    toolPage?.onSideNavigationItemSelect()
  },
  /** SideNavigation#_itemPressHandler */
  pressItem(event: Ui5NavigationListPressEvent) {
    emit('itemPress', event)
    return !event.defaultPrevented
  },
})
const fixedNodes = computed(() => ui5SlotChildren(slots.fixedItem?.()).map(node => cloneVNode(node, { _fixed: true })))

defineExpose({
  getId: () => id.value,
  getExpanded: () => expanded.value,
  getSelectedKey: () => selectedKey.value,
  setSelectedKey: (key: string | undefined) => {
    selectedKey.value = key
  },
})
</script>

<template>
  <nav
    :id="id"
    ref="navigation"
    tabindex="-1"
    class="sapTntSideNavigation sapContrast sapContrastPlus"
    :class="{ sapTntSideNavigationNotExpanded: !expanded, sapTntSideNavigationNotExpandedWidth: !expanded, sapTntSideNavigationDesignPlain: design !== 'Decorated' }"
    :aria-roledescription="getUi5TntMessage('SIDENAVIGATION_ROLE_DESCRIPTION')"
    :aria-label="ariaLabel || undefined"
    data-sap-ui-fastnavgroup="true"
    :style="width ? { '--sapTntSideNavigation_ExpandedWidth': width } : undefined"
  >
    <div v-if="$slots.filterSection" v-show="expanded" ref="filterSection" class="sapTntSideNavigationFilterSection">
      <slot name="filterSection" />
    </div>
    <div :id="`${id}-Flexible`" class="sapTntSideNavigationFlexible">
      <div :id="`${id}-Flexible-Content`" class="sapTntSideNavigationFlexibleContent">
        <slot />
      </div>
    </div>
    <template v-if="fixedNodes.length">
      <div class="sapTntSideNavigationSeparator" role="separator" :aria-roledescription="getUi5TntMessage('SIDENAVIGATION_ROLE_DESCRIPTION_SEPARATOR')" aria-orientation="horizontal" />
      <div class="sapTntSideNavigationFixed">
        <component :is="node" v-for="(node, index) in fixedNodes" :key="node.key ?? index" />
      </div>
    </template>
    <footer v-if="$slots.footer" class="sapTntSideNavigationFooter">
      <slot name="footer" />
    </footer>
  </nav>
</template>
