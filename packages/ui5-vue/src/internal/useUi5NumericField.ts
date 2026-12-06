import type { Ui5InputBaseIconHandle, Ui5InputBaseIconSettings } from '../ui5InputBase'
import type { Ui5StepInputChangeEvent, Ui5StepInputProps, Ui5StepInputPublicApi } from '../ui5StepInput'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, h, nextTick, onBeforeUnmount, onMounted, ref, shallowReactive, useId, watch } from 'vue'
import Ui5Input from '../Ui5Input.vue'
import { ui5NumericInputMetadata } from '../ui5NumericInputMetadata'
import { getUi5ObjectStatusMessage } from '../ui5ObjectStatusLocale'
import { ui5StepInputMetadata } from '../ui5StepInput'
import { ui5StepInputMessages } from '../ui5StepInputMessages'

export const ui5NumericFieldDefaults = {
  modelValue: undefined,
  value: 0,
  step: 1,
  stepMode: 'AdditionAndSubtraction',
  largerStep: 2,
  displayValuePrecision: 0,
  required: false,
  valueState: 'None',
  valueStateText: null,
  editable: true,
  enabled: true,
  description: null,
  fieldWidth: '50%',
  textAlign: 'End',
  validationMode: 'FocusOut',
  width: null,
  placeholder: null,
  name: null,
  ariaLabel: '',
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  tooltip: null,
} as const

export interface Ui5NumericFieldEvents {
  'update:modelValue': [value: number]
  'update:value': [value: number]
  'update:min': [value?: number]
  'update:max': [value?: number]
  'update:step': [value: number]
  'update:stepMode': [value: Ui5StepInputProps['stepMode']]
  'update:largerStep': [value: number]
  'update:displayValuePrecision': [value: number]
  'change': [event: Ui5StepInputChangeEvent]
}

type FieldProps = Readonly<Ui5StepInputProps & Required<Pick<Ui5StepInputProps, Exclude<keyof typeof ui5NumericFieldDefaults, 'value' | 'modelValue'>>>>
type FieldEmit = <Name extends keyof Ui5NumericFieldEvents>(name: Name, ...args: Ui5NumericFieldEvents[Name]) => void

export function useUi5NumericField(props: FieldProps, emit: FieldEmit, variant: 'step' | 'numeric') {
  let api!: Ui5StepInputPublicApi
  const generatedId = useId()
  const numericInput = variant === 'numeric'
  const rootClass = numericInput ? 'sapMNumericInput' : 'sapMStepInput'
  const controlId = computed(() => props.id || `ui5-${numericInput ? 'numeric' : 'step'}-input-${generatedId}`)
  const defaultValue = () => {
    if (numericInput && props.min != null && props.min > 0)
      return props.min
    if (numericInput && props.max != null && props.max < 0)
      return props.max
    return 0
  }
  const currentValue = ref(Number(props.modelValue ?? props.value ?? defaultValue()))
  const minValue = ref(props.min)
  const maxValue = ref(props.max)
  const step = ref(props.step)
  const stepMode = ref(props.stepMode)
  const largerStep = ref(props.largerStep)
  const displayValuePrecision = ref(props.displayValuePrecision)
  // Imperative UI5 setters override these props until the parent passes a new value.
  type OverridableProperty = 'enabled' | 'editable' | 'placeholder' | 'name' | 'required' | 'width' | 'valueState' | 'valueStateText' | 'description' | 'fieldWidth' | 'textAlign' | 'validationMode'
  const overridableProperties: readonly OverridableProperty[] = ['enabled', 'editable', 'placeholder', 'name', 'required', 'width', 'valueState', 'valueStateText', 'description', 'fieldWidth', 'textAlign', 'validationMode']
  const overrides = shallowReactive<Partial<Pick<Ui5StepInputProps, OverridableProperty>>>({})
  const state = new Proxy(props, {
    get: (target, key: string) => key in overrides ? overrides[key as OverridableProperty] : target[key as keyof typeof target],
  }) as typeof props
  for (const key of overridableProperties)
    watch(() => props[key], () => delete overrides[key])
  const capitalizeName = (name: string) => name[0]!.toUpperCase() + name.slice(1)
  const overridableAccessors = Object.fromEntries(overridableProperties.flatMap(key => [
    [`get${capitalizeName(key)}`, () => state[key]],
    [`set${capitalizeName(key)}`, (value: unknown) => {
      (overrides as Record<string, unknown>)[key] = value
      return api
    }],
  ]))
  const inputRef = ref<{ addBeginIcon: (settings: Ui5InputBaseIconSettings) => Ui5InputBaseIconHandle, addEndIcon: (settings: Ui5InputBaseIconSettings) => Ui5InputBaseIconHandle, focus: () => void, getDomRef: () => HTMLElement | null, getFocusDomRef: () => HTMLInputElement | null }>()
  const localeLanguage = useUi5LocaleLanguage()
  const messages = useUi5Messages(ui5StepInputMessages)
  const domRef = ref<HTMLElement | null>(null)
  const decrementIcon = ref<Ui5InputBaseIconHandle>()
  const incrementIcon = ref<Ui5InputBaseIconHandle>()
  // NumericInputRenderer#getAccessibilityState
  const inputLabelledBy = computed(() => {
    const descriptionId = `${controlId.value}-input-descr`
    const ids = typeof props.ariaLabelledBy === 'string' ? props.ariaLabelledBy.split(/\s+/).filter(Boolean) : props.ariaLabelledBy
    return state.description ? [...ids.filter(item => item !== descriptionId), descriptionId] : props.ariaLabelledBy
  })
  const formatter = computed(() => {
    const precision = validPrecision(displayValuePrecision.value)
    return new Intl.NumberFormat(localeLanguage.value, { minimumFractionDigits: precision, maximumFractionDigits: precision })
  })
  const formattedValue = computed(() => numericInput
    ? formatter.value.format(currentValue.value)
    : currentValue.value.toFixed(validPrecision(displayValuePrecision.value)))
  const spinbuttonAttributes = computed(() => ({
    'aria-valuenow': currentValue.value,
    'aria-valuetext': formattedValue.value || undefined,
    'aria-valuemin': typeof minValue.value === 'number' ? minValue.value : undefined,
    'aria-valuemax': typeof maxValue.value === 'number' ? maxValue.value : undefined,
    'aria-readonly': state.editable ? undefined : 'true',
  }))
  function parseInput(value: string) {
    if (!numericInput)
      return Number(value)
    if (!value.trim())
      return defaultValue()
    const parser = new Intl.NumberFormat(localeLanguage.value, { minimumFractionDigits: 1 })
    const parts = parser.formatToParts(-1234.5)
    const group = parts.find(part => part.type === 'group')?.value
    const decimal = parts.find(part => part.type === 'decimal')?.value ?? '.'
    const minus = parts.find(part => part.type === 'minusSign')?.value ?? '-'
    const digitFormatter = new Intl.NumberFormat(localeLanguage.value, { useGrouping: false })
    const digits = Array.from({ length: 10 }, (_, digit) => digitFormatter.format(digit))
    const ungrouped = group ? value.replaceAll(group, '') : value
    const normalized = Array.from(ungrouped, (character) => {
      const digit = digits.indexOf(character)
      if (digit !== -1)
        return String(digit)
      return character === decimal ? '.' : character === minus ? '-' : character
    }).join('')
    return Number(normalized.replace(/\p{Cf}/gu, ''))
  }
  const rootStyle = computed(() => state.width ? { width: state.width } : undefined)
  const canDecrement = computed(() => state.enabled && state.editable && (minValue.value === undefined || currentValue.value > minValue.value))
  const canIncrement = computed(() => state.enabled && state.editable && (maxValue.value === undefined || currentValue.value < maxValue.value))

  watch(() => props.modelValue ?? props.value, (value) => {
    if (value !== undefined && value !== null && Number.isFinite(Number(value)))
      currentValue.value = Number(value)
  })
  watch(() => props.min, value => minValue.value = value)
  watch(() => props.max, value => maxValue.value = value)
  watch(() => props.step, value => step.value = value)
  watch(() => props.stepMode, value => stepMode.value = value)
  watch(() => props.largerStep, value => largerStep.value = value)
  watch(() => props.displayValuePrecision, value => displayValuePrecision.value = value)
  watch([canDecrement, canIncrement, () => state.editable], () => {
    decrementIcon.value?.setVisible(state.editable)
    incrementIcon.value?.setVisible(state.editable)
    decrementIcon.value?.setEnabled(canDecrement.value)
    incrementIcon.value?.setEnabled(canIncrement.value)
    syncIconDisabledClass(decrementIcon.value, !canDecrement.value)
    syncIconDisabledClass(incrementIcon.value, !canIncrement.value)
  }, { flush: 'post' })
  // The icons are created once on mount; keep their texts in step with a language switch.
  watch(messages, (value) => {
    decrementIcon.value?.setAlt(value.decrease).setTooltip(value.decrease)
    incrementIcon.value?.setAlt(value.increase).setTooltip(value.increase)
  })

  function syncIconDisabledClass(icon: Ui5InputBaseIconHandle | undefined, disabled: boolean) {
    if (!icon)
      return
    if (disabled && !icon.hasStyleClass('sapMStepInputIconDisabled'))
      icon.addStyleClass('sapMStepInputIconDisabled')
    else if (!disabled && icon.hasStyleClass('sapMStepInputIconDisabled'))
      icon.removeStyleClass('sapMStepInputIconDisabled')
  }

  function validPrecision(value: number) {
    return Number.isInteger(value) && value >= 0 && value <= 20 ? value : 0
  }
  function fireChange() {
    const value = formattedValue.value
    const parameters = Object.freeze({ value })
    emit('change', {
      type: 'change',
      parameters,
      getId: () => 'change',
      getParameter: name => parameters[name],
      getParameters: () => parameters,
    })
  }
  function setValue(value: number) {
    if (!Number.isFinite(value))
      return api
    if (value === currentValue.value)
      return api
    currentValue.value = value
    emit('update:modelValue', value)
    emit('update:value', value)
    return api
  }
  function commitText(value: string) {
    const parsed = parseInput(value)
    if (!Number.isFinite(parsed))
      return
    const bounded = Math.min(maxValue.value ?? Number.POSITIVE_INFINITY, Math.max(minValue.value ?? Number.NEGATIVE_INFINITY, parsed))
    if (numericInput && roundValue(bounded) === currentValue.value)
      return
    setValue(roundValue(bounded))
    fireChange()
  }
  function roundValue(value: number) {
    const precision = Math.max(validPrecision(displayValuePrecision.value), decimalPlaces(step.value), decimalPlaces(largerStep.value))
    const multiplier = 10 ** precision
    return Math.round(value * multiplier) / multiplier
  }
  function decimalPlaces(value: number) {
    const text = String(value)
    return text.includes('.') ? text.split('.')[1]!.length : 0
  }
  function stepValue(multiplier: number) {
    if (!state.enabled || !state.editable)
      return
    let nextValue = currentValue.value + step.value * multiplier
    if (stepMode.value === 'Multiple' && validPrecision(displayValuePrecision.value) === 0 && Number.isInteger(step.value) && Number.isInteger(largerStep.value)) {
      const direction = multiplier < 0 ? -1 : 1
      let loopCount = Math.abs(step.value * multiplier)
      let foldedValue = Math.floor(currentValue.value)
      do {
        foldedValue += direction
        loopCount--
      } while (foldedValue % step.value !== 0 && loopCount > 0)
      nextValue = foldedValue
    }
    if (minValue.value !== undefined)
      nextValue = Math.max(minValue.value, nextValue)
    if (maxValue.value !== undefined)
      nextValue = Math.min(maxValue.value, nextValue)
    if (Object.is(nextValue, currentValue.value))
      return
    setValue(roundValue(nextValue))
    fireChange()
  }
  function onInput(value: string) {
    if (state.validationMode !== 'LiveChange')
      return
    const parsed = parseInput(value)
    if (value !== '' && Number.isFinite(parsed)) {
      let bounded = parsed
      if (minValue.value !== undefined)
        bounded = Math.max(minValue.value, bounded)
      if (maxValue.value !== undefined)
        bounded = Math.min(maxValue.value, bounded)
      setValue(roundValue(bounded))
    }
  }
  function onChange(value: string) {
    commitText(value)
  }
  function onKeydown(event: KeyboardEvent) {
    if (!state.enabled || !state.editable)
      return
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const direction = event.key === 'ArrowUp' ? 1 : -1
      if (!event.altKey && event.shiftKey && (event.ctrlKey || event.metaKey)) {
        const boundary = direction > 0 ? maxValue.value : minValue.value
        if (boundary !== undefined && boundary !== currentValue.value) {
          setValue(boundary)
          fireChange()
        }
      }
      else {
        stepValue(direction * (event.shiftKey && !event.altKey ? largerStep.value : 1))
      }
    }
    else if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault()
      stepValue((event.key === 'PageUp' ? 1 : -1) * largerStep.value)
    }
  }
  function onWheel(event: WheelEvent) {
    if (!state.enabled || !state.editable || document.activeElement !== inputRef.value?.getDomRef()?.querySelector('input'))
      return
    event.preventDefault()
    if (event.deltaY)
      stepValue(event.deltaY < 0 ? 1 : -1)
  }
  function getDomRef() {
    return domRef.value
  }
  function getFocusDomRef() {
    return inputRef.value?.getFocusDomRef() ?? null
  }
  function getIdForLabel() {
    return `${controlId.value}-input-inner`
  }
  function getAccessibilityInfo() {
    return {
      type: getUi5ObjectStatusMessage(localeLanguage.value, 'ACC_CTR_TYPE_STEPINPUT'),
      description: currentValue.value ? String(currentValue.value) : '',
      focusable: state.enabled,
      enabled: state.enabled,
      editable: state.enabled && state.editable,
    }
  }
  function focus() {
    inputRef.value?.focus()
  }
  function getId() {
    return controlId.value
  }
  function getMetadata() {
    return numericInput ? ui5NumericInputMetadata : ui5StepInputMetadata
  }
  function getValue() {
    return currentValue.value
  }
  function getMin() {
    return minValue.value
  }
  function setMin(value?: number) {
    if ((value !== undefined && !Number.isFinite(value)) || value === minValue.value)
      return api
    minValue.value = value
    emit('update:min', value)
    return api
  }
  function getMax() {
    return maxValue.value
  }
  function setMax(value?: number) {
    if ((value !== undefined && !Number.isFinite(value)) || value === maxValue.value)
      return api
    maxValue.value = value
    emit('update:max', value)
    return api
  }
  function getStep() {
    return step.value
  }
  function setStep(value: number) {
    if (!Number.isFinite(value) || value <= 0 || value === step.value)
      return api
    step.value = value
    emit('update:step', value)
    return api
  }
  function getStepMode() {
    return stepMode.value
  }
  function setStepMode(value: Ui5StepInputProps['stepMode']) {
    if ((value !== 'AdditionAndSubtraction' && value !== 'Multiple') || value === stepMode.value)
      return api
    stepMode.value = value
    emit('update:stepMode', value)
    return api
  }
  function getLargerStep() {
    return largerStep.value
  }
  function setLargerStep(value: number) {
    if (!Number.isFinite(value) || value <= 0 || value === largerStep.value)
      return api
    largerStep.value = value
    emit('update:largerStep', value)
    return api
  }
  function getDisplayValuePrecision() {
    return validPrecision(displayValuePrecision.value)
  }
  function setDisplayValuePrecision(value: number) {
    if (!Number.isInteger(value) || value < 0 || value > 20 || value === displayValuePrecision.value)
      return api
    displayValuePrecision.value = value
    emit('update:displayValuePrecision', value)
    return api
  }
  function increment(multiplier = 1) {
    stepValue(Math.abs(multiplier))
    return api
  }
  function decrement(multiplier = 1) {
    stepValue(-Math.abs(multiplier))
    return api
  }

  api = {
    ...overridableAccessors,
    getId,
    getMetadata,
    getDomRef,
    getFocusDomRef,
    getIdForLabel,
    getAccessibilityInfo,
    focus,
    getValue,
    setValue,
    getMin,
    setMin,
    getMax,
    setMax,
    getStep,
    setStep,
    getStepMode,
    setStepMode,
    getLargerStep,
    setLargerStep,
    getDisplayValuePrecision,
    setDisplayValuePrecision,
    increment,
    decrement,
  }

  onMounted(async () => {
    await nextTick()
    if (numericInput || !inputRef.value)
      return
    decrementIcon.value = inputRef.value.addBeginIcon({
      id: `${controlId.value}-decrementBtn`,
      src: 'sap-icon://less',
      noTabStop: true,
      decorative: true,
      alt: messages.value.decrease,
      tooltip: messages.value.decrease,
      useIconTooltip: false,
      visible: state.editable,
      enabled: canDecrement.value,
      press: () => stepValue(-1),
    })
    incrementIcon.value = inputRef.value.addEndIcon({
      id: `${controlId.value}-incrementBtn`,
      src: 'sap-icon://add',
      noTabStop: true,
      decorative: true,
      alt: messages.value.increase,
      tooltip: messages.value.increase,
      useIconTooltip: false,
      visible: state.editable,
      enabled: canIncrement.value,
      press: () => stepValue(1),
    })
    // StepInput#_create*Button: keep the icons out of the tab chain but focusable as activeElement.
    decrementIcon.value.setDomTabIndex(-1)
    incrementIcon.value.setDomTabIndex(-1)
    syncIconDisabledClass(decrementIcon.value, !canDecrement.value)
    syncIconDisabledClass(incrementIcon.value, !canIncrement.value)
  })
  onBeforeUnmount(() => {
    decrementIcon.value?.destroy()
    incrementIcon.value?.destroy()
  })

  function NumericField() {
    return h('div', {
      id: controlId.value,
      ref: domRef,
      class: [rootClass, `${rootClass}-CTX`, {
        [`${rootClass}ReadOnly`]: !state.enabled,
        [`${rootClass}NotEditable`]: !state.editable,
        [`${rootClass}${state.valueState}`]: state.valueState === 'Error' || state.valueState === 'Warning',
      }],
      style: rootStyle.value,
      title: props.tooltip || undefined,
      onKeydownCapture: onKeydown,
      onWheel,
    }, [h(Ui5Input, {
      'id': `${controlId.value}-input`,
      'ref': inputRef,
      'modelValue': formattedValue.value,
      'type': 'Text',
      'width': '100%',
      'name': state.name ?? undefined,
      'placeholder': state.placeholder ?? undefined,
      'required': state.required,
      'enabled': state.enabled,
      'editable': state.editable,
      'valueState': state.valueState,
      'valueStateText': state.valueStateText ?? undefined,
      'textAlign': state.textAlign,
      'description': state.description ?? undefined,
      'fieldWidth': state.fieldWidth,
      'ariaLabel': props.ariaLabel || undefined,
      'ariaLabelledBy': inputLabelledBy.value,
      'ariaDescribedBy': props.ariaDescribedBy,
      'tooltip': props.tooltip,
      'autocomplete': false,
      'containerRole': null,
      'inputRole': 'spinbutton',
      'innerAttributes': spinbuttonAttributes.value,
      'onUpdate:modelValue': onInput,
      onChange,
    })])
  }

  return { api, NumericField }
}
