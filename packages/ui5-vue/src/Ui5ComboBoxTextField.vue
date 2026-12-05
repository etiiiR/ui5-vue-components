<script setup lang="ts">
import type { StyleValue } from 'vue'
import type { Ui5ComboBoxTextFieldProps, Ui5ComboBoxTextFieldPublicApi } from './ui5ComboBoxTextField'
import type { Ui5InputBaseIconHandle, Ui5InputBaseIconSettings, Ui5InputBasePublicApi } from './ui5InputBase'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, watch } from 'vue'
import { ui5ComboBoxTextFieldMetadata } from './ui5ComboBoxTextField'
import { isUi5SafariBrowser } from './ui5Device'
import Ui5InputBase from './Ui5InputBase.vue'
import { getUi5InputBaseMessage } from './ui5InputBaseMessages'

interface Ui5ComboBoxTextFieldComponentProps extends Ui5ComboBoxTextFieldProps {
  maxWidth?: string
  showButton?: boolean
  type?: string
  list?: string
  autocomplete?: string
  maxLength?: number
  nativeReadonly?: boolean
  nativeStep?: string
  containerRole?: string | null
  inputRole?: string
  inputAriaHaspopup?: 'false' | 'true' | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog'
  inputAriaAutocomplete?: 'none' | 'inline' | 'list' | 'both'
  inputAriaExpanded?: boolean
  inputAutocorrect?: string
  inputAutocapitalize?: string
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ComboBoxTextFieldComponentProps>(), {
  maxWidth: '100%',
  showButton: true,
  modelValue: undefined,
  value: undefined,
  width: null,
  enabled: true,
  editable: true,
  valueState: 'None',
  valueStateText: null,
  formattedValueStateText: null,
  showValueStateMessage: true,
  textAlign: 'Initial',
  textDirection: 'Inherit',
  required: false,
  visible: true,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  blocked: false,
  fieldGroupIds: () => [],
  tooltip: null,
  autocomplete: 'off',
  containerRole: null,
  inputRole: 'combobox',
  inputAriaHaspopup: 'dialog',
  inputAriaAutocomplete: 'both',
  inputAriaExpanded: false,
  inputAutocorrect: 'off',
  inputAutocapitalize: 'off',
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:value': [value: string]
  'input': [value: string, event: Event]
  'change': [value: string, event: Event]
  'focus': [event: FocusEvent]
  'blur': [event: FocusEvent]
  'focusfail': [event: unknown]
  'keydown': [event: KeyboardEvent]
  'propertyChange': [property: string, value: unknown]
  'validateFieldGroup': [fieldGroupIds: string[]]
}>()

const attrs = useAttrs()
const inputBaseRef = ref<Ui5InputBasePublicApi>()
const arrowIcon = ref<Ui5InputBaseIconHandle>()
const maxWidthOverride = ref<string>()
const showButtonOverride = ref<boolean>()
const maxWidth = computed(() => maxWidthOverride.value ?? props.maxWidth)
const showButton = computed(() => showButtonOverride.value ?? props.showButton)
const inputBaseProps = computed(() => {
  const { maxWidth: _maxWidth, showButton: _showButton, ...baseProps } = props
  return { ...baseProps, ...attrs, innerClasses: [...(hostedByComboBox.value ? ['sapMComboBoxInner'] : []), ...(Array.isArray(attrs.innerClasses) ? attrs.innerClasses as string[] : [])] }
})
/** The real sap.m.ComboBox renders its own classes, without the TextField marker class. */
const hostedByComboBox = computed(() => String(attrs.class ?? '').split(/\s+/).includes('sapMComboBox'))
let api: Ui5ComboBoxTextFieldPublicApi

function forwardInput(value: string, event: Event) {
  emit('input', value, event)
}

function forwardChange(value: string, event: Event) {
  emit('change', value, event)
}

function forwardPropertyChange(property: string, value: unknown) {
  emit('propertyChange', property, value)
  if (property === 'ariaLabelledBy')
    void nextTick(syncArrowIconLabels)
}

function syncArrowIconLabels() {
  if (!arrowIcon.value)
    return
  const labelIds = inputBaseRef.value?.getLabels().map(label => label.id).filter(Boolean) ?? []
  const currentLabelIds = new Set(arrowIcon.value.getAriaLabelledBy())
  for (const labelId of labelIds) {
    if (!currentLabelIds.has(labelId))
      arrowIcon.value.addAriaLabelledBy(labelId)
  }
}

function getMaxWidth() {
  return maxWidth.value
}
function setMaxWidth(value: string) {
  maxWidthOverride.value = value
  emit('propertyChange', 'maxWidth', value)
  return api
}
function getShowButton() {
  return showButton.value
}
function setShowButton(value: boolean) {
  showButtonOverride.value = value
  emit('propertyChange', 'showButton', value)
  return api
}
function getArrowIcon() {
  if (!arrowIcon.value)
    throw new Error('The ComboBoxTextField arrow icon is unavailable before mount.')
  return arrowIcon.value
}
function getOpenArea() {
  return arrowIcon.value?.getDomRef()?.parentElement ?? null
}
function getValue() {
  return inputBaseRef.value?.getFocusDomRef()?.value ?? inputBaseRef.value?.getValue() ?? ''
}
function toggleIconPressedStyle(state = true) {
  inputBaseRef.value?.getDomRef()?.classList.toggle('sapMInputBaseIconPressed', state)
  return api
}
function getDomRefForValueStateMessage() {
  return inputBaseRef.value?.getDomRef() ?? null
}
function getAccessibilityInfo() {
  const info = inputBaseRef.value?.getAccessibilityInfo()
  return info ? { ...info, role: undefined, type: getUi5InputBaseMessage('ACC_CTR_TYPE_COMBO') } : null
}
function onsapenter(event?: KeyboardEvent) {
  if (typeof navigator !== 'undefined' && isUi5SafariBrowser(navigator.userAgent) && inputBaseRef.value?.isComposingCharacter()) {
    if (event)
      Reflect.set(event, '_sapui_invalid', true)
    return
  }

  inputBaseRef.value?.onChange(event)
  if (!inputBaseRef.value?.getEnabled() || !inputBaseRef.value.getEditable())
    return

  const value = getValue()
  inputBaseRef.value?.setValue(value)
  inputBaseRef.value?.selectText(value.length, value.length)
}

function handleKeydown(event: KeyboardEvent) {
  emit('keydown', event)
  if (event.key === 'Enter' && !event.isComposing && !event.defaultPrevented)
    onsapenter(event)
}

onMounted(() => {
  const settings: Ui5InputBaseIconSettings = {
    id: `${props.id || inputBaseRef.value?.getId() || 'ui5-combobox-text-field'}-arrow`,
    src: 'sap-icon://slim-arrow-down',
    noTabStop: true,
    alt: getUi5InputBaseMessage('COMBOBOX_BUTTON'),
    decorative: false,
    // The SAPUI5 1.153 arrow has an aria-label but no tooltip (no sapUiIconTitle child).
    useIconTooltip: false,
    visible: showButton.value,
  }
  arrowIcon.value = inputBaseRef.value?.addEndIcon(settings) ?? undefined
  void nextTick(syncArrowIconLabels)
})

watch(showButton, (visible) => {
  arrowIcon.value?.setVisible(visible)
})
watch(() => props.ariaLabelledBy, () => nextTick(syncArrowIconLabels), { deep: true, flush: 'post' })

onBeforeUnmount(() => {
  arrowIcon.value?.destroy()
})

const baseApi = () => inputBaseRef.value
api = {
  getMaxWidth,
  setMaxWidth,
  getShowButton,
  setShowButton,
  getArrowIcon,
  getIcon: getArrowIcon,
  addEndIcon: (settings: Ui5InputBaseIconSettings, position?: number) => baseApi()?.addEndIcon(settings, position) ?? null,
  getOpenArea,
  getValue,
  selectText: (start: number, end: number) => {
    baseApi()?.selectText(start, end)
    return api
  },
  getSelectedText: () => baseApi()?.getSelectedText() ?? '',
  getLabels: () => baseApi()?.getLabels() ?? [],
  getDomRef: () => baseApi()?.getDomRef() ?? null,
  getFocusDomRef: () => baseApi()?.getFocusDomRef() ?? null,
  toggleIconPressedStyle,
  onsapenter,
  getDomRefForValueStateMessage,
  getAccessibilityInfo,
  getMetadata: () => ui5ComboBoxTextFieldMetadata,
  isA: (typeName: string | string[]) => ['sap.m.ComboBoxTextField', 'sap.m.InputBase', 'sap.ui.core.Control'].some(name =>
    (Array.isArray(typeName) ? typeName : [typeName]).includes(name)) || Boolean(baseApi()?.isA(typeName)),
  getProperty: (name: string) => name === 'maxWidth' ? getMaxWidth() : name === 'showButton' ? getShowButton() : baseApi()?.getProperty(name),
  setProperty: (name: string, value: unknown) => name === 'maxWidth'
    ? setMaxWidth(String(value))
    : name === 'showButton' ? setShowButton(Boolean(value)) : baseApi()?.setProperty(name, value) ?? api,
  prop(name: string, ...values: [unknown?]) {
    if (!values.length)
      return name === 'maxWidth' ? getMaxWidth() : name === 'showButton' ? getShowButton() : baseApi()?.prop(name)
    const value = values[0]
    return name === 'maxWidth' ? setMaxWidth(String(value)) : name === 'showButton' ? setShowButton(Boolean(value)) : baseApi()?.prop(name, value) ?? api
  },
} as unknown as Ui5ComboBoxTextFieldPublicApi

Object.defineProperty(api, '__invokeInputBaseApi', {
  configurable: false,
  enumerable: false,
  value: (methodName: string, args: unknown[]) => {
    const target = baseApi() as unknown as Record<string, unknown> | undefined
    const method = target?.[methodName]
    return typeof method === 'function' ? method.apply(target, args) : undefined
  },
})

defineExpose<Ui5ComboBoxTextFieldPublicApi>(new Proxy(api, {
  has(target, key) {
    return Reflect.has(target, key) || (typeof key === 'string' && ui5ComboBoxTextFieldMetadata.getAllPublicMethods().includes(key) && Boolean(baseApi() && Reflect.has(baseApi()!, key)))
  },
  get(target, key, receiver) {
    if (Reflect.has(target, key))
      return Reflect.get(target, key, receiver)
    if (typeof key !== 'string' || !ui5ComboBoxTextFieldMetadata.getAllPublicMethods().includes(key))
      return undefined
    const value = baseApi()?.[key as keyof Ui5InputBasePublicApi]
    return typeof value === 'function' ? value.bind(baseApi()) : value
  },
}))
</script>

<template>
  <Ui5InputBase
    ref="inputBaseRef"
    v-bind="inputBaseProps"
    :style="[{ maxWidth }, attrs.style as StyleValue]"
    :class="{ sapMComboBoxTextField: !hostedByComboBox }"
    @update:model-value="emit('update:modelValue', $event)"
    @update:value="emit('update:value', $event)"
    @input="forwardInput"
    @change="forwardChange"
    @focus="emit('focus', $event)"
    @blur="emit('blur', $event)"
    @focusfail="emit('focusfail', $event)"
    @keydown="handleKeydown"
    @property-change="forwardPropertyChange"
    @validate-field-group="emit('validateFieldGroup', $event)"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps || {}" />
    </template>
  </Ui5InputBase>
</template>
