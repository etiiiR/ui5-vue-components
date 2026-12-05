<script setup lang="ts">
import type { Ui5InputBaseProps, Ui5InputBasePublicApi } from './ui5InputBase'
import type { Ui5MaskInputLiveChangeEvent, Ui5MaskInputProps, Ui5MaskInputPublicApi, Ui5MaskInputRule, Ui5MaskInputSubmitEvent } from './ui5MaskInput'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5InputBase from './Ui5InputBase.vue'
import { Ui5MaskEnabler } from './ui5MaskEnabler'
import { getUi5MaskInputMessage } from './ui5MaskInputMessages'
import { ui5MaskInputMetadata } from './ui5MaskInputMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5MaskInputProps>(), {
  width: null,
  enabled: true,
  valueState: 'None',
  name: null,
  placeholder: null,
  editable: true,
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
  placeholderSymbol: '_',
  mask: null,
  rules: () => [],
  showClearIcon: false,
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:value': [value: string]
  'update:mask': [value: string | null]
  'update:placeholderSymbol': [value: string]
  'input': [value: string, event: Event]
  'change': [value: string, event: Event]
  'focus': [event: FocusEvent]
  'blur': [event: FocusEvent]
  'liveChange': [event: Ui5MaskInputLiveChangeEvent]
  'submit': [event: Ui5MaskInputSubmitEvent]
}>()

const base = ref<Ui5InputBasePublicApi | null>(null)
const valueState = ref(String(props.modelValue ?? props.value ?? ''))
/** The text in the native input; MaskEnabler drives it directly while focused. */
const domValue = ref(valueState.value)
const maskState = ref(props.mask)
const placeholderState = ref(props.placeholderSymbol)
const defaultRules: Ui5MaskInputRule[] = [{ maskFormatSymbol: 'a', regex: '[A-Za-z]' }, { maskFormatSymbol: '9', regex: '[0-9]' }]
const ruleSymbol = (rule: Ui5MaskInputRule) => rule.getMaskFormatSymbol?.() ?? rule.maskFormatSymbol
function mergeRules(rules: Ui5MaskInputRule[]) {
  const merged = [...defaultRules]
  for (const rule of rules) {
    const index = merged.findIndex(current => ruleSymbol(current) === ruleSymbol(rule))
    if (index >= 0)
      merged.splice(index, 1)
    merged.push(rule)
  }
  return merged
}
const ruleState = ref(mergeRules(props.rules))
const ariaDescription = ref<string | undefined>()
const baseProps = computed(() => {
  const { mask: _mask, placeholderSymbol: _placeholderSymbol, rules: _rules, showClearIcon: _showClearIcon, value: _value, modelValue: _modelValue, ...rest } = props
  return rest
})
let publicApi!: Ui5MaskInputPublicApi

function getInputElement() {
  return base.value?.getFocusDomRef() as HTMLInputElement | null ?? null
}
const editable = () => props.enabled !== false && (base.value?.getEditable() ?? props.editable) !== false
const enabler = new Ui5MaskEnabler({
  getInput: getInputElement,
  getEditable: () => base.value?.getEditable() ?? props.editable !== false,
  getMask: () => maskState.value ?? null,
  getPlaceholderSymbol: () => placeholderState.value,
  getRules: () => ruleState.value.map(rule => ({ maskFormatSymbol: ruleSymbol(rule), regex: rule.getRegex?.() ?? rule.regex })),
  getValue: () => valueState.value,
  updateDomValue(value) {
    domValue.value = value
    const input = getInputElement()
    if (input && input.value !== value)
      input.value = value
  },
  commitValue(value) {
    valueState.value = value
    base.value?.setLastValue(value)
    emit('update:modelValue', value)
    emit('update:value', value)
    emit('change', value, new Event('change'))
  },
  fireLiveChange: (value, previousValue) => emit('liveChange', makeLiveChange(value, previousValue)),
  isRtl: () => props.textDirection === 'RTL' || (getInputElement() ? getComputedStyle(getInputElement()!).direction === 'rtl' : false),
})

watch(() => [props.modelValue, props.value] as const, ([modelValue, value]) => applyExternalValue(String(modelValue ?? value ?? '')))
watch(() => props.mask, value => setMask(value))
watch(() => props.placeholderSymbol, value => setPlaceholderSymbol(value))
watch(() => props.rules, (value) => {
  ruleState.value = mergeRules(value)
  enabler.setupMaskVariables()
})

function applyExternalValue(value: string) {
  if (value === valueState.value)
    return
  valueState.value = value
  domValue.value = value
  enabler.setValue(value)
}
function makeLiveChange(value: string, previousValue: string): Ui5MaskInputLiveChangeEvent {
  const parameters = Object.freeze({ value, previousValue })
  let prevented = false
  return {
    type: 'liveChange',
    target: publicApi,
    parameters,
    getId: () => 'liveChange',
    getSource: () => publicApi,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
    cancelBubble: () => {},
    preventDefault: () => { prevented = true },
    isDefaultPrevented: () => prevented,
  }
}
function makeSubmit(): Ui5MaskInputSubmitEvent {
  const parameters = Object.freeze({ value: valueState.value })
  let prevented = false
  return {
    type: 'submit',
    target: publicApi,
    parameters,
    getId: () => 'submit',
    getSource: () => publicApi,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
    cancelBubble: () => {},
    preventDefault: () => { prevented = true },
    isDefaultPrevented: () => prevented,
  }
}
function onNativeInput(_value: string, event: Event) {
  enabler.onInput()
  emit('input', domValue.value, event)
}
/** MaskInput#onfocusin */
function onFocus(event: FocusEvent) {
  enabler.onFocusIn()
  ariaDescription.value = maskState.value && !valueState.value ? enabler.getEmptyMaskValue() : undefined
  emit('focus', event)
}
/** MaskInput#onfocusout runs before InputBase so the DOM already holds the completed value. */
function onFocusOutCapture(event: FocusEvent) {
  if (event.target !== getInputElement() || base.value?.getDomRef()?.contains(event.relatedTarget as Node | null))
    return
  enabler.onFocusOut()
  ariaDescription.value = undefined
}
function onBlur(event: FocusEvent) {
  emit('blur', event)
}
/** MaskInput#onkeydown and #onsapenter */
function onKeydown(event: KeyboardEvent) {
  enabler.onKeyDown(event)
  if (event.key === 'Enter' && editable())
    emit('submit', makeSubmit())
}
const onKeyPress = (event: KeyboardEvent) => enabler.onKeyPress(event)
const onCut = () => enabler.onCut()
const onPaste = () => enabler.onPaste()
onMounted(() => {
  const root = base.value?.getDomRef()
  root?.addEventListener('blur', onFocusOutCapture as EventListener, true)
  root?.addEventListener('keypress', onKeyPress)
  root?.addEventListener('cut', onCut)
  root?.addEventListener('paste', onPaste)
})
onBeforeUnmount(() => {
  const root = base.value?.getDomRef()
  root?.removeEventListener('blur', onFocusOutCapture as EventListener, true)
  root?.removeEventListener('keypress', onKeyPress)
  root?.removeEventListener('cut', onCut)
  root?.removeEventListener('paste', onPaste)
  enabler.dispose()
})
/** MaskEnabler#setValue: the DOM shows the value as given; the mask applies on focus. */
function setValue(value: string) {
  const next = String(value ?? '')
  valueState.value = next
  domValue.value = next
  base.value?.setLastValue(next)
  enabler.setValue(next)
  emit('update:modelValue', next)
  emit('update:value', next)
  return publicApi
}
/** MaskEnabler#setMask ignores empty masks. */
function setMask(value: string | null) {
  if (!value || value === maskState.value)
    return publicApi
  maskState.value = value
  enabler.setupMaskVariables()
  emit('update:mask', value)
  return publicApi
}
/** MaskEnabler#setPlaceholderSymbol rejects multi-character symbols and symbols matched by a rule. */
function setPlaceholderSymbol(value: string) {
  if (value === placeholderState.value || !/^.$/.test(value) || ruleState.value.some(rule => new RegExp(rule.getRegex?.() ?? rule.regex).test(value)))
    return publicApi
  placeholderState.value = value
  enabler.setupMaskVariables()
  emit('update:placeholderSymbol', value)
  return publicApi
}
/** MaskEnabler#addAggregation("rules") replaces a rule with the same symbol and rejects rules matching the placeholder. */
function addRule(rule: Ui5MaskInputRule) {
  if (new RegExp(rule.getRegex?.() ?? rule.regex).test(placeholderState.value))
    return publicApi
  ruleState.value = [...ruleState.value.filter(current => ruleSymbol(current) !== ruleSymbol(rule)), rule]
  enabler.setupMaskVariables()
  return publicApi
}
function insertRule(rule: Ui5MaskInputRule, index: number) {
  if (new RegExp(rule.getRegex?.() ?? rule.regex).test(placeholderState.value))
    return publicApi
  const next = ruleState.value.filter(current => ruleSymbol(current) !== ruleSymbol(rule))
  next.splice(Math.max(0, Math.min(index, next.length)), 0, rule)
  ruleState.value = next
  enabler.setupMaskVariables()
  return publicApi
}

function setPreferUserInteraction(prefer: boolean) {
  base.value?.setPreferUserInteraction(prefer)
}

function removeRule(rule: Ui5MaskInputRule | number) {
  const index = typeof rule === 'number' ? rule : ruleState.value.indexOf(rule)
  if (index < 0 || index >= ruleState.value.length)
    return null
  const [removed] = ruleState.value.splice(index, 1)
  enabler.setupMaskVariables()
  return removed ?? null
}
function removeAllRules() {
  const removed = [...ruleState.value]
  ruleState.value = []
  enabler.setupMaskVariables()
  return removed
}
publicApi = new Proxy({
  getMetadata: () => ui5MaskInputMetadata,
  isA: (name: string | string[]) => ui5MaskInputMetadata.isA(name),
  getValue: () => valueState.value,
  setValue,
  getMask: () => maskState.value ?? null,
  getDOMValue: () => base.value?.getDomRef()?.querySelector<HTMLInputElement>('input')?.value ?? '',
  setMask,
  getPlaceholderSymbol: () => placeholderState.value,
  setPlaceholderSymbol,
  getRules: () => [...ruleState.value],
  addRule,
  insertRule,
  setPreferUserInteraction,
  removeRule,
  removeAllRules,
} as unknown as Ui5MaskInputPublicApi, {
  get(target, property) {
    if (Reflect.has(target, property))
      return Reflect.get(target, property)
    const value = base.value?.[property as keyof Ui5InputBasePublicApi]
    return typeof value === 'function' ? value.bind(base.value) : value
  },
  has(_target, property) {
    return typeof property === 'string'
  },
  getOwnPropertyDescriptor(target, property) {
    return Reflect.getOwnPropertyDescriptor(target, property) ?? (typeof property === 'string' ? { configurable: true, enumerable: true } : undefined)
  },
})
defineExpose(withUi5ControlBase({
  getId: () => base.value?.getId() ?? props.id ?? '',
  getDomRef: () => base.value?.getDomRef() ?? null,
  getFocusDomRef: () => base.value?.getFocusDomRef() ?? null,
  getMetadata: () => ui5MaskInputMetadata,
  isA: (name: string | string[]) => ui5MaskInputMetadata.isA(name),
  getValue: () => valueState.value,
  setValue,
  getMask: () => maskState.value ?? null,
  getDOMValue: () => base.value?.getDomRef()?.querySelector<HTMLInputElement>('input')?.value ?? '',
  setMask,
  getPlaceholderSymbol: () => placeholderState.value,
  setPlaceholderSymbol,
  getRules: () => [...ruleState.value],
  addRule,
  insertRule,
  setPreferUserInteraction,
  removeRule,
  removeAllRules,
  getWidth: () => base.value?.getWidth() ?? '',
  setWidth: (value: string | null) => {
    base.value?.setWidth(value)
    return publicApi
  },
  getEnabled: () => base.value?.getEnabled() ?? true,
  setEnabled: (value: boolean) => {
    base.value?.setEnabled(value)
    return publicApi
  },
  getValueState: () => base.value?.getValueState() ?? 'None',
  setValueState: (value: Ui5InputBaseProps['valueState']) => {
    base.value?.setValueState(value ?? 'None')
    return publicApi
  },
  getPlaceholder: () => base.value?.getPlaceholder() ?? '',
  setPlaceholder: (value: string | null) => {
    base.value?.setPlaceholder(value)
    return publicApi
  },
  getEditable: () => base.value?.getEditable() ?? true,
  setEditable: (value: boolean) => {
    base.value?.setEditable(value)
    return publicApi
  },
  focus: (options?: FocusOptions) => base.value?.focus(options),
}, ui5MaskInputMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Ui5InputBase
    ref="base"
    v-bind="{ ...baseProps, ...$attrs }"
    :model-value="domValue"
    :update-managed-value-on-input="false"
    :input-aria-role-description="getUi5MaskInputMessage('MASKINPUT_ROLE_DESCRIPTION')"
    :input-aria-description="ariaDescription"
    @input="onNativeInput"
    @focus="onFocus"
    @blur="onBlur"
    @keydown="onKeydown"
  />
</template>
