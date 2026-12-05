<script setup lang="ts">
import type { Ui5ButtonTooltip } from './ui5Button'
import type { Ui5MenuButtonPublicApi } from './ui5MenuButton'
import type { Ui5OverflowToolbarMenuButtonProps, Ui5OverflowToolbarMenuButtonPublicApi } from './ui5OverflowToolbarMenuButton'
import { computed, ref, useAttrs, useId, watch } from 'vue'
import { getUi5IconInfo } from './ui5IconTexts'
import Ui5MenuButton from './Ui5MenuButton.vue'
import { ui5OverflowToolbarMenuButtonMetadata } from './ui5OverflowToolbarMenuButtonMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5OverflowToolbarMenuButtonProps>(), {
  id: undefined,
  text: '',
  type: 'Default',
  width: '',
  enabled: true,
  icon: '',
  activeIcon: null,
  iconDensityAware: true,
  textDirection: 'Inherit',
  buttonMode: 'Regular',
  menuPosition: 'BeginBottom',
  useDefaultActionOnly: false,
  tooltip: null,
  visible: true,
  menu: null,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  inOverflow: false,
})
const attrs = useAttrs()
const generatedId = useId()
const menuButton = ref<InstanceType<typeof Ui5MenuButton> | null>(null)
const inOverflow = ref(props.inOverflow)
const textValue = ref(props.text ?? '')
const iconValue = ref(props.icon ?? '')
const tooltipValue = ref(props.tooltip ?? null)
watch(() => props.inOverflow, value => inOverflow.value = value)
watch(() => props.text, value => textValue.value = value ?? '')
watch(() => props.icon, value => iconValue.value = value ?? '')
watch(() => props.tooltip, value => tooltipValue.value = value ?? null)
const controlId = computed(() => props.id || `ui5-overflow-menu-button-${generatedId}`)
const forwardedProps = computed(() => {
  const { inOverflow: _inOverflow, ...menuProps } = props
  return { ...menuProps, id: controlId.value, text: inOverflow.value ? textValue.value : '', icon: iconValue.value, tooltip: getTooltip(), ...attrs }
})
let api!: Ui5OverflowToolbarMenuButtonPublicApi

function tooltipText(value: Ui5OverflowToolbarMenuButtonProps['tooltip']): string | null {
  if (typeof value === 'string')
    return value
  return value && typeof value === 'object' ? value.getText?.() ?? null : null
}

function getTooltip() {
  const explicit = tooltipText(tooltipValue.value)
  if (inOverflow.value)
    return explicit === textValue.value ? null : tooltipValue.value
  if (explicit)
    return tooltipValue.value
  const iconInfo = getUi5IconInfo(iconValue.value)
  return iconInfo ? iconInfo.text || iconInfo.name : null
}

function setInOverflow(value: boolean) {
  inOverflow.value = value
}

function getOverflowToolbarConfig() {
  return {
    canOverflow: true as const,
    onBeforeEnterOverflow: () => setInOverflow(true),
    onAfterExitOverflow: () => setInOverflow(false),
  }
}

function getMenuButtonApi() {
  return menuButton.value as unknown as Ui5MenuButtonPublicApi | null
}

function setText(value: string | null) {
  textValue.value = value ?? ''
  getMenuButtonApi()?.setText(textValue.value)
  return api
}

function setIcon(value: string | null) {
  iconValue.value = value ?? ''
  getMenuButtonApi()?.setIcon(iconValue.value)
  return api
}

function setTooltip(value: Ui5OverflowToolbarMenuButtonProps['tooltip']) {
  tooltipValue.value = value ?? null
  getMenuButtonApi()?.setTooltip(tooltipValue.value)
  return api
}

function setProperty<Name extends keyof Ui5OverflowToolbarMenuButtonProps>(name: Name, value: Ui5OverflowToolbarMenuButtonProps[Name]) {
  if (name === 'text')
    return setText(value as string | null)
  if (name === 'icon')
    return setIcon(value as string | null)
  if (name === 'tooltip')
    return setTooltip(value as Ui5OverflowToolbarMenuButtonProps['tooltip'])
  getMenuButtonApi()?.setProperty(name as never, value as never)
  return api
}

const delegatedMethods = Object.fromEntries(ui5OverflowToolbarMenuButtonMetadata.getAllPublicMethods().map((methodName) => {
  return [methodName, (...args: unknown[]) => {
    const target = menuButton.value as unknown as Record<PropertyKey, unknown> | null
    const method = target?.[methodName]
    if (typeof method !== 'function')
      return api
    const result = method.apply(target, args)
    return result === target ? api : result
  }]
}))

api = {
  ...delegatedMethods,
  getId: () => controlId.value,
  getDomRef: () => menuButton.value?.getDomRef?.() ?? null,
  getFocusDomRef: () => menuButton.value?.getFocusDomRef?.() ?? null,
  getMetadata: () => ui5OverflowToolbarMenuButtonMetadata,
  isA: (name: string | string[]) => ui5OverflowToolbarMenuButtonMetadata.isA(name),
  toString: () => `Element sap.m.OverflowToolbarMenuButton#${controlId.value}`,
  getText: () => inOverflow.value ? textValue.value : '',
  getTooltip: () => getTooltip() as Ui5ButtonTooltip,
  setText,
  setIcon,
  setTooltip,
  setProperty,
  getOverflowToolbarConfig,
} as unknown as Ui5OverflowToolbarMenuButtonPublicApi
defineExpose(api)
</script>

<template>
  <Ui5MenuButton v-bind="forwardedProps" ref="menuButton" />
</template>
