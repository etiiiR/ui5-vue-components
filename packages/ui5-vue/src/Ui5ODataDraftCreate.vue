<script setup lang="ts">
import type { ODataContext } from '@ui5-vue/odata/model'
import type { ODataV4Model } from '@ui5-vue/odata/v4'
import type { Ui5DraftCreateField, Ui5DraftCreateParameterSlotContext, Ui5DraftCreateSlotContext, Ui5ODataDraftCreateConfig } from './ui5ODataDraftCreate'
import { formatUi5Message } from '@ui5-vue/core/ui5Messages'
import { computed, shallowRef } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5DatePicker from './Ui5DatePicker.vue'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import { useUi5ODataDraftMessages } from './ui5ODataDraftMessages'
import Ui5Select from './Ui5Select.vue'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ model: ODataV4Model, config: Ui5ODataDraftCreateConfig, disabled?: boolean }>()
const emit = defineEmits<{ created: [context: ODataContext], error: [error: unknown] }>()
const slots = defineSlots<{
  default?: (scope: Ui5DraftCreateSlotContext) => unknown
  parameters?: (scope: Ui5DraftCreateParameterSlotContext) => unknown
}>()
const messages = useUi5ODataDraftMessages()
const open = shallowRef(false)
const busy = shallowRef(false)
const error = shallowRef('')
const plan = shallowRef<{ model: ODataV4Model, config: Ui5ODataDraftCreateConfig, action: boolean, fields: readonly Ui5DraftCreateField[] }>()
const values = shallowRef<Record<string, unknown>>({})
const fields = computed(() => plan.value?.fields ?? [])
const booleanOptions = computed(() => [{ key: '', text: messages.value.select }, { key: 'true', text: messages.value.yes }, { key: 'false', text: messages.value.no }])

function setValue(name: string, value: unknown) {
  values.value = { ...values.value, [name]: value }
}

function report(cause: unknown) {
  error.value = cause instanceof Error ? cause.message : String(cause)
  emit('error', cause)
}

async function create() {
  const current = plan.value
  if (!current)
    return
  const missing = current.fields.find(field => field.required && (values.value[field.name] == null || String(values.value[field.name]).trim() === ''))
  if (missing) {
    error.value = formatUi5Message(messages.value.enterField, missing.label ?? missing.name)
    return
  }
  const input = { ...values.value }
  for (const field of current.fields) {
    if (input[field.name] === '' || input[field.name] === undefined)
      delete input[field.name]
  }
  const { config, model, action } = current
  const context = action
    ? await model.createDraftWithNewAction(config.entitySet, input, { ...config.options, loadServiceDefaults: false })
    : await model.createDraft(config.entitySet, input, config.options)
  open.value = false
  plan.value = undefined
  emit('created', context)
}

async function start() {
  if (busy.value || open.value || props.disabled)
    return
  busy.value = true
  error.value = ''
  plan.value = undefined
  try {
    const { model, config } = props
    const action = config.mode !== 'post' && (config.mode === 'action' || !!(config.options?.newAction ?? (await model.getDraftActions(config.entitySet))?.newAction))
    const metadata = action && !config.options?.newAction ? await model.getDraftNewActionMetadata(config.entitySet) : undefined
    const defaults = action && !config.options?.newAction
      ? await model.getDraftNewActionParameterDefaults(config.entitySet, config.options, { ...config.values })
      : config.options?.defaultValues
    const inferred = metadata?.parameters.filter(parameter => !parameter.hidden && !parameter.collection).map(parameter => ({
      name: parameter.name,
      label: parameter.label,
      type: parameter.type,
      required: parameter.mandatory,
      maxLength: parameter.maxLength,
    }))
    plan.value = { model, config, action, fields: config.fields ?? inferred ?? [] }
    values.value = { ...defaults, ...config.values }
    if (fields.value.length || slots.parameters)
      open.value = true
    else
      await create()
  }
  catch (cause) {
    report(cause)
  }
  finally {
    busy.value = false
  }
}

async function submit() {
  if (busy.value || !open.value)
    return
  busy.value = true
  error.value = ''
  try {
    await create()
  }
  catch (cause) {
    report(cause)
  }
  finally {
    busy.value = false
  }
}

function setOpen(value: boolean) {
  if (!busy.value)
    open.value = value
}

defineExpose({ start, busy })
</script>

<template>
  <slot :start="start" :busy="busy" :disabled="!!disabled">
    <Ui5Button v-bind="$attrs" :text="config.text ?? messages.create" type="Emphasized" :enabled="!disabled && !busy" @press="start" />
  </slot>
  <Ui5Dialog
    v-if="open"
    :open="open"
    :busy="busy"
    :title="config.dialogTitle ?? messages.createDraft"
    content-width="25rem"
    @update:open="setOpen"
  >
    <form class="sapUiContentPadding" @submit.prevent="submit">
      <Ui5MessageStrip v-if="error" :text="error" type="Error" role="alert" show-icon />
      <slot name="parameters" :fields="fields" :values="values" :set-value="setValue" :submit="submit">
        <div v-for="field in fields" :key="field.name" class="sapUiSmallMarginBottom">
          <Ui5DatePicker
            v-if="field.type === 'Edm.Date'"
            :model-value="String(values[field.name] ?? '')"
            :aria-label="field.label ?? field.name"
            value-format="yyyy-MM-dd"
            width="100%"
            @update:model-value="setValue(field.name, $event)"
          />
          <Ui5Select
            v-else-if="field.type === 'Edm.Boolean'"
            :model-value="String(values[field.name] ?? '')"
            :items="booleanOptions"
            :aria-label="field.label ?? field.name"
            width="100%"
            @update:model-value="setValue(field.name, $event === '' ? undefined : $event === 'true')"
          />
          <Ui5Input
            v-else
            :value="String(values[field.name] ?? '')"
            :aria-label="field.label ?? field.name"
            :placeholder="field.label ?? field.name"
            :required="field.required"
            :max-length="field.maxLength"
            width="100%"
            value-live-update
            @update:value="setValue(field.name, $event)"
            @submit="submit"
          />
        </div>
      </slot>
    </form>
    <template #beginButton>
      <Ui5Button :text="messages.create" type="Emphasized" :enabled="!busy" @press="submit" />
    </template>
    <template #endButton>
      <Ui5Button :text="messages.cancel" type="Transparent" :enabled="!busy" @press="setOpen(false)" />
    </template>
  </Ui5Dialog>
</template>
