<script setup lang="ts">
import type { Ui5ButtonType } from './ui5Button'
import type { Ui5SemanticPageProps, Ui5SemanticPlacedAction, Ui5SemanticPressEvent } from './ui5SemanticPage'
import { computed, reactive, ref, useId, useSlots, watch } from 'vue'
import Ui5ActionSheet from './Ui5ActionSheet.vue'
import Ui5Button from './Ui5Button.vue'
import { getUi5MessagePageMessage } from './ui5MessagePageMessages'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5OverflowToolbarButton from './Ui5OverflowToolbarButton.vue'
import Ui5OverflowToolbarToggleButton from './Ui5OverflowToolbarToggleButton.vue'
import Ui5Page from './Ui5Page.vue'
import Ui5Select from './Ui5Select.vue'
import { ui5SemanticMultiSelectState, ui5SemanticPageTitleKey, ui5SemanticPlacement, ui5SemanticShareMenuConfig } from './ui5SemanticPage'
import Ui5ToggleButton from './Ui5ToggleButton.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

/**
 * sap.m.semantic.SemanticPage and its subclasses (SAPUI5 1.153): a Page whose semantic actions (main, edit, save, delete,
 * positive, negative, cancel, forward, add, favorite, flag, sort, filter, group, share actions, messages indicator ...) are
 * placed in the header, the footer toolbar and the share menu by SemanticConfiguration. The page class (Master, Detail,
 * Fullscreen, ShareMenu) decides which actions are accepted; pageKind is set by the wrapper components.
 */
const props = withDefaults(defineProps<Ui5SemanticPageProps>(), {
  id: undefined,
  title: null,
  titleLevel: 'Auto',
  showNavButton: false,
  showSubHeader: true,
  enableScrolling: true,
  showFooter: true,
  floatingFooter: false,
  semanticRuleSet: 'Classic',
  backgroundDesign: 'Standard',
  actions: () => ({}),
  pageKind: 'Page',
})
const emit = defineEmits<{ navButtonPress: [], press: [event: Ui5SemanticPressEvent], select: [event: Ui5SemanticPressEvent] }>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-semantic-page-${generatedId}`)
const text = (key: Parameters<typeof getUi5MessagePageMessage>[0], args: readonly (string | number)[] = []) => getUi5MessagePageMessage(key, args)

const placement = computed(() => ui5SemanticPlacement(props.pageKind, props.actions))
const shareConfig = computed(() => ui5SemanticShareMenuConfig(props.semanticRuleSet))

// SemanticToggleButton keeps its own pressed state.
const pressed = reactive<Record<string, boolean>>({})
watch(() => props.actions, (actions) => {
  for (const [name, settings] of Object.entries(actions))
    pressed[name] = !!settings?.pressed
}, { immediate: true, deep: true })

function isVisible(action: Ui5SemanticPlacedAction) {
  if (action.name === 'messagesIndicator')
    return (action.settings.count ?? 0) > 0
  return action.settings.visible !== false
}
function press(action: Ui5SemanticPlacedAction, event?: { pressed?: boolean }) {
  if (action.settings.enabled === false)
    return
  if (action.config.kind === 'toggle') {
    pressed[action.name] = event?.pressed ?? !pressed[action.name]
    emit('press', { action: action.name, pressed: pressed[action.name] })
    return
  }
  emit('press', { action: action.name })
}
function actionText(action: Ui5SemanticPlacedAction) {
  if (action.name === 'messagesIndicator')
    return String(action.settings.count ?? 0)
  return action.settings.text ?? (action.config.textKey ? text(action.config.textKey) : '')
}
function actionIcon(action: Ui5SemanticPlacedAction) {
  if (action.name === 'multiSelectAction')
    return ui5SemanticMultiSelectState(!!pressed[action.name]).icon
  return action.settings.icon ?? action.config.icon
}
function actionTooltip(action: Ui5SemanticPlacedAction) {
  if (action.settings.tooltip)
    return action.settings.tooltip
  if (action.name === 'multiSelectAction')
    return text(ui5SemanticMultiSelectState(!!pressed[action.name]).tooltipKey)
  if (action.name === 'messagesIndicator')
    return text('SEMANTIC_CONTROL_MESSAGES_INDICATOR', [action.settings.count ?? 0])
  return undefined
}

/** Props of the controls of one semantic action (the template renders them as direct children of the bar / toolbar). */
function baseProps(action: Ui5SemanticPlacedAction) {
  return {
    id: `${controlId.value}-${action.name}`,
    text: actionText(action),
    icon: actionIcon(action),
    enabled: action.settings.enabled !== false,
    // OverflowToolbarButton shows its text as tooltip; the toggle variant keeps the icon's own tooltip (as in SAPUI5).
    tooltip: actionTooltip(action) ?? (action.config.iconOnly && action.config.kind === 'button' ? actionText(action) : undefined),
  }
}
function buttonProps(action: Ui5SemanticPlacedAction) {
  return { ...baseProps(action), type: (action.config.buttonType ?? 'Default') as Ui5ButtonType }
}
function toggleProps(action: Ui5SemanticPlacedAction) {
  return { ...baseProps(action), pressed: !!pressed[action.name] }
}
function selectProps(action: Ui5SemanticPlacedAction) {
  const select = action.settings.select!
  return {
    id: `${controlId.value}-${action.name}`,
    type: 'IconOnly' as const,
    icon: actionIcon(action),
    autoAdjustWidth: true,
    enabled: action.settings.enabled !== false,
    tooltip: action.settings.tooltip ?? (action.config.textKey ? text(action.config.textKey) : undefined),
    items: select.items,
    modelValue: select.selectedKey,
  }
}
function onToggle(action: Ui5SemanticPlacedAction, event: { pressed?: boolean, parameters?: { pressed?: boolean } }) {
  press(action, { pressed: event.parameters?.pressed ?? event.pressed })
}
function onSelect(action: Ui5SemanticPlacedAction, key: string) {
  emit('select', { action: action.name, key })
}
const visible = (list: Ui5SemanticPlacedAction[]) => list.filter(isVisible)
const headerActions = computed(() => visible(placement.value.headerRight))
const footerLeftActions = computed(() => visible(placement.value.footerLeft))
const textOnlyActions = computed(() => visible(placement.value.footerRightTextOnly))
const iconOnlyActions = computed(() => visible(placement.value.footerRightIconOnly))

// The share menu: custom content and the semantic share actions in an ActionSheet behind a "Share" button.
const shareOpen = ref(false)
const shareButtonId = computed(() => `${controlId.value}-shareButton`)
const shareActions = computed(() => placement.value.shareMenu.filter(isVisible))
const hasShareMenu = computed(() => shareActions.value.length > 0 || !!slots.customShareMenuContent || !!slots.saveAsTileAction)
const shareOnTop = computed(() => shareConfig.value.baseButtonPlacement === 'Top')

const hasHeaderContent = computed(() => !!slots.customHeaderContent || !!slots.pagingAction || headerActions.value.length > 0 || (hasShareMenu.value && shareOnTop.value))
const showHeader = computed(() => !!props.title || props.showNavButton || hasHeaderContent.value)
const pageLabelKey = computed(() => ui5SemanticPageTitleKey(props.pageKind))
const landmarkInfo = computed(() => pageLabelKey.value ? { rootLabel: text(pageLabelKey.value) } : null)

defineExpose({ getId: () => controlId.value })
</script>

<template>
  <div :id="controlId" class="sapMSemanticPage">
    <Ui5Page
      :id="`${controlId}-page`" :title="title" :title-level="titleLevel" :show-nav-button="showNavButton" :show-header="showHeader" :show-sub-header="showSubHeader"
      :enable-scrolling="enableScrolling" :show-footer="showFooter" :floating-footer="floatingFooter" :background-design="backgroundDesign" :landmark-info="landmarkInfo"
      @nav-button-press="emit('navButtonPress')"
    >
      <template v-if="hasHeaderContent" #headerContent>
        <slot name="customHeaderContent" />
        <slot name="pagingAction" />
        <template v-for="action in headerActions" :key="action.name">
          <Ui5Select v-if="action.settings.select" v-bind="selectProps(action)" @update:model-value="onSelect(action, $event)" />
          <Ui5OverflowToolbarToggleButton v-else-if="action.config.kind === 'toggle' && action.config.iconOnly" v-bind="toggleProps(action)" @press="onToggle(action, $event)" />
          <Ui5ToggleButton v-else-if="action.config.kind === 'toggle'" v-bind="toggleProps(action)" @press="onToggle(action, $event)" />
          <Ui5OverflowToolbarButton v-else-if="action.config.iconOnly" v-bind="buttonProps(action)" @press="press(action)" />
          <Ui5Button v-else v-bind="buttonProps(action)" @press="press(action)" />
        </template>
        <Ui5OverflowToolbarButton v-if="hasShareMenu && shareOnTop" :id="shareButtonId" icon="sap-icon://action" :text="text('SEMANTIC_CONTROL_ACTION_SHARE')" :tooltip="text('SEMANTIC_CONTROL_ACTION_SHARE')" aria-has-popup="Menu" @press="shareOpen = !shareOpen" />
      </template>
      <template v-if="slots.subHeader" #subHeader>
        <slot name="subHeader" />
      </template>
      <slot />
      <template #footer>
        <Ui5OverflowToolbar :id="`${controlId}-footer`">
          <template v-for="action in footerLeftActions" :key="action.name">
            <Ui5Select v-if="action.settings.select" v-bind="selectProps(action)" @update:model-value="onSelect(action, $event)" />
            <Ui5OverflowToolbarToggleButton v-else-if="action.config.kind === 'toggle' && action.config.iconOnly" v-bind="toggleProps(action)" @press="onToggle(action, $event)" />
            <Ui5ToggleButton v-else-if="action.config.kind === 'toggle'" v-bind="toggleProps(action)" @press="onToggle(action, $event)" />
            <Ui5OverflowToolbarButton v-else-if="action.config.iconOnly" v-bind="buttonProps(action)" @press="press(action)" />
            <Ui5Button v-else v-bind="buttonProps(action)" @press="press(action)" />
          </template>
          <slot name="draftIndicator" />
          <Ui5ToolbarSpacer />
          <template v-for="action in textOnlyActions" :key="action.name">
            <Ui5Select v-if="action.settings.select" v-bind="selectProps(action)" @update:model-value="onSelect(action, $event)" />
            <Ui5OverflowToolbarToggleButton v-else-if="action.config.kind === 'toggle' && action.config.iconOnly" v-bind="toggleProps(action)" @press="onToggle(action, $event)" />
            <Ui5ToggleButton v-else-if="action.config.kind === 'toggle'" v-bind="toggleProps(action)" @press="onToggle(action, $event)" />
            <Ui5OverflowToolbarButton v-else-if="action.config.iconOnly" v-bind="buttonProps(action)" @press="press(action)" />
            <Ui5Button v-else v-bind="buttonProps(action)" @press="press(action)" />
          </template>
          <slot name="customFooterContent" />
          <template v-for="action in iconOnlyActions" :key="action.name">
            <Ui5Select v-if="action.settings.select" v-bind="selectProps(action)" @update:model-value="onSelect(action, $event)" />
            <Ui5OverflowToolbarToggleButton v-else-if="action.config.kind === 'toggle' && action.config.iconOnly" v-bind="toggleProps(action)" @press="onToggle(action, $event)" />
            <Ui5ToggleButton v-else-if="action.config.kind === 'toggle'" v-bind="toggleProps(action)" @press="onToggle(action, $event)" />
            <Ui5OverflowToolbarButton v-else-if="action.config.iconOnly" v-bind="buttonProps(action)" @press="press(action)" />
            <Ui5Button v-else v-bind="buttonProps(action)" @press="press(action)" />
          </template>
          <Ui5OverflowToolbarButton v-if="hasShareMenu && !shareOnTop" :id="shareButtonId" icon="sap-icon://action" :text="text('SEMANTIC_CONTROL_ACTION_SHARE')" :tooltip="text('SEMANTIC_CONTROL_ACTION_SHARE')" aria-has-popup="Menu" @press="shareOpen = !shareOpen" />
        </Ui5OverflowToolbar>
      </template>
    </Ui5Page>
    <Ui5ActionSheet v-if="hasShareMenu" v-model:open="shareOpen" :open-by="shareButtonId" :placement="shareConfig.actionSheetPlacement === 'Top' ? 'Top' : 'Bottom'">
      <slot name="customShareMenuContent" />
      <slot name="saveAsTileAction" />
      <template v-for="action in shareActions" :key="action.name">
        <Ui5Button
          :text="actionText(action)" :icon="actionIcon(action)" :enabled="action.settings.enabled !== false"
          @press="shareOpen = false; press(action)"
        />
      </template>
    </Ui5ActionSheet>
  </div>
</template>
