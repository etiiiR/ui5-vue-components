<script setup lang="ts">
import type { Ui5DatePickerLiveChangeEvent, Ui5DatePickerPublicApi } from './ui5DatePicker'
import type { Ui5DateTimePickerProps, Ui5DateTimePickerPublicApi } from './ui5DateTimePicker'
import { computed, shallowRef, watch } from 'vue'
import Ui5DatePicker from './Ui5DatePicker.vue'
import { ui5DateTimePickerMetadata } from './ui5DateTimePickerMetadata'

const props = withDefaults(defineProps<Ui5DateTimePickerProps>(), {
  blocked: false,
  busy: false,
  showValueStateMessage: true,
  enabled: true,
  editable: true,
  required: false,
  showFooter: false,
  showCurrentDateButton: false,
  hideInput: false,
  visible: true,
  minutesStep: 1,
  secondsStep: 1,
  showCurrentTimeButton: false,
  showTimezone: undefined,
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:dateValue': [value: Date | null]
  'update:minutesStep': [value: number]
  'update:secondsStep': [value: number]
  'update:showCurrentTimeButton': [value: boolean]
  'update:showTimezone': [value: boolean | null]
  'update:timezone': [value: string | null]
  'input': [value: string, event: Event]
  'liveChange': [event: Ui5DatePickerLiveChangeEvent]
  'change': [value: string, valid: boolean, event?: Event]
  'open': []
  'close': []
}>()

const picker = shallowRef<Ui5DatePickerPublicApi>()
const minutesStep = shallowRef(Math.max(1, props.minutesStep))
const secondsStep = shallowRef(Math.max(1, props.secondsStep))
const showCurrentTimeButton = shallowRef(props.showCurrentTimeButton)
const showTimezone = shallowRef<boolean | null | undefined>(props.showTimezone)
const timezone = shallowRef<string | null | undefined>(props.timezone)

watch(() => props.minutesStep, value => minutesStep.value = Math.max(1, value ?? 1))
watch(() => props.secondsStep, value => secondsStep.value = Math.max(1, value ?? 1))
watch(() => props.showCurrentTimeButton, value => showCurrentTimeButton.value = value ?? false)
watch(() => props.showTimezone, value => showTimezone.value = value)
watch(() => props.timezone, value => timezone.value = value)

const dateTimeOptions = computed(() => ({
  minutesStep: minutesStep.value,
  secondsStep: secondsStep.value,
  showCurrentTimeButton: showCurrentTimeButton.value,
  showTimezone: showTimezone.value,
  timezone: timezone.value || undefined,
}))
let exposedApi: Ui5DateTimePickerPublicApi
const pickerProps = computed(() => {
  const {
    minutesStep: _minutesStep,
    secondsStep: _secondsStep,
    showCurrentTimeButton: _showCurrentTimeButton,
    showTimezone: _showTimezone,
    timezone: _timezone,
    ...datePickerProps
  } = props
  return {
    ...datePickerProps,
    displayFormat: props.displayFormat || 'medium',
    visible: props.visible ?? true,
    _dateTimePicker: dateTimeOptions.value,
  }
})

function currentApi() {
  return picker.value as unknown as (Ui5DatePickerPublicApi & Record<PropertyKey, unknown>) | undefined
}

function forwardInput(value: string, event: Event) {
  emit('input', value, event)
}

function forwardChange(value: string, valid: boolean, event?: Event) {
  emit('change', value, valid, event)
}

function setPositiveStep(value: number, name: 'minutesStep' | 'secondsStep', target: typeof minutesStep) {
  if (!Number.isInteger(value))
    throw new TypeError(`DateTimePicker ${name} must be an integer`)
  const normalizedValue = Math.max(1, value)
  target.value = normalizedValue
  if (name === 'minutesStep')
    emit('update:minutesStep', normalizedValue)
  else
    emit('update:secondsStep', normalizedValue)
  return exposedApi
}

const api = new Proxy({
  getMetadata: () => ui5DateTimePickerMetadata,
  getInterface: () => exposedApi,
  isA: (name: string | string[]) => (Array.isArray(name) ? name : [name]).some(type => ui5DateTimePickerMetadata.isA(type)),
  getIconSrc: () => 'sap-icon://date-time',
  getLocaleId: () => props.locale || (typeof navigator === 'undefined' ? 'en-US' : navigator.language),
  getMinutesStep: () => minutesStep.value,
  setMinutesStep: (value: number) => setPositiveStep(value, 'minutesStep', minutesStep),
  getSecondsStep: () => secondsStep.value,
  setSecondsStep: (value: number) => setPositiveStep(value, 'secondsStep', secondsStep),
  getShowCurrentTimeButton: () => showCurrentTimeButton.value,
  setShowCurrentTimeButton: (value: boolean) => {
    if (typeof value !== 'boolean')
      throw new TypeError('DateTimePicker showCurrentTimeButton must be a boolean')
    showCurrentTimeButton.value = value
    emit('update:showCurrentTimeButton', value)
    return exposedApi
  },
  getShowTimezone: () => showTimezone.value,
  setShowTimezone: (value: boolean | null) => {
    if (value !== null && typeof value !== 'boolean')
      throw new TypeError('DateTimePicker showTimezone must be a boolean or null')
    if (value === showTimezone.value)
      return exposedApi
    showTimezone.value = value
    emit('update:showTimezone', value)
    return exposedApi
  },
  getTimezone: () => timezone.value,
  setTimezone: (value: string | null) => {
    if (value !== null && typeof value !== 'string')
      throw new TypeError('DateTimePicker timezone must be a string or null')
    if (value === timezone.value)
      return exposedApi
    timezone.value = value
    emit('update:timezone', value)
    return exposedApi
  },
  getShowFooter: () => false,
  setShowFooter: (value: boolean) => {
    if (typeof value !== 'boolean')
      throw new TypeError('DateTimePicker showFooter must be a boolean')
    return exposedApi
  },
}, {
  get(target, key, receiver) {
    if (Reflect.has(target, key))
      return Reflect.get(target, key, receiver)
    const control = currentApi()
    const member = control?.[key]
    if (typeof member !== 'function')
      return member
    return (...args: unknown[]) => {
      const result = member.apply(control, args)
      return result === control ? exposedApi : result
    }
  },
  has(target, key) {
    return Reflect.has(target, key) || Boolean(currentApi() && key in currentApi()!)
  },
  ownKeys(target) {
    return [...new Set([...Reflect.ownKeys(target), ...Reflect.ownKeys(currentApi() ?? {})])]
  },
  getOwnPropertyDescriptor(target, key) {
    return Reflect.getOwnPropertyDescriptor(target, key) ?? (key in (currentApi() ?? {}) ? { configurable: true, enumerable: true } : undefined)
  },
})
exposedApi = Object.assign(Object.create(api), {
  getMetadata: () => ui5DateTimePickerMetadata,
  getInterface: () => exposedApi,
  isA: (name: string | string[]) => (Array.isArray(name) ? name : [name]).some(type => ui5DateTimePickerMetadata.isA(type)),
}) as Ui5DateTimePickerPublicApi

defineExpose(exposedApi)
</script>

<template>
  <Ui5DatePicker
    ref="picker"
    v-bind="pickerProps"
    @update:model-value="emit('update:modelValue', $event)"
    @update:date-value="emit('update:dateValue', $event)"
    @input="forwardInput"
    @live-change="emit('liveChange', $event)"
    @change="forwardChange"
    @open="emit('open')"
    @close="emit('close')"
  />
</template>
