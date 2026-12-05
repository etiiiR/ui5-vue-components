<script setup lang="ts">
import type { Ui5P13nCloseReason, Ui5P13nPopupMode } from './ui5P13nPanels'
import { computed, provide, reactive, ref, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5IconTabHeader from './Ui5IconTabHeader.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import { useUi5P13nMessages } from './ui5P13nMessages'
import { ui5P13nPopupContextKey, Ui5P13nPopupModel } from './ui5P13nPanels'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'

/**
 * sap.m.p13n.Popup (SAPUI5 1.153): a Dialog (`sapMP13nPopup`, resizable and draggable) with the title, the optional warning
 * strip, an inline icon tab header when several `panels` are given (the slot `panel-<key>` holds each panel) and the OK /
 * Cancel footer with an optional Reset. `close` fires with the reason (Ok, Cancel, Escape); `validateBeforeClose` may veto Ok.
 * `mode="Popover"` shows the same content in a ResponsivePopover opened by `source` (a Popover without a source warns).
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  open?: boolean
  title?: string
  mode?: Ui5P13nPopupMode
  warningText?: string
  panels?: Array<{ key: string, title: string }>
  enableReset?: boolean
  /** The enabled state of the Reset button (sap.m.p13n.Popup#open settings.enableReset): disabled while nothing differs from the default. */
  resetEnabled?: boolean
  validateBeforeClose?: () => boolean | void | Promise<boolean | void>
  /** The element a Popover mode popup opens at (required for mode Popover). */
  source?: HTMLElement | null
}>(), { id: undefined, open: false, title: '', mode: 'Dialog', warningText: '', panels: () => [], enableReset: false, resetEnabled: true, validateBeforeClose: undefined, source: null })
const emit = defineEmits<{
  'update:open': [value: boolean]
  'close': [event: { reason: Ui5P13nCloseReason }]
  'reset': []
}>()
const messages = useUi5P13nMessages()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-p13n-popup-${generatedId}`)
if (props.mode === 'Popover' && !props.source)
  console.warn('Ui5P13nPopup: please provide a source element for the Popover mode.')
const model = reactive(new Ui5P13nPopupModel())
const active = ref(props.panels[0]?.key ?? '')
const shown = ref(props.open)
watch(() => props.open, (value) => {
  shown.value = value
  model.isOpen = value
})
watch(() => props.panels, (panels) => {
  if (!panels.some(panel => panel.key === active.value))
    active.value = panels[0]?.key ?? ''
})
model.isOpen = props.open
const tabItems = computed(() => props.panels.map(panel => ({ key: panel.key, text: panel.title })))
async function close(reason: Ui5P13nCloseReason) {
  model.validateBeforeClose = props.validateBeforeClose ?? null
  model.isOpen = true
  if (!(await model.close(reason)))
    return
  shown.value = false
  emit('update:open', false)
  emit('close', { reason })
}
function onDialogOpen(value: boolean) {
  if (!value && shown.value)
    void close('Escape')
}
provide(ui5P13nPopupContextKey, {
  registerPanel: (panel) => {
    model.panels.push(panel)
    return () => {
      model.panels = model.panels.filter(entry => entry !== panel)
    }
  },
})
function onReset() {
  model.reset = () => emit('reset')
  model.resetPanels()
}
defineExpose({ close, getActivePanel: () => active.value })
</script>

<template>
  <Ui5ResponsivePopover
    v-if="mode === 'Popover'"
    :id="controlId"
    v-bind="$attrs"
    :open="shown"
    :open-by="source"
    :title="title"
    class="sapMP13nPopup sapMP13nPopupPopover"
    placement="VerticalPreferredBottom"
    @update:open="onDialogOpen"
  >
    <Ui5MessageStrip v-if="warningText" :id="`${controlId}-warning`" type="Warning" :text="warningText" show-icon />
    <Ui5IconTabHeader v-if="panels.length > 1" :id="`${controlId}-tabs`" mode="Inline" :items="tabItems" :selected-key="active" @update:selected-key="active = $event" />
    <template v-for="panel in panels" :key="panel.key">
      <div v-show="active === panel.key" :id="`${controlId}-panel-${panel.key}`" class="sapMP13nPopupPanel">
        <slot :name="`panel-${panel.key}`" />
      </div>
    </template>
    <template #footer>
      <Ui5Toolbar :id="`${controlId}-footer`" class="sapMTBNoBorders sapContrast sapContrastPlus">
        <span class="sapMTBSpacer sapMTBSpacerFlex sapMBarChild" />
        <Ui5Button :id="`${controlId}-ok`" type="Emphasized" :text="messages.ok" @press="close('Ok')" />
        <Ui5Button :id="`${controlId}-cancel`" :text="messages.cancel" @press="close('Cancel')" />
        <Ui5Button v-if="enableReset" :id="`${controlId}-reset`" :text="messages.reset" @press="onReset" />
      </Ui5Toolbar>
    </template>
  </Ui5ResponsivePopover>
  <Ui5Dialog
    v-else
    :id="controlId"
    v-bind="$attrs"
    :open="shown"
    :title="title"
    class="sapMP13nPopup"
    resizable
    draggable
    :vertical-scrolling="false"
    :horizontal-scrolling="false"
    content-width="40rem"
    content-height="43rem"
    @update:open="onDialogOpen"
  >
    <template v-if="enableReset" #customHeader>
      <Ui5Toolbar :id="`${controlId}-header`" class="sapMTBHeader-CTX">
        <Ui5Title :id="`${controlId}-title`" :text="title" level="H1" />
        <span class="sapMTBSpacer sapMTBSpacerFlex sapMBarChild" />
        <Ui5Button :id="`${controlId}-resetBtn`" :text="messages.reset" :enabled="resetEnabled" @press="onReset" />
      </Ui5Toolbar>
    </template>
    <Ui5MessageStrip v-if="warningText" :id="`${controlId}-warning`" type="Warning" :text="warningText" show-icon />
    <Ui5IconTabHeader v-if="panels.length > 1" :id="`${controlId}-tabs`" mode="Inline" :items="tabItems" :selected-key="active" @update:selected-key="active = $event" />
    <template v-for="panel in panels" :key="panel.key">
      <div v-show="active === panel.key" :id="`${controlId}-panel-${panel.key}`" class="sapMP13nPopupPanel">
        <slot :name="`panel-${panel.key}`" />
      </div>
    </template>
    <template #footer>
      <Ui5Toolbar :id="`${controlId}-footer`" height="100%" class="sapMOTB sapMIBar sapMIBar-CTX sapMFooter-CTX sapMTBNoBorders sapContrast sapContrastPlus">
        <span class="sapMTBSpacer sapMTBSpacerFlex sapMBarChild" />
        <Ui5Button :id="`${controlId}-ok`" type="Emphasized" :text="messages.ok" @press="close('Ok')" />
        <Ui5Button :id="`${controlId}-cancel`" :text="messages.cancel" @press="close('Cancel')" />
      </Ui5Toolbar>
    </template>
  </Ui5Dialog>
</template>

<style scoped>
/* The title bar is a white rectangle in the title group; the dialog is rounded, so its square corners would poke out of
   the border. (Global selector: the dialog is teleported and its root has no scope attribute.) */
:global(.sapMP13nPopup .sapMDialogTitleGroup > .sapMIBar) {
  border-radius: var(--sapElement_BorderCornerRadius) var(--sapElement_BorderCornerRadius) 0 0;
}
/* The dialog content has a fixed height and does not scroll itself: the tabs stay put and the active panel scrolls. */
:global(.sapMP13nPopup .sapMDialogScrollCont) {
  display: flex;
  flex-direction: column;
}
:global(.sapMP13nPopup .sapMP13nPopupPanel) {
  flex: 1 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
}
</style>
