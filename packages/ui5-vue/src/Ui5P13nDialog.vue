<script setup lang="ts">
import type { Ui5P13nDialogOkResult, Ui5P13nPanel, Ui5P13nValidationExecutor } from './ui5P13n'
import { computed, ref, shallowRef, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { isUi5PhoneDevice } from './ui5Device'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5IconTabHeader from './Ui5IconTabHeader.vue'
import { Ui5P13nDialogModel } from './ui5P13n'
import { useUi5P13nMessages } from './ui5P13nMessages'

const props = defineProps<{
  id?: string
  title?: string
  panels: Ui5P13nPanel[]
  initialVisiblePanelType?: string | null
  showReset?: boolean
  showResetEnabled?: boolean
  validationExecutor?: Ui5P13nValidationExecutor | null
}>()
const emit = defineEmits<{
  ok: [event: { payload: Record<string, unknown> }]
  reset: [event: { payload: Record<string, unknown> }]
  cancel: []
}>()
const open = defineModel<boolean>('open', { default: false })
const id = useId()
const messages = useUi5P13nMessages()
const phone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const model = new Ui5P13nDialogModel({ panels: props.panels, initialVisiblePanelType: props.initialVisiblePanelType, validationExecutor: props.validationExecutor })
const active = ref<string>()
const busy = ref(false)
const validation = shallowRef<Ui5P13nDialogOkResult | null>(null)
let session = 0
const tabs = computed(() => props.panels.map(panel => ({ key: panel.type, text: panel.title ?? panel.type })))
const panelTitle = computed(() => props.panels.find(panel => panel.type === active.value)?.titleLarge)
const errors = computed(() => validation.value?.validationMessages.some(message => message.messageType === 'Error') ?? false)

watch(() => [props.panels, props.validationExecutor] as const, ([panels, validationExecutor]) => {
  model.options = { ...model.options, panels, validationExecutor }
  if (active.value && !panels.some(panel => panel.type === active.value))
    switchTo(model.determineInitialPanel())
})
watch(open, (shown) => {
  session++
  busy.value = false
  validation.value = null
  if (!shown)
    return
  model.options.initialVisiblePanelType = props.initialVisiblePanelType
  switchTo(phone && tabs.value.length > 1 && !props.initialVisiblePanelType ? undefined : model.determineInitialPanel())
}, { immediate: true })

function switchTo(type: string | undefined) {
  if (type === undefined || model.switchTo(type))
    active.value = type
}
function cancel() {
  emit('cancel')
  open.value = false
}
function finish(payload: Record<string, unknown>) {
  validation.value = null
  emit('ok', { payload })
}
async function submit() {
  if (busy.value)
    return
  const current = session
  busy.value = true
  try {
    const result = await model.ok()
    if (current !== session || !open.value)
      return
    if (result.accepted)
      finish(result.payload)
    else
      validation.value = result
  }
  catch (error: unknown) {
    if (current === session && open.value)
      validation.value = { accepted: false, failedPanelTypes: [], payload: {}, validationMessages: [{ messageType: 'Error', messageText: error instanceof Error ? error.message : String(error) }] }
  }
  finally {
    if (current === session)
      busy.value = false
  }
}
function ignoreValidation() {
  if (validation.value && !errors.value)
    finish(model.ignoreValidation(validation.value))
}
function fixValidation() {
  const result = validation.value
  validation.value = null
  const target = result?.failedPanelTypes[0] ?? result?.validationMessages.flatMap(message => message.panelTypes ?? [])[0]
  if (target)
    switchTo(target)
}
defineExpose({ getVisiblePanelType: () => active.value, setVisiblePanelType: switchTo, getPayload: () => model.getPayload() })
</script>

<template>
  <Ui5Dialog
    :id="props.id || `ui5-p13n-dialog-${id}`"
    class="ui5-vue-p13n-dialog"
    :open="open"
    :title="props.title || (phone ? panelTitle : undefined) || messages.settings"
    :stretch="phone"
    content-width="42rem"
    :busy="busy"
    @update:open="value => { if (!value) cancel() }"
  >
    <template v-if="!phone && tabs.length > 1" #subHeader>
      <Ui5IconTabHeader :items="tabs" :selected-key="active" @update:selected-key="switchTo" />
    </template>
    <nav v-if="phone && tabs.length > 1" :aria-label="messages.settings">
      <ul v-if="!active">
        <li v-for="tab in tabs" :key="tab.key">
          <Ui5Button :text="tab.text" type="Transparent" @press="switchTo(tab.key)" />
        </li>
      </ul>
      <Ui5Button v-else icon="sap-icon://nav-back" :tooltip="messages.settings" type="Transparent" @press="switchTo(undefined)" />
    </nav>
    <section v-for="panel in panels" v-show="active === panel.type" :key="panel.type" :aria-label="panel.title || panel.type">
      <slot :name="panel.type" :panel="panel" />
    </section>
    <template #buttons>
      <Ui5Button v-if="showReset" :text="messages.reset" :enabled="showResetEnabled && !busy" @press="emit('reset', { payload: model.reset() })" />
      <Ui5Button :text="messages.ok" type="Emphasized" :enabled="!busy" @press="submit" />
      <Ui5Button :text="messages.cancel" @press="cancel" />
    </template>
  </Ui5Dialog>
  <Ui5Dialog
    v-if="validation"
    :open="true"
    :title="errors ? 'Error' : 'Warning'"
    @update:open="value => { if (!value) fixValidation() }"
  >
    <ul>
      <li v-for="(message, index) in validation.validationMessages" :key="index">
        {{ message.messageText }}
      </li>
      <li v-if="validation.failedPanelTypes.length && !validation.validationMessages.length">
        Check the entries in {{ validation.failedPanelTypes.join(', ') }}.
      </li>
    </ul>
    <template #buttons>
      <Ui5Button :text="errors ? messages.ok : 'Fix'" type="Emphasized" @press="fixValidation" />
      <Ui5Button v-if="!errors" text="Ignore" @press="ignoreValidation" />
    </template>
  </Ui5Dialog>
</template>

<style>
.sapMDialog.ui5-vue-p13n-dialog > .sapMDialogHeader > .sapMDialogSubHeader {
  height: auto;
}
</style>
