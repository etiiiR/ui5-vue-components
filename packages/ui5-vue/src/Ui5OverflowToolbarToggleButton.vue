<script setup lang="ts">
import type { Ui5OverflowToolbarToggleButtonPressEvent, Ui5OverflowToolbarToggleButtonProps, Ui5OverflowToolbarToggleButtonPublicApi } from './ui5OverflowToolbarToggleButton'
import type { Ui5ToggleButtonProps } from './ui5ToggleButton'
import { computed, ref, useAttrs, useId, watch } from 'vue'
import { ui5OverflowToolbarToggleButtonMetadata } from './ui5OverflowToolbarToggleButtonMetadata'
import Ui5ToggleButton from './Ui5ToggleButton.vue'
import { ui5ToggleButtonMetadata } from './ui5ToggleButtonMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5OverflowToolbarToggleButtonProps>(), {
  text: '',
  pressed: false,
  enabled: true,
  visible: true,
  iconFirst: true,
  iconDensityAware: true,
  type: 'Default',
  inOverflow: false,
})
const emit = defineEmits<{
  'press': [event: Ui5OverflowToolbarToggleButtonPressEvent]
  'update:pressed': [value: boolean]
}>()
const attrs = useAttrs()
const generatedId = useId()
const button = ref<InstanceType<typeof Ui5ToggleButton> | null>(null)
const text = ref(props.text)
const controlId = computed(() => props.id || `ui5-overflow-toggle-button-${generatedId}`)
watch(() => props.text, value => text.value = value)

const buttonProps = computed(() => {
  const { inOverflow: _inOverflow, text: _text, ...rest } = props
  return {
    ...rest,
    ...attrs,
    id: controlId.value,
    text: props.inOverflow ? text.value : '',
    class: ['sapMOverflowToolbarToggleButton', attrs.class],
  }
})

let publicApi!: Ui5OverflowToolbarToggleButtonPublicApi
function getButtonApi() {
  const toggleInstance = button.value as unknown as { $?: { refs?: Record<string, Record<PropertyKey, unknown>> } } | null
  return toggleInstance?.$?.refs?.button ?? button.value as unknown as Record<PropertyKey, unknown> | null
}

function setText(value: string) {
  text.value = value
  return publicApi
}
function getProperty(name: keyof Ui5ToggleButtonProps) {
  return name === 'text' ? text.value : button.value?.getProperty(name as never)
}
function setProperty(name: keyof Ui5ToggleButtonProps, value: never) {
  if (name === 'text')
    return setText(value as string)
  button.value?.setProperty(name as never, value)
  return publicApi
}
function onPress(event: { parameters: Readonly<{ pressed: boolean }> }) {
  const parameters = event.parameters
  const wrappedEvent: Ui5OverflowToolbarToggleButtonPressEvent = {
    type: 'press',
    target: publicApi,
    parameters,
    getId: () => 'press',
    getSource: () => publicApi,
    getParameter: name => name === 'pressed' ? parameters.pressed : undefined as never,
    getParameters: () => parameters,
  }
  emit('press', wrappedEvent)
}

const delegatedMethods = Object.fromEntries(ui5ToggleButtonMetadata.getAllPublicMethods().map((methodName) => {
  return [methodName, (...args: unknown[]) => {
    const toggleApi = button.value as unknown as Record<PropertyKey, unknown> | null
    const buttonApi = getButtonApi()
    const inheritedApi = typeof toggleApi?.[methodName] === 'function' ? toggleApi : buttonApi
    const method = inheritedApi?.[methodName]
    if (typeof method !== 'function')
      return publicApi
    const result = method.apply(inheritedApi, args)
    return result === inheritedApi ? publicApi : result
  }]
}))
const ownApi = {
  ...delegatedMethods,
  getId: () => controlId.value,
  getDomRef: () => button.value?.getDomRef() ?? null,
  getFocusDomRef: () => button.value?.getFocusDomRef() ?? null,
  getMetadata: () => ui5OverflowToolbarToggleButtonMetadata,
  isA: (name: string | string[]) => ui5OverflowToolbarToggleButtonMetadata.isA(name),
  toString: () => `Element sap.m.OverflowToolbarToggleButton#${controlId.value}`,
  getProperty,
  setProperty,
  getText: () => text.value,
  setText,
  getPressed: () => button.value?.getPressed() ?? props.pressed,
  setPressed: (value: boolean) => {
    button.value?.setPressed(value)
    return publicApi
  },
} as unknown as Ui5OverflowToolbarToggleButtonPublicApi
publicApi = new Proxy(ownApi, {
  get(target, property, receiver) {
    if (Reflect.has(target, property))
      return Reflect.get(target, property, receiver)
    const inheritedApi = getButtonApi()
    const value = inheritedApi?.[property]
    if (typeof value !== 'function')
      return value
    return (...args: unknown[]) => {
      const result = value.apply(inheritedApi, args)
      return result === inheritedApi ? publicApi : result
    }
  },
  ownKeys: target => [...new Set([...Reflect.ownKeys(target), ...Reflect.ownKeys(getButtonApi() ?? {})])],
  getOwnPropertyDescriptor(target, property) {
    const ownDescriptor = Reflect.getOwnPropertyDescriptor(target, property)
    if (ownDescriptor)
      return ownDescriptor
    const inheritedApi = getButtonApi()
    if (inheritedApi && property in inheritedApi) {
      return { configurable: true, enumerable: true, writable: false, value: (publicApi as unknown as Record<PropertyKey, unknown>)[property] }
    }
  },
})

defineExpose(publicApi)

// Keep the child control's v-model and the wrapper's emitted state in sync.
function onPressedUpdate(value: boolean) {
  emit('update:pressed', value)
}
</script>

<template>
  <Ui5ToggleButton
    v-bind="buttonProps"
    ref="button"
    :pressed="props.pressed"
    @update:pressed="onPressedUpdate"
    @press="onPress"
  />
</template>
