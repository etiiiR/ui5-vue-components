<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5BlockBaseColumnLayout, Ui5ObjectPageImportance, Ui5ObjectPageSubSectionProps } from './ui5ObjectPage'
import { computed, h, inject, provide, ref, useId, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5BlockBase from './Ui5BlockBase.vue'
import Ui5Button from './Ui5Button.vue'
import { gridItemClasses, gridRootRendering } from './ui5Grid'
import { createUi5GridData } from './ui5GridData'
import { ui5ObjectPageBlockColumns, ui5ObjectPageBlockSpan, ui5ObjectPageFirstFocusable, ui5ObjectPageGridData, ui5ObjectPageHandleNavigationKey, ui5ObjectPageKey, ui5ObjectPageLastFocusedF7, ui5ObjectPageLowerImportance, ui5ObjectPageSectionKey, ui5ObjectPageShouldBeHidden, ui5ObjectPageSubSectionKey } from './ui5ObjectPage'
import Ui5ObjectPageLazyLoader from './Ui5ObjectPageLazyLoader.vue'
import { getUi5ObjectPageMessage } from './ui5ObjectPageMessages'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

/**
 * sap.uxap.ObjectPageSubSection (SAPUI5 1.153 ObjectPageSubSectionRenderer): the title line (OverflowToolbar with the
 * title and the actions), the blocks in a Grid with the layout's block columns, and the See More / See Less buttons for
 * the moreBlocks.
 */
const props = withDefaults(defineProps<Ui5ObjectPageSubSectionProps>(), {
  title: '',
  visible: true,
  showTitle: true,
  titleLevel: 'Auto',
  importance: 'High',
})
const slots = defineSlots<{
  default?: () => unknown
  moreBlocks?: () => unknown
  actions?: () => unknown
  heading?: () => unknown
}>()
const mode = defineModel<'Collapsed' | 'Expanded'>('mode', { default: 'Collapsed' })
const page = inject(ui5ObjectPageKey, undefined)
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-object-page-subsection-${generatedId}`)
const state = computed(() => page?.ux.value.subSections[id.value])
const rendered = computed(() => props.visible && (state.value?.visible ?? true))
const promoted = computed(() => state.value?.promoted ?? false)
/** ObjectPageSubSection#_getImportance / #_updateImportance: the section holds the show / hide state of its subsections. */
const section = inject(ui5ObjectPageSectionKey, undefined)
const importance = computed<Ui5ObjectPageImportance>(() => promoted.value && section ? ui5ObjectPageLowerImportance(section.importance.value, props.importance) : props.importance)
const importanceToShow = computed(() => page?.importanceToShow.value ?? 'Low')
const localHidden = ref(false)
watch(importanceToShow, level => localHidden.value = ui5ObjectPageShouldBeHidden(props.importance, level), { immediate: true })
const hidden = computed(() => section ? section.hiddenSubSections.value[id.value] ?? false : localHidden.value)
const showHideVisible = computed(() => ui5ObjectPageShouldBeHidden(importance.value, importanceToShow.value))
const subSectionRoot = ref<HTMLElement | null>(null)
/**
 * ObjectPageSubSection#onkeydown: F7 on the subsection focuses its last focused control (or the first focusable one),
 * F7 inside goes back to the subsection (or the section for a single subsection); the navigation keys move between the
 * subsections of the section.
 */
function onKeydown(event: KeyboardEvent) {
  const element = subSectionRoot.value
  if (!element)
    return
  if (event.key === 'F7') {
    event.stopPropagation()
    if (event.target === element) {
      const last = ui5ObjectPageLastFocusedF7.get(element)
      ;(last?.isConnected ? last : ui5ObjectPageFirstFocusable(element))?.focus()
    }
    else if (event.target instanceof HTMLElement) {
      ui5ObjectPageLastFocusedF7.set(element, event.target)
      const siblings = element.closest('.sapUxAPObjectPageSection')?.querySelectorAll('.sapUxAPObjectPageSubSection').length ?? 0
      ;(siblings > 1 ? element : element.closest<HTMLElement>('.sapUxAPObjectPageSection'))?.focus()
    }
    return
  }
  ui5ObjectPageHandleNavigationKey(event, element, 'subsection', page?.scrollToSection)
}
function toggleHidden() {
  const next = !hidden.value
  if (section)
    section.setSubSectionHidden(id.value, next)
  else
    localHidden.value = next
  // ObjectPageSubSection#_expandSection also expands the section.
  if (!next)
    section?.expand()
}
/** ObjectPageSubSection#_isTitleVisible */
const titleVisible = computed(() => props.showTitle && props.title.trim() !== '' && !(promoted.value && page?.iconTabBar.value))
const actions = computed(() => ui5SlotChildren(slots.actions?.()))
const titleLine = computed(() => titleVisible.value || actions.value.length > 0)
const sectionState = computed(() => Object.values(page?.ux.value.sections ?? {}).find(section => section.subSections.some(sub => sub.id === id.value)))
const tabindex = computed(() => {
  // ObjectPageLayout#_setSectionsFocusValues / ObjectPageSection#_setSubSectionsFocusValues: in the focused section with
  // several subsections, the first one with a title keeps the focus.
  const sectionId = sectionState.value?.id
  if (!sectionId || (page?.focusedSection.value ?? page?.ux.value.visibleSections[0]) !== sectionId)
    return -1
  const visible = sectionState.value!.subSections.filter(sub => sub.visible)
  return visible.length > 1 && visible[0]?.id === id.value ? 0 : -1
})
const moreBlocks = computed(() => ui5SlotChildren(slots.moreBlocks?.()))
/** ObjectPageSubSection#refreshSeeMoreVisibility: more blocks, or a visible BlockBase with showSubSectionMore. */
const hasMore = computed(() => moreBlocks.value.length > 0 || ui5SlotChildren(slots.default?.()).some(block => block.type === Ui5BlockBase && block.props?.visible !== false && flag(block.props?.showSubSectionMore ?? block.props?.['show-sub-section-more'])))
function flag(value: unknown) {
  return value === true || value === ''
}
const blockColumns = computed(() => ui5ObjectPageBlockColumns(page?.subSectionLayout.value ?? 'TitleOnTop', page?.twoColumnsForLargeScreen.value ?? false))
const loaded = computed(() => page?.subSectionLoaded(id.value) ?? true)
provide(ui5ObjectPageSubSectionKey, { mode: computed(() => mode.value), columns: blockColumns, loaded })
const showMoreText = computed(() => getUi5ObjectPageMessage('SHOW_MORE'))
const showLessText = computed(() => getUi5ObjectPageMessage('SHOW_LESS'))
/** ObjectPageSubSection#_unStashControlsAsync: a loaded lazy loader's content takes its place among the blocks. */
function expandLazyLoaders(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) => {
    if (node.type !== Ui5ObjectPageLazyLoader)
      return [node]
    if (!loaded.value)
      return []
    const content = node.children && typeof node.children === 'object' && !Array.isArray(node.children) ? (node.children as Record<string, (() => unknown) | undefined>).default : undefined
    return ui5SlotChildren(content?.())
  })
}
// Rendered inline (a prop-less functional component would not update when only the slot content changes).
function blockGrid() {
  const blocks = expandLazyLoaders([...ui5SlotChildren(slots.default?.()), ...(mode.value === 'Expanded' ? moreBlocks.value : [])]).filter(block => block.props?.visible !== false)
  const gridId = `${id.value}-innerGrid`
  const data = ui5ObjectPageGridData(blocks.map(block => ui5ObjectPageBlockSpan((block.props?.columnLayout ?? block.props?.['column-layout']) as Ui5BlockBaseColumnLayout | undefined, block.type === Ui5BlockBase)), blockColumns.value)
  const context = { defaultSpan: 'XL12 L12 M12 S12', defaultIndent: 'XL0 L0 M0 S0', spanXLChanged: false, indentXLChanged: false }
  const media = hidden.value || section?.hidden.value ? page?.windowMedia.value : page?.gridMedia.value
  const root = gridRootRendering({ width: '100%', vSpacing: 1, hSpacing: 1, position: 'Left' }, (media ?? 'Desktop') as Parameters<typeof gridRootRendering>[1])
  return h('div', { id: gridId, class: root.classes }, blocks.map((block, index) => h('div', {
    id: `${gridId}-wrapperfor-${String(block.props?.id ?? `${id.value}-block${index}`)}`,
    class: gridItemClasses(createUi5GridData(data[index]), context, true),
  }, [block])))
}
</script>

<template>
  <div
    v-if="rendered"
    :id="id"
    ref="subSectionRoot"
    class="sapUxAPObjectPageSubSection ui-helper-clearfix"
    :class="{ sapUxAPObjectPageSubSectionWithSeeMore: hasMore, sapUxAPObjectPageSubSectionPromoted: promoted, sapUxAPObjectPageSubSectionFocusable: titleVisible }"
    :role="titleVisible && !promoted ? 'region' : undefined"
    :aria-labelledby="titleVisible && !promoted ? `${id}-headerTitle` : undefined"
    :tabindex="titleVisible ? tabindex : undefined"
    @keydown="onKeydown"
  >
    <span class="sapUxAPObjectPageSubSectionFocusSpan" />
    <div v-if="titleLine" :id="`${id}-header`" class="sapUxAPObjectPageSubSectionHeader" :class="{ titleOnLeftLayout: page?.subSectionLayout.value === 'TitleOnLeft' }">
      <Ui5OverflowToolbar :id="`${id}-_headerToolbar`" class="sapUxAPObjectPageSubSectionHeaderToolbar" design="Transparent" width="100%" :style="'Clear' as never">
        <Ui5Title
          v-if="titleVisible"
          :id="`${id}-headerTitle`"
          class="sapUxAPObjectPageSubSectionTitle"
          :level="promoted ? 'H3' : 'H4'"
          :title-style="promoted ? 'H4' : 'H5'"
          :wrapping="!promoted"
          :text="title"
        >
          <slot name="heading">
            {{ title }}
          </slot>
        </Ui5Title>
        <Ui5ToolbarSpacer />
        <slot name="actions" />
      </Ui5OverflowToolbar>
      <Ui5Button v-if="showHideVisible" :id="`${id}--showHide`" class="sapUxAPShowHideButton" type="Transparent" :text="getUi5ObjectPageMessage(hidden ? 'SHOW' : 'HIDE')" @press="toggleHidden" />
      <span v-else :id="`sap-ui-invisible-${id}--showHide`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
    </div>
    <div class="ui-helper-clearfix sapUxAPBlockContainer" :style="hidden ? { display: 'none' } : undefined">
      <component :is="blockGrid()" />
    </div>
    <div class="sapUxAPSubSectionSeeMoreContainer" :style="hidden ? { display: 'none' } : undefined">
      <Ui5Button v-if="mode !== 'Expanded'" :id="`${id}--seeMore`" class="sapUxAPSubSectionSeeMoreButton" :class="{ sapUxAPSubSectionSeeMoreButtonVisible: hasMore }" type="Transparent" :text="showMoreText" @press="mode = 'Expanded'" />
      <span v-else :id="`sap-ui-invisible-${id}--seeMore`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
      <Ui5Button v-if="mode === 'Expanded'" :id="`${id}--seeLess`" class="sapUxAPSubSectionSeeMoreButton" :class="{ sapUxAPSubSectionSeeMoreButtonVisible: hasMore }" type="Transparent" :text="showLessText" @press="mode = 'Collapsed'" />
      <span v-else :id="`sap-ui-invisible-${id}--seeLess`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
    </div>
  </div>
</template>
