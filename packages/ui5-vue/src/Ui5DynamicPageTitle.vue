<script setup lang="ts">
import type { Ui5DynamicPageTitleProps, Ui5DynamicPageTitleStateChangeEvent } from './ui5DynamicPageParts'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, inject, ref, useId, useTemplateRef, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5Button from './Ui5Button.vue'
import { getUi5DynamicPageMessage } from './ui5DynamicPageMessages'
import { ui5DynamicPagePartsKey, ui5DynamicPageTitleShrinkFactors } from './ui5DynamicPageParts'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import Ui5ToolbarSeparator from './Ui5ToolbarSeparator.vue'
import { useUi5GridLayoutDelegate } from './useUi5GridLayoutDelegate'

const props = defineProps<Ui5DynamicPageTitleProps>()
const emit = defineEmits<{ stateChange: [event: Ui5DynamicPageTitleStateChangeEvent] }>()
const slots = defineSlots<{
  default?: () => unknown
  heading?: () => unknown
  snappedHeading?: () => unknown
  expandedHeading?: () => unknown
  content?: () => unknown
  snappedContent?: () => unknown
  expandedContent?: () => unknown
  snappedTitleOnMobile?: () => unknown
  breadcrumbs?: () => unknown
  actions?: () => unknown
  navigationActions?: () => unknown
}>()
const localExpanded = defineModel<boolean>('expanded', { default: true })
const page = inject(ui5DynamicPagePartsKey, undefined)
const generatedId = useId()
const id = computed(() => props.id ?? page?.titleId.value ?? `ui5-dynamic-page-title-${generatedId}`)
const root = useTemplateRef<HTMLElement>('root')
const { gridWidth, windowWidth } = useUi5GridLayoutDelegate(root)
const currentWidth = computed(() => gridWidth.value || windowWidth.value)
const expanded = computed(() => page?.expanded.value ?? localExpanded.value)
const toggleEnabled = computed(() => page?.toggleEnabled.value ?? props.toggleEnabled)
const mobileTitle = computed(() => !expanded.value && (page?.phone.value ?? currentWidth.value < 600) && !!slots.snappedTitleOnMobile)
const shrink = computed(() => ui5DynamicPageTitleShrinkFactors(props.areaShrinkRatio, props.primaryArea))
/**
 * DynamicPageTitle#_shouldRenderNavigationActionsInTopArea: below 1280px the navigation actions move to the top area
 * when there are breadcrumbs or actions; otherwise they stay in the main area after the separator.
 */
const navigationInTop = computed(() => Boolean(slots.navigationActions) && currentWidth.value < 1280 && Boolean(slots.breadcrumbs || slots.actions))
const topNavigationArea = ref<HTMLElement | null>(null)
const mainNavigationArea = ref<HTMLElement | null>(null)
const navigationTarget = computed(() => navigationInTop.value ? topNavigationArea.value : mainNavigationArea.value)
/** DynamicPageTitle#_getARIALabelReferences: the heading control (its id), else the heading area. */
function headingId() {
  const node = ui5SlotChildren((expanded.value ? slots.heading ?? slots.default ?? slots.expandedHeading : slots.heading ?? slots.default ?? slots.snappedHeading)?.())[0]
  const nodeId = node?.props?.id
  return typeof nodeId === 'string' && nodeId ? nodeId : null
}
const language = useUi5LocaleLanguage()
const expandText = computed(() => getUi5DynamicPageMessage(language.value, 'EXPAND_HEADER_BUTTON_TOOLTIP'))
const toggleHeaderText = computed(() => getUi5DynamicPageMessage(language.value, 'TOGGLE_HEADER'))

watch(expanded, (isExpanded) => {
  const parameters = Object.freeze({ isExpanded })
  emit('stateChange', { type: 'stateChange', parameters, getParameter: () => isExpanded, getParameters: () => parameters })
})

function toggle(source: 'title' | 'indicator') {
  if (!toggleEnabled.value)
    return
  if (page)
    page.toggle(source)
  else
    localExpanded.value = !localExpanded.value
}

function onTitleClick(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('button,input,select,textarea,a,[role="button"]'))
    return
  toggle('title')
}
</script>

<template>
  <!-- DynamicPageTitleRenderer (SAPUI5 1.153): focus span, top area, main area, snapped / expanded content, expand button. -->
  <div :id="id" ref="root" class="sapFDynamicPageTitle" :class="[backgroundDesign && `sapFDynamicPageTitle${backgroundDesign}`, { sapContrast: mobileTitle }]" @click="onTitleClick">
    <span
      :id="`${id}-focusSpan`" class="sapFDynamicPageTitleFocusSpan" role="button" tabindex="0"
      :style="toggleEnabled ? undefined : { display: 'none' }"
      :aria-expanded="expanded" :aria-controls="ariaControls"
      :aria-labelledby="headingId() ?? `${id}-heading-label`" :aria-describedby="[`${id}-toggleHeaderText`, ...(ariaDescribedBy ?? [])].join(' ')"
      @click.stop="toggle('indicator')" @keydown.enter.prevent="toggle('indicator')" @keydown.space.prevent="toggle('indicator')"
    />
    <div
      v-if="$slots.breadcrumbs || $slots.navigationActions"
      :id="`${id}-top`"
      class="sapFDynamicPageTitleTop"
      :class="{ sapFDynamicPageTitleTopBreadCrumbsOnly: $slots.breadcrumbs && !navigationInTop, sapFDynamicPageTitleTopNavActionsOnly: !$slots.breadcrumbs && $slots.navigationActions, sapUiHidden: mobileTitle || (!$slots.breadcrumbs && !navigationInTop) }"
    >
      <div v-if="$slots.breadcrumbs" :id="`${id}-breadcrumbs`" class="sapFDynamicPageTitleTopLeft">
        <slot name="breadcrumbs" />
      </div>
      <div v-if="$slots.navigationActions" :id="`${id}-topNavigationArea`" ref="topNavigationArea" class="sapFDynamicPageTitleTopRight" />
    </div>
    <div :id="`${id}-main`" class="sapFDynamicPageTitleMain" :class="{ sapFDynamicPageTitleMainNoContent: !$slots.content, sapUiHidden: mobileTitle }">
      <div class="sapFDynamicPageTitleMainInner">
        <div :id="`${id}-left-inner`" class="sapFDynamicPageTitleMainHeading" :style="{ flexShrink: shrink[0] }">
          <div :id="headingId() ? undefined : `${id}-heading-label`" class="sapFDynamicPageTitleHeading-CTX sapFDynamicPageTitleMainHeadingInner">
            <slot v-if="$slots.heading || $slots.default" name="heading">
              <slot />
            </slot>
            <template v-else>
              <div v-if="$slots.snappedHeading" :id="`${id}-snapped-heading-wrapper`" :class="{ sapUiHidden: expanded }">
                <slot name="snappedHeading" />
              </div>
              <div v-if="$slots.expandedHeading" :id="`${id}-expand-heading-wrapper`" :class="{ sapUiHidden: !expanded }">
                <slot name="expandedHeading" />
              </div>
            </template>
          </div>
        </div>
        <div :id="`${id}-content`" class="sapFDynamicPageTitleMainContent sapFDynamicPageTitleContent-CTX" :class="{ sapFDynamicPageTitleMainContentHasContent: !!$slots.content }" :style="{ flexShrink: shrink[1] }">
          <slot name="content" />
        </div>
        <div :id="`${id}-mainActions`" class="sapFDynamicPageTitleMainActions" :class="{ sapFDynamicPageTitleMainActionsHasContent: !!$slots.actions }" :style="{ flexShrink: shrink[2] }">
          <Ui5OverflowToolbar v-if="$slots.actions" :id="`${id}-_actionsToolbar`" toolbar-style="Clear" design="Transparent" class="sapFDynamicPageTitleActionsBar">
            <slot name="actions" />
          </Ui5OverflowToolbar>
        </div>
      </div>
      <div v-if="$slots.navigationActions" :id="`${id}-mainNavigationAreaWrapper`" class="sapFDynamicPageTitleMainNavigationArea">
        <Ui5ToolbarSeparator :id="`${id}-separator`" :class="{ sapUiHidden: navigationInTop || !$slots.actions }" />
        <div :id="`${id}-mainNavigationArea`" ref="mainNavigationArea" class="sapFDynamicPageTitleMainNavigationAreaInner" />
      </div>
    </div>
    <!-- The navigation actions toolbar moves between the top and the main area (Teleport keeps its controls). -->
    <Teleport v-if="$slots.navigationActions" :to="navigationTarget || 'body'" :disabled="!navigationTarget">
      <Ui5Toolbar :id="`${id}-navActionsToolbar`" toolbar-style="Clear" class="sapFDynamicPageTitleActionsBar">
        <slot name="navigationActions" />
      </Ui5Toolbar>
    </Teleport>
    <div v-if="$slots.expandedContent || ($slots.snappedContent && !mobileTitle)" class="sapFDynamicPageTitleMainHeadingSnappedExpandContent" :class="{ sapFDynamicPageTitleMainSnapContentVisible: $slots.snappedContent && !expanded, sapFDynamicPageTitleMainExpandContentVisible: $slots.expandedContent && expanded }">
      <div v-if="$slots.snappedContent && !mobileTitle" :id="`${id}-snapped-wrapper`" class="sapFDynamicPageTitleSnapped" :class="{ sapUiHidden: expanded }">
        <slot name="snappedContent" />
      </div>
      <div v-if="$slots.expandedContent" :id="`${id}-expand-wrapper`" class="sapFDynamicPageTitleExpanded" :class="{ sapUiHidden: !expanded }">
        <slot name="expandedContent" />
      </div>
    </div>
    <div v-if="$slots.snappedTitleOnMobile" :id="`${id}-snapped-title-on-mobile-wrapper`" :class="{ sapUiHidden: !mobileTitle }">
      <slot name="snappedTitleOnMobile" />
    </div>
    <!-- DynamicPageTitle.TOGGLE_HEADER_TEXT_ID: an InvisibleText in the static area (body), not in the title DOM. -->
    <Teleport to="body">
      <span :id="`${id}-toggleHeaderText`" class="sapUiInvisibleText" aria-hidden="true">{{ toggleHeaderText }}</span>
    </Teleport>
    <Ui5Button
      :id="`${id}-expandBtn`"
      class="sapFDynamicPageToggleHeaderIndicator" :class="{ sapUiHidden: !toggleEnabled || expanded }" icon="sap-icon://slim-arrow-down" :tooltip="expandText" :aria-label="expandText"
      @press="toggle('indicator')" @mouseover="page?.hoverIndicator(true)" @mouseout="page?.hoverIndicator(false)"
    />
  </div>
</template>
