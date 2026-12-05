<script setup lang="ts">
import type { Ui5ButtonType } from './ui5Button'
import type { Ui5FSemanticPageProps, Ui5FSemanticPlacedAction, Ui5FSemanticPressEvent } from './ui5FSemanticPage'
import { computed, reactive, ref, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5ActionSheet from './Ui5ActionSheet.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5DynamicPage from './Ui5DynamicPage.vue'
import Ui5DynamicPageHeader from './Ui5DynamicPageHeader.vue'
import Ui5DynamicPageTitle from './Ui5DynamicPageTitle.vue'
import { getUi5FioriFMessage } from './ui5FioriFMessages'
import { ui5FSemanticPlacement } from './ui5FSemanticPage'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5OverflowToolbarButton from './Ui5OverflowToolbarButton.vue'
import Ui5OverflowToolbarToggleButton from './Ui5OverflowToolbarToggleButton.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

/**
 * sap.f.semantic.SemanticPage (SAPUI5 1.153): a DynamicPage whose semantic actions are placed by SemanticConfiguration: the title
 * main action, the text and icon actions and the Share menu in the title actions, full screen / exit full screen / close as
 * navigation actions, and the messages indicator, draft indicator, main, positive and negative actions in the footer.
 * With one visible share action it is shown directly in the title instead of the Share menu.
 */
const props = withDefaults(defineProps<Ui5FSemanticPageProps>(), {
  id: undefined,
  headerExpanded: true,
  headerPinnable: true,
  preserveHeaderStateOnScroll: false,
  toggleHeaderOnTitleClick: true,
  showFooter: false,
  titlePrimaryArea: 'Begin',
  titleAreaShrinkRatio: '1:1.6:1.6',
  fitContent: false,
  landmarkInfo: null,
  actions: () => ({}),
})
const emit = defineEmits<{ 'press': [event: Ui5FSemanticPressEvent], 'update:headerExpanded': [value: boolean] }>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-f-semantic-page-${generatedId}`)
const text = (key: Parameters<typeof getUi5FioriFMessage>[0], args: readonly (string | number)[] = []) => getUi5FioriFMessage(key, args)

const placement = computed(() => ui5FSemanticPlacement(props.actions))
const expanded = computed({ get: () => props.headerExpanded, set: value => emit('update:headerExpanded', value) })

// SemanticToggleButton keeps its own pressed state.
const pressed = reactive<Record<string, boolean>>({})
watch(() => props.actions, (actions) => {
  for (const [name, settings] of Object.entries(actions))
    pressed[name] = !!settings?.pressed
}, { immediate: true, deep: true })

function press(action: Ui5FSemanticPlacedAction, event?: { pressed?: boolean }) {
  if (action.settings.enabled === false)
    return
  if (action.config.kind === 'toggle') {
    pressed[action.name] = event?.pressed ?? !pressed[action.name]
    emit('press', { action: action.name, pressed: pressed[action.name] })
    return
  }
  emit('press', { action: action.name })
}
function onToggle(action: Ui5FSemanticPlacedAction, event: { pressed?: boolean, parameters?: { pressed?: boolean } }) {
  press(action, { pressed: event.parameters?.pressed ?? event.pressed })
}
function actionText(action: Ui5FSemanticPlacedAction) {
  if (action.name === 'messagesIndicator')
    return String(action.settings.count ?? 0)
  return action.settings.text ?? (action.config.textKey ? text(action.config.textKey) : '')
}
function baseProps(action: Ui5FSemanticPlacedAction) {
  const { config, settings } = action
  const tooltip = settings.tooltip
    ?? (action.name === 'messagesIndicator' ? `${settings.count ?? 0} ${text('SEMANTIC_CONTROL_MESSAGES_INDICATOR')}` : config.tooltipKey ? text(config.tooltipKey) : undefined)
  return {
    id: `${controlId.value}-${action.name}`,
    text: actionText(action),
    icon: settings.icon ?? config.icon,
    enabled: settings.enabled !== false,
    type: config.buttonType as Ui5ButtonType,
    // OverflowToolbarButton shows its text as tooltip; the toggle variant keeps the icon's own tooltip (as in SAPUI5).
    tooltip: tooltip ?? (config.iconOnly && config.kind === 'button' ? actionText(action) : undefined),
  }
}
function toggleProps(action: Ui5FSemanticPlacedAction) {
  return { ...baseProps(action), pressed: !!pressed[action.name] }
}

// Custom share actions and the save-as-tile button count for the Share menu (SemanticShareMenu#_getVisibleActions).
const customShareCount = computed(() => ui5SlotChildren(slots.customShareActions?.()).length + (slots.saveAsTileAction ? 1 : 0))
const shareCount = computed(() => placement.value.shareMenu.length + customShareCount.value)
const showShareMenu = computed(() => shareCount.value > 1)
const singleSemantic = computed(() => shareCount.value === 1 ? placement.value.singleShareAction : null)
const singleCustom = computed(() => shareCount.value === 1 && !placement.value.singleShareAction && !!(slots.customShareActions || slots.saveAsTileAction))
const shareOpen = ref(false)
const shareButtonId = computed(() => `${controlId.value}-shareMenu-shareButton`)

const hasTitleActions = computed(() => placement.value.titleText.length > 0 || placement.value.titleIcon.length > 0 || showShareMenu.value || !!singleSemantic.value || singleCustom.value
  || !!slots.titleCustomTextActions || !!slots.titleCustomIconActions)
const hasHeader = computed(() => !!slots.headerContent)

defineExpose({ getId: () => controlId.value })
</script>

<template>
  <div :id="controlId" class="sapFSemanticPage">
    <Ui5DynamicPage
      :id="`${controlId}-page`" v-model:header-expanded="expanded" :header-pinnable="headerPinnable" :preserve-header-state-on-scroll="preserveHeaderStateOnScroll"
      :toggle-header-on-title-click="toggleHeaderOnTitleClick" :show-footer="showFooter" :fit-content="fitContent" :landmark-info="landmarkInfo"
      :_aria-role-description="text('SEMANTIC_PAGE_ROLE_DESCRIPTION')"
    >
      <template #title>
        <Ui5DynamicPageTitle :id="`${controlId}-pageTitle`" :primary-area="titlePrimaryArea" :area-shrink-ratio="titleAreaShrinkRatio">
          <template v-if="slots.titleHeading" #heading>
            <slot name="titleHeading" />
          </template>
          <template v-if="slots.titleExpandedHeading" #expandedHeading>
            <slot name="titleExpandedHeading" />
          </template>
          <template v-if="slots.titleSnappedHeading" #snappedHeading>
            <slot name="titleSnappedHeading" />
          </template>
          <template v-if="slots.titleBreadcrumbs" #breadcrumbs>
            <slot name="titleBreadcrumbs" />
          </template>
          <template v-if="slots.titleSnappedOnMobile" #snappedTitleOnMobile>
            <slot name="titleSnappedOnMobile" />
          </template>
          <template v-if="slots.titleSnappedContent" #snappedContent>
            <slot name="titleSnappedContent" />
          </template>
          <template v-if="slots.titleExpandedContent" #expandedContent>
            <slot name="titleExpandedContent" />
          </template>
          <template v-if="slots.titleContent" #content>
            <slot name="titleContent" />
          </template>
          <template v-if="hasTitleActions" #actions>
            <template v-for="action in placement.titleText.filter(a => a.config.mainAction)" :key="action.name">
              <Ui5Button v-bind="baseProps(action)" @press="press(action)" />
            </template>
            <slot name="titleCustomTextActions" />
            <template v-for="action in placement.titleText.filter(a => !a.config.mainAction)" :key="action.name">
              <Ui5Button v-bind="baseProps(action)" @press="press(action)" />
            </template>
            <slot v-if="singleCustom" name="customShareActions" />
            <slot v-if="singleCustom" name="saveAsTileAction" />
            <slot name="titleCustomIconActions" />
            <template v-for="action in placement.titleIcon" :key="action.name">
              <Ui5OverflowToolbarToggleButton v-if="action.config.kind === 'toggle'" v-bind="toggleProps(action)" @press="onToggle(action, $event)" />
              <Ui5OverflowToolbarButton v-else v-bind="baseProps(action)" @press="press(action)" />
            </template>
            <Ui5OverflowToolbarButton v-if="singleSemantic" v-bind="baseProps(singleSemantic)" @press="press(singleSemantic)" />
            <Ui5OverflowToolbarButton
              v-if="showShareMenu" :id="shareButtonId" icon="sap-icon://action" type="Transparent" :text="text('SEMANTIC_CONTROL_ACTION_SHARE')"
              :tooltip="text('SEMANTIC_CONTROL_ACTION_SHARE')" aria-has-popup="Menu" @press="shareOpen = !shareOpen"
            />
          </template>
          <template v-if="placement.navigation.length" #navigationActions>
            <template v-for="action in placement.navigation" :key="action.name">
              <Ui5OverflowToolbarButton v-bind="baseProps(action)" @press="press(action)" />
            </template>
          </template>
        </Ui5DynamicPageTitle>
      </template>
      <template v-if="hasHeader" #header>
        <Ui5DynamicPageHeader :pinnable="headerPinnable">
          <slot name="headerContent" />
        </Ui5DynamicPageHeader>
      </template>
      <slot />
      <template #footer>
        <Ui5OverflowToolbar :id="`${controlId}-pageFooter`">
          <template v-for="action in placement.footerLeft" :key="action.name">
            <Ui5Button v-bind="baseProps(action)" @press="press(action)" />
          </template>
          <Ui5ToolbarSpacer />
          <slot name="draftIndicator" />
          <template v-for="action in placement.footerRight.filter(a => a.config.kind !== 'custom')" :key="action.name">
            <Ui5Button v-bind="baseProps(action)" @press="press(action)" />
          </template>
          <slot name="footerCustomActions" />
        </Ui5OverflowToolbar>
      </template>
    </Ui5DynamicPage>
    <Ui5ActionSheet v-if="showShareMenu" v-model:open="shareOpen" :open-by="shareButtonId" placement="Bottom">
      <slot name="customShareActions" />
      <slot name="saveAsTileAction" />
      <template v-for="action in placement.shareMenu" :key="action.name">
        <Ui5Button :text="actionText(action)" :icon="action.settings.icon ?? action.config.icon" :enabled="action.settings.enabled !== false" @press="shareOpen = false; press(action)" />
      </template>
    </Ui5ActionSheet>
  </div>
</template>
