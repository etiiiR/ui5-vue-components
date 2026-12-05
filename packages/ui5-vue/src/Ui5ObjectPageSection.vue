<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ObjectPageImportance, Ui5ObjectPageSectionProps } from './ui5ObjectPage'
import { cloneVNode, computed, h, inject, provide, ref, useId, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5Button from './Ui5Button.vue'
import { gridItemClasses, gridRootRendering } from './ui5Grid'
import { createUi5GridData } from './ui5GridData'
import { ui5ObjectPageFirstFocusable, ui5ObjectPageGridData, ui5ObjectPageHandleNavigationKey, ui5ObjectPageKey, ui5ObjectPageLastFocusedF7, ui5ObjectPageLowerImportance, ui5ObjectPageSectionKey, ui5ObjectPageShouldBeHidden, ui5ObjectPageSubSectionId } from './ui5ObjectPage'
import { getUi5ObjectPageMessage } from './ui5ObjectPageMessages'
import Ui5ObjectPageSubSection from './Ui5ObjectPageSubSection.vue'
import Ui5Title from './Ui5Title.vue'

/**
 * sap.uxap.ObjectPageSection (SAPUI5 1.153 ObjectPageSectionRenderer): the section header with its title (hidden when the
 * only subsection is promoted) and the subsections in a Grid, each spanning all columns on its own line.
 */
const props = withDefaults(defineProps<Ui5ObjectPageSectionProps>(), {
  title: '',
  visible: true,
  showTitle: true,
  titleUppercase: true,
  wrapTitle: false,
  titleLevel: 'Auto',
  importance: 'High',
})
const slots = defineSlots<{ default?: () => unknown, heading?: () => unknown }>()
const page = inject(ui5ObjectPageKey, undefined)
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-object-page-section-${generatedId}`)
const state = computed(() => page?.ux.value.sections[id.value])
const rendered = computed(() => props.visible && (state.value?.visible ?? true))
const promoted = computed(() => state.value?.hasPromotedSubSection ?? false)
const visibleSubSections = computed(() => state.value?.subSections.filter(sub => sub.visible) ?? [])
/** ObjectPageSection#_isTitleVisible / #_isTitleAriaVisible (no show/hide buttons yet). */
const iconTabBar = computed(() => page?.iconTabBar.value ?? false)
/**
 * Importance (ObjectPageSection#_updateImportance): content below the importance shown at the current size is hidden
 * behind the Expand / Collapse button; hidden subsections are shown or hidden together with Show All / Show Less.
 */
const sectionImportance = computed<Ui5ObjectPageImportance>(() => promoted.value ? 'High' : props.importance)
const importanceToShow = computed(() => page?.importanceToShow.value ?? 'Low')
const hidden = ref(false)
const hiddenSubSections = ref<Record<string, boolean>>({})
function subSectionImportance(node: VNode): Ui5ObjectPageImportance {
  const own = (node.props?.importance ?? 'High') as Ui5ObjectPageImportance
  return promoted.value ? ui5ObjectPageLowerImportance(props.importance, own) : own
}
// ObjectPageSection#_updateImportance runs before the UX rules promote a subsection: the own importances decide the state.
watch(importanceToShow, (level) => {
  hidden.value = ui5ObjectPageShouldBeHidden(props.importance, level)
  hiddenSubSections.value = Object.fromEntries(subSectionNodes().map(node => [String(node.props?.id), ui5ObjectPageShouldBeHidden((node.props?.importance ?? 'High') as Ui5ObjectPageImportance, level)]))
}, { immediate: true })
provide(ui5ObjectPageSectionKey, {
  hiddenSubSections,
  setSubSectionHidden(subSectionId, value) {
    hiddenSubSections.value = { ...hiddenSubSections.value, [subSectionId]: value }
  },
  expand: () => hidden.value = false,
  importance: computed(() => props.importance),
  hidden,
})
const showHideVisible = computed(() => ui5ObjectPageShouldBeHidden(sectionImportance.value, importanceToShow.value))
/** ObjectPageSection#_getShouldDisplayShowHideAllButton */
const showHideAllVisible = computed(() => subSectionNodes().some(node => ui5ObjectPageShouldBeHidden(subSectionImportance(node), importanceToShow.value)))
const thereAreHiddenSubSections = computed(() => Object.values(hiddenSubSections.value).some(Boolean))
const buttonsInHeader = computed(() => hidden.value || showHideAllVisible.value)
/** ObjectPageSection#_showHideContentAllContent */
function showHideAll() {
  const show = thereAreHiddenSubSections.value
  if (hidden.value && show)
    hidden.value = false
  hiddenSubSections.value = Object.fromEntries(subSectionNodes().map((node) => {
    const subSectionId = String(node.props?.id)
    return [subSectionId, show ? false : ui5ObjectPageShouldBeHidden(subSectionImportance(node), importanceToShow.value) || (hiddenSubSections.value[subSectionId] ?? false)]
  }))
}
/** ObjectPageSection#_isTitleVisible / #_isTitleAriaVisible: the show / hide buttons need the title line. */
const titleVisible = computed(() => !promoted.value && props.showTitle && (!iconTabBar.value || buttonsInHeader.value))
const titleAriaVisible = computed(() => !promoted.value && ((props.showTitle && !iconTabBar.value) || buttonsInHeader.value))
const firstSubSectionNode = computed(() => subSectionNodes()[0])
/** ObjectPageSection#_getAriaLabelledById */
const labelledBy = computed(() => {
  // ObjectPageSection#_getAriaLabelledById: in IconTabBar mode the anchor tab (ABHelper#_setAriaLabelledByAnchorButton).
  if (iconTabBar.value)
    return page?.anchorTabId(id.value)
  if (promoted.value) {
    const first = firstSubSectionNode.value
    const title = String(first?.props?.title ?? '')
    return first && first.props?.showTitle !== false && title.trim() ? `${String(first.props?.id)}-headerTitle` : undefined
  }
  return titleVisible.value ? `${id.value}-title` : undefined
})
/** ObjectPageSection#_shouldHaveStickyHeader */
const sticky = computed(() => {
  const first = firstSubSectionNode.value
  const firstHasTitleLine = Boolean(first && first.props?.showTitle !== false && String(first.props?.title ?? '').trim())
  return titleVisible.value && visibleSubSections.value.length <= 1 && !firstHasTitleLine
})
const sectionRoot = ref<HTMLElement | null>(null)
/** ObjectPageSectionBase#onkeydown (Space, F7) and the section navigation keys. */
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'F7') {
    // F7 on the section: into its only subsection (its last focused control), else to the first action of the first one.
    const subSections = sectionRoot.value?.querySelectorAll<HTMLElement>('.sapUxAPObjectPageSubSection') ?? []
    if (subSections.length === 1) {
      const sub = subSections[0]!
      const last = ui5ObjectPageLastFocusedF7.get(sub)
      ;(last?.isConnected ? last : ui5ObjectPageFirstFocusable(sub))?.focus()
    }
    else {
      subSections[0]?.querySelector<HTMLElement>('.sapUxAPObjectPageSubSectionHeaderToolbar button:not(.sapMTBHiddenElement)')?.focus()
    }
    return
  }
  if (sectionRoot.value)
    ui5ObjectPageHandleNavigationKey(event, sectionRoot.value, 'section', page?.scrollToSection)
}
const tabindex = computed(() => iconTabBar.value || (page?.focusedSection.value ?? page?.ux.value.visibleSections[0]) === id.value ? 0 : -1)

function subSectionNodes(): VNode[] {
  return ui5SlotChildren(slots.default?.())
    .map((node, index) => node.type === Ui5ObjectPageSubSection && !node.props?.id ? cloneVNode(node, { id: ui5ObjectPageSubSectionId(id.value, index) }) : node)
    .filter(node => node.props?.visible !== false && page?.ux.value.subSections[String(node.props?.id)]?.visible !== false)
}
// Rendered inline (a prop-less functional component would not update when only the slot content changes).
function subSectionGrid() {
  const nodes = subSectionNodes()
  const gridId = `${id.value}-innerGrid`
  // ObjectPageSection#_applyLayout: subsections take all 4 columns ("all" column span) by default.
  const data = ui5ObjectPageGridData(nodes.map(() => ({ min: 4, autoExtend: true })), { M: 2, L: 3, XL: 4 })
  const context = { defaultSpan: 'XL12 L12 M12 S12', defaultIndent: 'XL0 L0 M0 S0', spanXLChanged: false, indentXLChanged: false }
  const media = hidden.value ? page?.windowMedia.value : page?.gridMedia.value
  const root = gridRootRendering({ width: '100%', vSpacing: 1, hSpacing: 1, position: 'Left' }, (media ?? 'Desktop') as Parameters<typeof gridRootRendering>[1])
  return h('div', { id: gridId, class: root.classes }, nodes.map((node, index) => h('div', {
    id: `${gridId}-wrapperfor-${String(node.props?.id)}`,
    class: gridItemClasses(createUi5GridData(data[index]), context, true),
  }, [node])))
}
</script>

<template>
  <section
    v-if="rendered"
    :id="id"
    ref="sectionRoot"
    class="sapUxAPObjectPageSection"
    :class="{ sapUxAPObjectPageSectionNoTitle: !titleVisible, sapUxAPObjectPageSectionWrapTitle: wrapTitle, sapUxAPObjectPageSectionFirstVisible: state?.firstVisible || iconTabBar }"
    :role="titleVisible || labelledBy ? 'region' : undefined"
    :aria-labelledby="labelledBy"
    data-sap-ui-fastnavgroup="true"
    :tabindex="tabindex"
    @keydown="onKeydown"
  >
    <div v-if="$slots.heading" class="sapUxAPObjectPageSectionHeading">
      <slot name="heading" />
    </div>
    <div
      :id="`${id}-header`"
      class="sapUxAPObjectPageSectionHeader"
      :class="{ sapUxAPObjectPageSectionHeaderHidden: !titleAriaVisible, sapUxAPObjectPageSectionHeaderCompact: visibleSubSections.length > 1 && !buttonsInHeader, sapUxAPObjectPageSectionHeaderSticky: sticky }"
      :aria-hidden="titleAriaVisible ? undefined : 'true'"
    >
      <template v-if="titleVisible">
        <Ui5Title :id="`${id}-title`" class="sapUxAPObjectPageSectionTitle" :class="{ sapUxAPObjectPageSectionTitleUppercase: titleUppercase }" level="H3" title-style="H4" :wrapping="wrapTitle" :text="title" />
        <Ui5Button v-if="showHideAllVisible" :id="`${id}--showHideAll`" class="sapUxAPShowHideButton" type="Transparent" :text="getUi5ObjectPageMessage(thereAreHiddenSubSections ? 'SHOW_ALL' : 'HIDE_ALL')" @press="showHideAll" />
        <span v-else :id="`sap-ui-invisible-${id}--showHideAll`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
        <Ui5Button v-if="showHideVisible" :id="`${id}--showHide`" class="sapUxAPShowHideButton" type="Transparent" :text="getUi5ObjectPageMessage(hidden ? 'SHOW' : 'HIDE')" @press="hidden = !hidden" />
        <span v-else :id="`sap-ui-invisible-${id}--showHide`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
      </template>
    </div>
    <div class="sapUxAPObjectPageSectionContainer" :style="hidden ? { display: 'none' } : undefined">
      <component :is="subSectionGrid()" />
    </div>
  </section>
</template>
