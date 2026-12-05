<script setup lang="ts">
import type { Ui5ButtonEvent, Ui5ButtonProps, Ui5ButtonTooltip } from './ui5Button'
import type { Ui5OverflowToolbarButtonConfig, Ui5OverflowToolbarButtonPressEvent, Ui5OverflowToolbarButtonProps, Ui5OverflowToolbarButtonPublicApi } from './ui5OverflowToolbarButton'
import { computed, ref, useAttrs, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { ui5ButtonMetadata } from './ui5ButtonMetadata'
import { ui5OverflowToolbarButtonMetadata } from './ui5OverflowToolbarButtonMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5OverflowToolbarButtonProps>(), {
  text: '',
  type: 'Default',
  enabled: true,
  visible: true,
  iconFirst: true,
  iconDensityAware: true,
  inOverflow: false,
})
const emit = defineEmits<{ press: [event: Ui5OverflowToolbarButtonPressEvent] }>()
const attrs = useAttrs()
const generatedId = useId()
const button = ref<InstanceType<typeof Ui5Button> | null>(null)
const text = ref(props.text)
const tooltip = ref<Ui5ButtonTooltip>(props.tooltip ?? null)
const inOverflow = ref(props.inOverflow)
const controlId = computed(() => props.id || `ui5-overflow-button-${generatedId}`)
watch(() => props.text, value => text.value = value)
watch(() => props.tooltip, value => tooltip.value = value ?? null)
watch(() => props.inOverflow, value => inOverflow.value = value)

function tooltipText(value: Ui5ButtonTooltip): string | undefined {
  if (typeof value === 'string')
    return value
  return value && typeof value === 'object' ? value.getText?.() ?? undefined : undefined
}

const renderedTooltip = computed(() => inOverflow.value && tooltipText(tooltip.value) === text.value ? null : tooltip.value)
const buttonProps = computed(() => {
  const { inOverflow: _inOverflow, text: _text, tooltip: _tooltip, ...rest } = props
  return {
    ...rest,
    ...attrs,
    id: controlId.value,
    text: inOverflow.value ? text.value : '',
    tooltip: renderedTooltip.value,
    class: attrs.class,
  }
})

let publicApi!: Ui5OverflowToolbarButtonPublicApi
function setText(value: string) {
  text.value = value
  return publicApi
}
function setTooltip(value: Ui5ButtonTooltip) {
  tooltip.value = value
  return publicApi
}
function getProperty(name: keyof Ui5ButtonProps) {
  if (name === 'text')
    return text.value
  if (name === 'tooltip')
    return tooltip.value
  return button.value?.getProperty(name as never)
}
function setProperty(name: keyof Ui5ButtonProps, value: never) {
  if (name === 'text')
    return setText(value as string)
  if (name === 'tooltip')
    return setTooltip(value as Ui5ButtonTooltip)
  button.value?.setProperty(name as never, value)
  return publicApi
}
function setInOverflow(value: boolean) {
  inOverflow.value = value
}
function getOverflowToolbarConfig(): Ui5OverflowToolbarButtonConfig {
  return {
    canOverflow: true,
    propsUnrelatedToSize: ['enabled', 'type', 'accesskey'],
    autoCloseEvents: ['press'],
    onBeforeEnterOverflow: () => setInOverflow(true),
    onAfterExitOverflow: () => setInOverflow(false),
  }
}
function getTooltip_AsString() {
  return tooltipText(tooltip.value)
}
function destroyTooltip() {
  const value = tooltip.value
  if (value && typeof value === 'object')
    value.destroy?.()
  return setTooltip(null)
}

const delegatedMethods = Object.fromEntries(ui5ButtonMetadata.getAllPublicMethods().map((methodName) => {
  return [methodName, (...args: unknown[]) => {
    const inheritedApi = button.value as unknown as Record<PropertyKey, unknown> | null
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
  getMetadata: () => ui5OverflowToolbarButtonMetadata,
  isA: (name: string | string[]) => ui5OverflowToolbarButtonMetadata.isA(name),
  toString: () => `Element sap.m.OverflowToolbarButton#${controlId.value}`,
  getProperty,
  setProperty,
  getText: () => text.value,
  setText,
  getTooltip: () => tooltip.value,
  setTooltip,
  getTooltip_AsString,
  getTooltip_Text: () => tooltipText(tooltip.value) ?? null,
  destroyTooltip,
  getOverflowToolbarConfig,
} as unknown as Ui5OverflowToolbarButtonPublicApi
publicApi = new Proxy(ownApi, {
  get(target, property, receiver) {
    return Reflect.get(target, property, receiver)
  },
})

function onPress(event: Ui5ButtonEvent) {
  emit('press', {
    type: event.type,
    target: publicApi,
    parameters: event.parameters,
    getId: () => event.getId(),
    getSource: () => publicApi,
    getParameter: name => event.getParameter(name),
    getParameters: () => event.getParameters(),
  })
}

defineExpose(publicApi)
</script>

<template>
  <Ui5Button v-bind="buttonProps" ref="button" @press="onPress" />
</template>
