<script setup lang="ts">
import type { Ui5ButtonEvent } from './ui5Button'
import type { Ui5ToggleButtonPressEvent, Ui5ToggleButtonPressEventHandler, Ui5ToggleButtonProps, Ui5ToggleButtonPublicApi } from './ui5ToggleButton'
import { getUi5PressedStateText, useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, nextTick, onMounted, onUpdated, ref, useAttrs, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5ToggleButtonMetadata } from './ui5ToggleButtonMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ToggleButtonProps>(), {
  pressed: false,
  enabled: true,
  visible: true,
  // Inherited sap.m.Button booleans default to true; without explicit defaults Vue casts them to false.
  iconFirst: true,
  iconDensityAware: true,
  type: 'Default',
})
const emit = defineEmits<{
  'press': [event: Ui5ToggleButtonPressEvent]
  'update:pressed': [value: boolean]
}>()

const generatedId = useId()
const attrs = useAttrs()
const localeLanguage = useUi5LocaleLanguage()
const button = ref<InstanceType<typeof Ui5Button> | null>(null)
const pressed = ref(props.pressed)
let pressedSpace = false
let pressedShift = false
const pressEventListeners: Array<{ handler: Ui5ToggleButtonPressEventHandler, listener?: unknown, data?: unknown }> = []
const controlId = computed(() => props.id || `ui5-toggle-button-${generatedId}`)
const buttonProps = computed(() => {
  const { pressed: _pressed, ...rest } = props
  return { ...rest, ...attrs, id: controlId.value, class: attrs.class }
})
watch(() => props.pressed, value => pressed.value = value)
watch(pressed, syncPressedClass, { flush: 'post' })
onMounted(syncPressedClass)
onUpdated(syncPressedClass)

function syncPressedClass() {
  void nextTick(() => {
    button.value?.getDomRef()?.querySelector('.sapMBtnInner')?.classList.toggle('sapMToggleBtnPressed', pressed.value && props.type !== 'Unstyled')
  })
}

let publicApi!: Ui5ToggleButtonPublicApi

function setPressed(value: boolean) {
  const next = Boolean(value)
  if (pressed.value !== next) {
    pressed.value = next
    emit('update:pressed', next)
  }
  return publicApi
}

function dispatchPress(value: boolean) {
  const parameters = Object.freeze({ pressed: value })
  const event: Ui5ToggleButtonPressEvent = {
    type: 'press',
    target: publicApi,
    parameters,
    getId: () => 'press',
    getSource: () => publicApi,
    getParameter: name => name === 'pressed' ? value : undefined as never,
    getParameters: () => parameters,
  }
  for (const registration of [...pressEventListeners])
    registration.handler.call(registration.listener, event, registration.data)
  emit('press', event)
  return publicApi
}

function onPress(_event?: Ui5ButtonEvent) {
  if (!props.enabled || props.busy || props.blocked || !props.visible)
    return
  setPressed(!pressed.value)
  dispatchPress(pressed.value)
}

function attachPress(...args: [Ui5ToggleButtonPressEventHandler, unknown?] | [unknown, Ui5ToggleButtonPressEventHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5ToggleButtonPressEventHandler
  if (typeof handler !== 'function')
    return publicApi
  pressEventListeners.push({
    handler,
    listener: (hasData ? listener : handlerOrListener) ?? publicApi,
    data: hasData ? dataOrHandler : undefined,
  })
  return publicApi
}

function detachPress(handler: Ui5ToggleButtonPressEventHandler, listener?: unknown) {
  const context = listener ?? publicApi
  for (let index = pressEventListeners.length - 1; index >= 0; index--) {
    const registration = pressEventListeners[index]
    if (registration?.handler === handler && registration.listener === context)
      pressEventListeners.splice(index, 1)
  }
  return publicApi
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    event.preventDefault()
    if (!event.ctrlKey && !event.metaKey)
      onPress()
    return
  }
  if (event.key === ' ') {
    pressedSpace = true
    pressedShift = false
    event.preventDefault()
    return
  }
  if (event.key === 'Shift' && pressedSpace)
    pressedShift = true
}

function onKeyup(event: KeyboardEvent) {
  if (event.key !== ' ' || !pressedSpace)
    return
  event.preventDefault()
  if (!pressedShift)
    onPress()
  pressedSpace = false
  pressedShift = false
}

const ownPublicApi = {
  getId: () => controlId.value,
  getDomRef: () => button.value?.getDomRef() ?? null,
  getFocusDomRef: () => button.value?.getFocusDomRef() ?? null,
  getMetadata: () => ui5ToggleButtonMetadata,
  isA: (name: string | string[]) => ui5ToggleButtonMetadata.isA(name),
  toString: () => `Element sap.m.ToggleButton#${controlId.value}`,
  getAccessibilityInfo: () => {
    const inheritedInfo = button.value?.getAccessibilityInfo()
    const base = inheritedInfo ?? {
      role: 'button' as const,
      type: 'Button',
      description: props.ariaLabel || [props.text, props.tooltip].filter(Boolean).join(' '),
      focusable: Boolean(props.enabled && props.visible),
      enabled: Boolean(props.enabled && !props.busy && !props.blocked),
    }
    return {
      ...base,
      description: [base.description, pressed.value ? getUi5PressedStateText(localeLanguage.value) : ''].filter(Boolean).join(' '),
    }
  },
  focus: () => button.value?.focus(),
  getProperty: (name: keyof Ui5ToggleButtonProps) => name === 'pressed' ? pressed.value : button.value?.getProperty(name as never),
  setProperty: (name: keyof Ui5ToggleButtonProps, value: never) => name === 'pressed' ? setPressed(value as boolean) : (button.value?.setProperty(name as never, value), publicApi),
  getPressed: () => pressed.value,
  setPressed,
  firePress: () => dispatchPress(pressed.value),
  attachPress,
  detachPress,
  _getToolbarInteractive: () => true,
} as unknown as Ui5ToggleButtonPublicApi
publicApi = new Proxy(ownPublicApi, {
  get(target, property, receiver) {
    if (Reflect.has(target, property))
      return Reflect.get(target, property, receiver)
    const inheritedApi = button.value as unknown as Record<PropertyKey, unknown> | null
    const value = inheritedApi?.[property]
    return typeof value === 'function' ? value.bind(inheritedApi) : value
  },
})

defineExpose(withUi5ControlBase(publicApi, ui5ToggleButtonMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Ui5Button
    v-bind="buttonProps"
    ref="button"
    :aria-pressed="attrs['aria-pressed'] === null ? undefined : pressed ? 'true' : 'false'"
    @keydown="onKeydown"
    @keyup="onKeyup"
    @press="onPress"
  />
</template>
