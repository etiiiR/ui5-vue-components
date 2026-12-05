<script setup lang="ts">
import type { Ui5TimePickerViewTime } from './ui5TimePickerViews'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, onBeforeUnmount, reactive, ref, useId, watch } from 'vue'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5TimePickerMessage } from './ui5TimePickerMessages'
import { ui5FormatTimeByPattern, ui5FormatTimePickerViewValue, ui5ParseTimeByPattern, ui5ParseTimePickerViewValue, ui5TimePickerDayPeriods, ui5TimePickerFormatFlags, ui5TimePickerFrom12Hour, ui5TimePickerTo12Hour } from './ui5TimePickerViews'
import { ui5TimePickerViewsMessages } from './ui5TimePickerViewsMessages'

/**
 * sap.m.TimePickerInputs (SAPUI5 1.153, the numeric input view of the TimePicker popup): labelled number inputs
 * `{id}-inputH/M/S` for hours, minutes and (with seconds in the format) seconds, the AM/PM SegmentedButton `{id}-format`
 * and the Now button in `.sapMTPSecondRow`. `value` is `HH:mm[:ss]` (24 hours, `24:00:00` with `support2400`) unless a
 * `valueFormat` is given. Keyboard like TimePickerInputs#onkeydown: digits fill the active input through a buffer (1s
 * cooldown) and move on after two digits or when no further digit fits, `:` moves to the next input, Arrow Up / Down
 * step by minutesStep / secondsStep within the bounds, A / P set the period, Enter emits `ok`; other keys are blocked.
 * Hours 24 (support2400) disable minutes and seconds at 00 and restore them when leaving 24 (_handleHoursChange).
 * `inlineActions` renders the `.sapMTPNumericActionRow` OK / Cancel buttons of the numeric popover.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  value?: string
  showSeconds?: boolean
  /** The 12-hour face: hours 1 to 12 and the AM / PM switch (`value` stays `HH:mm[:ss]`, 24 hours). */
  hours12?: boolean
  /** A display format pattern (`HH:mm:ss`, `hh:mm a`, `kk:mm`, ...): the hours input bounds, zero padding, the 12-hour face and the seconds. */
  displayFormat?: string
  /** sap.m.TimePicker#valueFormat: the pattern of `value` (default the 24-hour `HH:mm[:ss]`). */
  valueFormat?: string
  /** TimePickerInputs#localeId: the locale of the AM/PM texts and the Now tooltip (default: the app locale). */
  localeId?: string
  support2400?: boolean
  minutesStep?: number
  secondsStep?: number
  showCurrentTimeButton?: boolean
  /** TimePickerInputs#_bInlineActions: OK / Cancel inside the view (the numeric popover has no footer). */
  inlineActions?: boolean
}>(), { id: undefined, value: '00:00:00', showSeconds: undefined, hours12: undefined, displayFormat: undefined, valueFormat: undefined, localeId: undefined, support2400: false, minutesStep: 1, secondsStep: 1, showCurrentTimeButton: false, inlineActions: false })
const emit = defineEmits<{ 'update:value': [value: string], 'change': [event: { value: string }], 'ok': [], 'cancel': [] }>()

type Part = keyof Ui5TimePickerViewTime
const messages = useUi5Messages(ui5TimePickerViewsMessages)
const localeLanguage = useUi5LocaleLanguage()
const effectiveLocale = computed(() => props.localeId || localeLanguage.value)
const dayPeriods = computed(() => ui5TimePickerDayPeriods(effectiveLocale.value))
const nowText = computed(() => getUi5TimePickerMessage(effectiveLocale.value, 'TIMEPICKER_TOOLTIP_NOW'))
const okText = computed(() => getUi5TimePickerMessage(effectiveLocale.value, 'TIMEPICKER_SET'))
const cancelText = computed(() => getUi5TimePickerMessage(effectiveLocale.value, 'TIMEPICKER_CANCEL'))
const flags = computed(() => ui5TimePickerFormatFlags(props.displayFormat))
const use12 = computed(() => props.hours12 ?? flags.value.hours12)
const withSeconds = computed(() => props.showSeconds ?? (props.displayFormat ? flags.value.showSeconds : true))
/** The pattern without quoted literals, to find the hour / minute / second tokens. */
const formatTokens = computed(() => (props.displayFormat ?? '').replace(/'[^']*'/g, ''))
/** The hour token of the display format (HH, H, hh, h, kk, k, KK, K); `hours12` overrides it. */
const hourToken = computed(() => {
  const token = /([HK])\1?/i.exec(formatTokens.value)?.[0]
  if (props.hours12 !== undefined)
    return props.hours12 ? (token && /[hK]/.test(token) ? token : 'hh') : (token && /[Hk]/.test(token) ? token : 'HH')
  return token ?? (use12.value ? 'hh' : 'HH')
})
const isHourToken24 = computed(() => hourToken.value[0] === 'H')
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-time-picker-inputs-${generatedId}`)

function bounds(part: Part) {
  if (part !== 'hour')
    return { min: 0, max: 59 }
  switch (hourToken.value[0]) {
    case 'h': return { min: 1, max: 12 }
    case 'K': return { min: 0, max: 11 }
    case 'k': return { min: 1, max: 24 }
    default: return { min: 0, max: props.support2400 ? 24 : 23 }
  }
}
function prependZero(part: Part) {
  if (part === 'hour')
    return hourToken.value.length === 2
  if (!props.displayFormat)
    return true
  return part === 'minute' ? /mm/.test(formatTokens.value) : /ss/.test(formatTokens.value)
}
function step(part: Part) {
  return part === 'minute' ? Math.max(1, props.minutesStep) : part === 'second' ? Math.max(1, props.secondsStep) : 1
}
/** TimePickerInputs#_formatNumberToString without localized digits: the number inputs take ASCII digits. */
function formatPart(part: Part, value: number) {
  return prependZero(part) ? String(value).padStart(2, '0') : String(value)
}

const fields = computed(() => [
  { part: 'hour' as const, key: 'H', label: messages.value.hours, title: messages.value.enterHours },
  { part: 'minute' as const, key: 'M', label: messages.value.minutesShort, title: messages.value.enterMinutes },
  ...(withSeconds.value ? [{ part: 'second' as const, key: 'S', label: messages.value.secondsShort, title: messages.value.enterSeconds }] : []),
])

/** The parsed `value` (hour 24 for the end of the day with support2400). */
const time = computed(() => (props.valueFormat ? ui5ParseTimeByPattern(props.value, props.valueFormat, dayPeriods.value) : null) ?? ui5ParseTimePickerViewValue(props.value, props.support2400))
const pm = ref(false)
const texts = reactive<Record<Part, string>>({ hour: '', minute: '', second: '' })
/** _handleHoursChange: minutes / seconds disabled at hour 24; their values before are restored when leaving 24. */
const lowerDisabled = ref(false)
let savedLower = { minute: '00', second: '00' }
let lastEmitted: string | undefined

function syncFromValue() {
  const current = time.value
  const endOfDay = current.hour === 24
  pm.value = !endOfDay && current.hour >= 12
  const token = hourToken.value[0]
  const hour = endOfDay
    ? (token === 'h' ? 12 : token === 'K' ? 0 : 24)
    : token === 'h' ? ui5TimePickerTo12Hour(current.hour).hour : token === 'K' ? current.hour % 12 : token === 'k' && current.hour === 0 ? 24 : current.hour
  texts.hour = formatPart('hour', hour)
  texts.minute = formatPart('minute', endOfDay ? 0 : current.minute)
  texts.second = formatPart('second', endOfDay ? 0 : current.second)
  lowerDisabled.value = endOfDay && isHourToken24.value
  savedLower = lowerDisabled.value ? { minute: formatPart('minute', 0), second: formatPart('second', 0) } : { minute: texts.minute, second: texts.second }
}
watch([() => props.value, () => props.valueFormat, hourToken, () => props.support2400], () => {
  if (props.value !== lastEmitted)
    syncFromValue()
}, { immediate: true })

function clampPart(part: Part, value: number) {
  const { min, max } = bounds(part)
  return Math.max(min, Math.min(max, value))
}
/** getTimeValues: the 24-hour time of the inputs (null while an input is empty or not a number). */
function inputTime(): Ui5TimePickerViewTime | null {
  const [hour, minute, second] = (['hour', 'minute', 'second'] as const).map(part => Number.parseInt(texts[part], 10))
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || (withSeconds.value && !Number.isFinite(second)))
    return null
  const h = clampPart('hour', hour!)
  const token = hourToken.value[0]
  if (token === 'H' && h === 24)
    return { hour: 24, minute: 0, second: 0 }
  const hour24 = token === 'h' ? ui5TimePickerFrom12Hour(h, pm.value) : token === 'K' ? h + (pm.value ? 12 : 0) : token === 'k' && h === 24 ? 0 : h
  return { hour: hour24, minute: clampPart('minute', minute!), second: withSeconds.value ? clampPart('second', second!) : 0 }
}
function formatValue(next: Ui5TimePickerViewTime) {
  if (props.valueFormat)
    return ui5FormatTimeByPattern(next, props.valueFormat, dayPeriods.value)
  return next.hour === 24 ? (withSeconds.value ? '24:00:00' : '24:00') : ui5FormatTimePickerViewValue(next, withSeconds.value)
}
/** fireChange: publishes the time of the inputs. */
function fireChange() {
  const next = inputTime()
  if (!next)
    return
  const value = formatValue(next)
  lastEmitted = value
  emit('update:value', value)
  emit('change', { value })
}

const container = ref<HTMLElement | null>(null)
const focusedPart = ref<Part | null>(null)
let lastActivePart: Part = 'hour'
let buffer = ''
let cooldown: ReturnType<typeof setTimeout> | undefined
function inputOf(part: Part) {
  return container.value?.querySelector<HTMLInputElement>(`#${CSS.escape(controlId.value)}-input${part === 'hour' ? 'H' : part === 'minute' ? 'M' : 'S'}-inner`) ?? null
}
function isEnabled(part: Part) {
  return part === 'hour' || !lowerDisabled.value
}
function focusPart(part: Part) {
  const input = inputOf(part)
  input?.focus()
  input?.select()
}
/** _switchNextInput: the next enabled input (wrapping around only for `:`). */
function switchNextInput(wrapAround = false) {
  const parts = fields.value.map(field => field.part)
  const start = parts.indexOf(focusedPart.value ?? lastActivePart)
  let index = start
  for (let guard = 0; guard < parts.length; guard++) {
    index++
    if (index >= parts.length)
      index = wrapAround ? 0 : parts.length - 1
    if (isEnabled(parts[index]!) || index === start || (!wrapAround && index >= parts.length - 1))
      break
  }
  if (index !== start && isEnabled(parts[index]!))
    focusPart(parts[index]!)
}
function resetCooldown(startNew: boolean) {
  if (cooldown)
    clearTimeout(cooldown)
  cooldown = undefined
  if (!startNew)
    return
  cooldown = setTimeout(() => {
    buffer = ''
    cooldown = undefined
    if (focusedPart.value)
      inputOf(focusedPart.value)?.select()
  }, 1000)
}
onBeforeUnmount(() => resetCooldown(false))
/** _handleHoursChange: returns true when the hours became 24. */
function handleHoursChange(value: string) {
  if (!props.support2400 || !isHourToken24.value)
    return false
  if (Number.parseInt(value, 10) === 24) {
    if (!lowerDisabled.value) {
      savedLower = { minute: texts.minute, second: texts.second }
      lowerDisabled.value = true
      texts.minute = formatPart('minute', 0)
      texts.second = formatPart('second', 0)
    }
    focusPart('hour')
    return true
  }
  if (lowerDisabled.value) {
    lowerDisabled.value = false
    texts.minute = savedLower.minute
    texts.second = savedLower.second
  }
  focusPart('hour')
  return false
}
function setPeriod(nextPm: boolean) {
  pm.value = nextPm
  fireChange()
}
/** _keyboardUpdateInput: steps by the part step and stops at the bounds. */
function keyboardUpdateInput(part: Part, direction: 1 | -1) {
  const current = Number.parseInt(texts[part], 10)
  const { min, max } = bounds(part)
  const next = Math.max(min, Math.min(max, (Number.isFinite(current) ? current : min) + direction * step(part)))
  texts[part] = formatPart(part, next)
}
function enterDigit(part: Part, digit: string) {
  const candidate = buffer + digit
  resetCooldown(true)
  if (Number.parseInt(candidate, 10) > bounds(part).max) {
    if (buffer) {
      texts[part] = formatPart(part, Number.parseInt(buffer, 10))
      if (part === 'hour')
        handleHoursChange(texts[part])
    }
    switchNextInput()
    const next = focusedPart.value
    buffer = digit
    if (next && next !== part) {
      texts[next] = formatPart(next, Number.parseInt(digit, 10))
      resetCooldown(true)
    }
    return
  }
  buffer = candidate
  texts[part] = formatPart(part, Number.parseInt(buffer, 10))
  if (buffer.length === 2 || Number.parseInt(`${buffer}0`, 10) > bounds(part).max) {
    resetCooldown(buffer.length !== 2)
    const is24 = part === 'hour' && handleHoursChange(buffer)
    buffer = ''
    if (!is24)
      switchNextInput()
  }
}
/** TimePickerInputs#onkeydown on the container. */
function onKeydown(event: KeyboardEvent) {
  const part = focusedPart.value
  if (event.key === ':') {
    event.preventDefault()
    buffer = ''
    resetCooldown(true)
    switchNextInput(true)
    return
  }
  if (event.key === 'Enter') {
    event.preventDefault()
    emit('ok')
    return
  }
  if (event.key.toLowerCase() === 'a' || event.key.toLowerCase() === 'p') {
    event.preventDefault()
    if (use12.value)
      setPeriod(event.key.toLowerCase() === 'p')
    return
  }
  if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && !event.altKey && !event.metaKey) {
    event.preventDefault()
    if (part && isEnabled(part)) {
      keyboardUpdateInput(part, event.key === 'ArrowUp' ? 1 : -1)
      if (part === 'hour')
        handleHoursChange(texts.hour)
      fireChange()
    }
    return
  }
  if (part && /^\d$/.test(event.key)) {
    event.preventDefault()
    enterDigit(part, event.key)
    fireChange()
    return
  }
  if (!['ArrowLeft', 'ArrowRight', 'Backspace', 'Delete', 'Tab'].includes(event.key)) {
    if (event.target instanceof HTMLInputElement)
      event.preventDefault()
    return
  }
  if (event.key === 'Backspace' || event.key === 'Delete')
    fireChange()
}
/** liveChange: typed text is kept (and becomes the keyboard buffer); after two digits the focus moves on. */
function onInput(part: Part, event: Event) {
  const input = event.target as HTMLInputElement
  texts[part] = input.value
  buffer = input.value
  if (part === 'hour')
    handleHoursChange(input.value)
  fireChange()
  if (input.value.replace(/\D/g, '').length >= 2 && !(part === 'hour' && lowerDisabled.value)) {
    buffer = ''
    focusedPart.value = part
    switchNextInput()
  }
}
function onFocusin(part: Part) {
  focusedPart.value = part
  inputOf(part)?.select()
}
/** onfocusout: an empty input becomes 00, hour 0 of the 12-hour face becomes 12. */
function onFocusout(part: Part) {
  let changed = false
  if (texts[part] === '') {
    texts[part] = '00'
    changed = true
  }
  if (part === 'hour' && hourToken.value[0] === 'h' && Number.parseInt(texts.hour, 10) === 0) {
    texts.hour = '12'
    changed = true
  }
  if (changed)
    fireChange()
  lastActivePart = part
  focusedPart.value = null
}
/** _clickHandler: a click into the view focuses the active (or last active) input, but not over the AM/PM switch. */
function onClick(event: MouseEvent) {
  if ((event.target as Element | null)?.closest('input, button, .sapMSegBBtn'))
    return
  focusPart(focusedPart.value ?? lastActivePart)
}
function setCurrentTime() {
  const now = new Date()
  lastEmitted = undefined
  const next = { hour: now.getHours(), minute: now.getMinutes() - (now.getMinutes() % step('minute')), second: now.getSeconds() - (now.getSeconds() % step('second')) }
  const value = formatValue(next)
  emit('update:value', value)
  emit('change', { value })
  if (value === props.value)
    syncFromValue()
}
const periodPm = computed(() => pm.value)

defineExpose({
  /** The first input gets the focus with its text selected (TimePicker afterOpen). */
  focus: () => focusPart(fields.value[0]!.part),
  getTimeValues: inputTime,
})
</script>

<template>
  <div :id="controlId" ref="container" v-bind="$attrs" role="application" :aria-roledescription="messages.timeSelector" class="sapMTPInputsContainer" :class="{ sapMTPHasInlineActions: inlineActions }" @keydown="onKeydown" @click="onClick">
    <template v-for="(field, index) in fields" :key="field.part">
      <span v-if="index > 0" aria-hidden="true" class="sapMTPInputsSeparator">:</span>
      <div class="sapMTPInputWrapper">
        <label :id="`${controlId}-label${field.key}`" :for="`${controlId}-input${field.key}-inner`" class="sapMLabel sapMLabelShowColon sapMLabelMaxWidth" style="text-align: left;">
          <div class="sapMLabelInner" style="justify-content: flex-start;">
            <span :id="`${controlId}-label${field.key}-text`" class="sapMLabelTextWrapper"><bdi :id="`${controlId}-label${field.key}-bdi`" class="sapUiSelectable">{{ field.label }}</bdi></span>
            <span data-colon=":" aria-hidden="true" class="sapMLabelColonAndRequired" />
          </div>
        </label>
        <div :id="`${controlId}-input${field.key}`" :title="field.title" class="sapMInputBase sapMInputBaseHeightMargin sapMInput" :class="{ sapMFocus: focusedPart === field.part, sapMInputBaseDisabled: !isEnabled(field.part) }" style="width: 2.875rem;">
          <div :id="`${controlId}-input${field.key}-content`" class="sapMInputBaseContentWrapper" :class="{ sapMInputBaseDisabledWrapper: !isEnabled(field.part) }" style="width: 100%;">
            <input
              :id="`${controlId}-input${field.key}-inner`" :value="texts[field.part]" :disabled="!isEnabled(field.part)" :aria-labelledby="`${controlId}-label${field.key} ${controlId}-text${field.key}`"
              type="number" step="any" autocomplete="off" pattern="[0-9]*" inputmode="numeric" class="sapMInputBaseInner" style="text-align: center;"
              @input="onInput(field.part, $event)" @focus="onFocusin(field.part)" @blur="onFocusout(field.part)"
            >
          </div>
        </div>
        <span :id="`${controlId}-text${field.key}`" class="sapUiInvisibleText" aria-hidden="true">{{ field.title }}</span>
      </div>
    </template>
    <div class="sapMTPSecondRow">
      <ul v-if="use12" :id="`${controlId}-format`" :title="messages.hourRange" role="listbox" aria-multiselectable="false" aria-orientation="horizontal" class="sapMSegB sapMSegBEqualSized sapMSegBFit" tabindex="-1">
        <li v-for="(period, index) in dayPeriods" :key="index" :tabindex="(index === 1) === periodPm ? 0 : -1" role="option" :aria-posinset="index + 1" aria-setsize="2" :aria-selected="(index === 1) === periodPm" class="sapMSegBBtn sapMSegBBtnFocusable" :class="{ sapMSegBBtnSel: (index === 1) === periodPm }" @click="setPeriod(index === 1)">
          <div class="sapMSegBBtnInnerWrapper">
            <div class="sapMSegBBtnInner">
              {{ period }}
            </div>
          </div>
        </li>
      </ul>
      <button v-if="showCurrentTimeButton" :id="`${controlId}-now`" class="sapMBtnBase sapMBtn sapMTPNow" type="button" :aria-label="nowText" :title="nowText" @click="setCurrentTime">
        <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnIconFirst sapMBtnTransparent">
          <span class="sapUiIcon sapMBtnIcon sapMIcon" :data-sap-ui-icon-content="sapIconRegistry.present?.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
        </span>
      </button>
      <span v-else :id="`sap-ui-invisible-${controlId}-now`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
    </div>
    <div v-if="inlineActions" class="sapMTPNumericActionRow">
      <button class="sapMBtnBase sapMBtn" type="button" @click="emit('ok')">
        <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnText sapMBtnEmphasized"><span class="sapMBtnContent">{{ okText }}</span></span>
      </button>
      <button class="sapMBtnBase sapMBtn" type="button" @click="emit('cancel')">
        <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnText sapMBtnDefault"><span class="sapMBtnContent">{{ cancelText }}</span></span>
      </button>
    </div>
  </div>
</template>
