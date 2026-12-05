<script setup lang="ts">
import type { Ui5DateTimeParts } from '../ui5DateTimePicker'
import { computed, nextTick, ref } from 'vue'
import { getUi5DateTimeTimePattern } from '../ui5DateTimeFormat'
import Ui5Input from '../Ui5Input.vue'
import { getUi5TimePickerMessage } from '../ui5TimePickerMessages'

const props = withDefaults(defineProps<{
  id: string
  modelValue: Ui5DateTimeParts
  format: string
  locale: string
  minutesStep?: number
  secondsStep?: number
  showCurrentTimeButton?: boolean
  mode?: 'clock' | 'inputs'
}>(), {
  minutesStep: 1,
  secondsStep: 1,
  showCurrentTimeButton: false,
  mode: 'clock',
})
const emit = defineEmits<{
  'update:modelValue': [value: Ui5DateTimeParts]
}>()

type ClockKind = 'hour' | 'minute' | 'second'
const activeClock = ref<ClockKind>('hour')
const pattern = computed(() => getUi5DateTimeTimePattern(props.format, props.locale))
const hourToken = computed(() => pattern.value.match(/H{1,2}|k{1,2}|K{1,2}|h{1,2}/)?.[0] ?? 'H')
const twelveHour = computed(() => /^[hK]/.test(hourToken.value))
const hasHours = computed(() => /[HK]/i.test(pattern.value))
const hasMinutes = computed(() => /m/.test(pattern.value))
const hasSeconds = computed(() => /s/.test(pattern.value))
const hasAmPm = computed(() => /[aBb]/.test(pattern.value) && twelveHour.value)
const fields = computed<ClockKind[]>(() => [
  ...(hasHours.value ? ['hour' as const] : []),
  ...(hasMinutes.value ? ['minute' as const] : []),
  ...(hasSeconds.value ? ['second' as const] : []),
])
const messages = computed(() => ({
  hours: getUi5TimePickerMessage(props.locale, 'TIMEPICKER_LBL_HOURS'),
  minutes: getUi5TimePickerMessage(props.locale, 'TIMEPICKER_LBL_MINUTES'),
  seconds: getUi5TimePickerMessage(props.locale, 'TIMEPICKER_LBL_SECONDS'),
  ampm: getUi5TimePickerMessage(props.locale, 'TIMEPICKER_LBL_AMPM'),
  now: getUi5TimePickerMessage(props.locale, 'TIMEPICKER_TOOLTIP_NOW'),
}))
const dayPeriods = computed(() => {
  const formatter = new Intl.DateTimeFormat(props.locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' })
  const period = (hour: number) => formatter.formatToParts(new Date(Date.UTC(2020, 0, 1, hour))).find(part => part.type === 'dayPeriod')?.value ?? ''
  return { am: period(1), pm: period(13) }
})

function formatNumber(value: number, pad: boolean) {
  return new Intl.NumberFormat(props.locale, { useGrouping: false, minimumIntegerDigits: pad ? 2 : 1 }).format(value)
}

function displayHour(hour = props.modelValue.hour) {
  if (!twelveHour.value)
    return hourToken.value.startsWith('k') ? hour || 24 : hour
  return hour % 12 || 12
}

function setPart(part: ClockKind, rawValue: number) {
  const next = { ...props.modelValue }
  if (part === 'hour') {
    const display = Math.max(twelveHour.value ? 1 : 0, Math.min(twelveHour.value ? 12 : 23, rawValue))
    next.hour = twelveHour.value
      ? (display % 12) + (props.modelValue.hour >= 12 ? 12 : 0)
      : display % 24
  }
  else if (part === 'minute') {
    next.minute = Math.max(0, Math.min(59, rawValue))
  }
  else {
    next.second = Math.max(0, Math.min(59, rawValue))
  }
  emit('update:modelValue', next)
}

function step(part: ClockKind, amount: number) {
  const stepSize = part === 'minute' ? props.minutesStep : part === 'second' ? props.secondsStep : 1
  const maximum = part === 'hour' ? (twelveHour.value ? 12 : 24) : 60
  const current = part === 'hour' ? displayHour() : props.modelValue[part]
  const next = (current + amount * stepSize + maximum) % maximum
  setPart(part, part === 'hour' && twelveHour.value && next === 0 ? 12 : next)
}

function selectHourPeriod(period: 'am' | 'pm') {
  const hour = props.modelValue.hour % 12 + (period === 'pm' ? 12 : 0)
  emit('update:modelValue', { ...props.modelValue, hour })
}

function setNow() {
  const now = new Date()
  emit('update:modelValue', { hour: now.getHours(), minute: now.getMinutes(), second: now.getSeconds() })
}

function fieldValue(part: ClockKind) {
  return String(props.modelValue[part])
}

function setInputPart(part: ClockKind, value: string) {
  const parsed = Number(value)
  if (Number.isInteger(parsed))
    setPart(part, parsed)
}

function labelFor(part: ClockKind) {
  return messages.value[`${part}s` as 'hours' | 'minutes' | 'seconds']
}

function clockValues(part: ClockKind) {
  const isHour = part === 'hour'
  const displayStep = isHour && twelveHour.value ? 1 : isHour ? 2 : 5
  const itemCount = isHour && twelveHour.value ? 12 : isHour ? 24 : 60
  const visualItems = isHour && twelveHour.value ? 60 : itemCount
  const angleStep = isHour && twelveHour.value ? 6 : 360 / itemCount
  const multiplier = visualItems / itemCount
  const values = Array.from({ length: itemCount - 1 }, (_, index) => index + 1).filter(value => value % displayStep === 0)
  values.push(0)
  const selected = isHour ? displayHour() : props.modelValue[part]
  const selectedAngle = isHour && twelveHour.value ? selected * 30 : selected * angleStep
  return Array.from({ length: visualItems }, (_, zeroIndex) => {
    const index = zeroIndex + 1
    const isLabel = index % (displayStep * multiplier) === 0
    const valueIndex = Math.floor(index / (displayStep * multiplier)) - 1
    return {
      angle: index * angleStep,
      selectedAngle,
      isLabel,
      number: values[valueIndex] ?? 0,
      selected,
    }
  })
}

function selectedAngle(part: ClockKind) {
  const value = part === 'hour' ? displayHour() : props.modelValue[part]
  return part === 'hour' && twelveHour.value ? value * 30 : value * (part === 'hour' ? 15 : 6)
}

function selectByPointer(event: PointerEvent, part: ClockKind) {
  if (event.button !== 0)
    return
  const dial = event.currentTarget as HTMLElement
  const rect = dial.getBoundingClientRect()
  const x = event.clientX - rect.left - rect.width / 2
  const y = rect.height / 2 - (event.clientY - rect.top)
  const angle = (Math.atan2(x, y) * 180 / Math.PI + 360) % 360
  if (part === 'hour') {
    const stepAngle = twelveHour.value ? 30 : 15
    const value = Math.round(angle / stepAngle) % (twelveHour.value ? 12 : 24)
    setPart(part, value || (twelveHour.value ? 12 : 0))
  }
  else {
    const max = 60
    const increment = part === 'minute' ? props.minutesStep : props.secondsStep
    const raw = Math.round(angle / 6) % max
    setPart(part, Math.round(raw / increment) * increment % max)
  }
  activeClock.value = part
}

function onClockKeydown(event: KeyboardEvent, part: ClockKind) {
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    step(part, event.key === 'ArrowUp' || event.key === 'PageUp' ? 1 : -1)
  }
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    const current = fields.value.indexOf(part)
    const next = fields.value[Math.max(0, Math.min(fields.value.length - 1, current + (event.key === 'ArrowRight' ? 1 : -1)))]
    if (next) {
      activeClock.value = next
      nextTick(() => document.getElementById(`${props.id}-button-${next}`)?.focus())
    }
  }
}

function partRange(part: ClockKind) {
  if (part === 'hour')
    return twelveHour.value ? [1, 12] : hourToken.value.startsWith('k') ? [1, 24] : [0, 23]
  return [0, 59]
}
</script>

<template>
  <div v-if="mode === 'clock'" :id="id" class="sapMTPClocksContainer">
    <div class="sapMTPCButtons" dir="ltr">
      <template v-for="(part, index) in fields" :key="part">
        <div
          :id="`${id}-button-${part}`"
          class="sapMBtnBase sapMBtn sapMBtnText sapMBtnTransparent sapMTPCSpinButton"
          :class="{ sapMToggleBtnPressed: activeClock === part }"
          role="spinbutton"
          :aria-label="labelFor(part)"
          :aria-valuemin="partRange(part)[0]"
          :aria-valuemax="partRange(part)[1]"
          :aria-valuenow="part === 'hour' ? displayHour() : modelValue[part]"
          :aria-valuetext="`${formatNumber(part === 'hour' ? displayHour() : modelValue[part], part === 'hour' ? hourToken.length === 2 : pattern.includes(part === 'minute' ? 'mm' : 'ss'))} ${labelFor(part)}`"
          tabindex="0"
          @click="activeClock = part"
          @keydown="onClockKeydown($event, part)"
        >
          <span class="sapMBtnInner sapMFocusable"><span :id="`${id}-button-${part}-content`" class="sapMBtnContent">{{ formatNumber(part === 'hour' ? displayHour() : modelValue[part], part === 'hour' ? hourToken.length === 2 : pattern.includes(part === 'minute' ? 'mm' : 'ss')) }}</span></span>
          <span class="sapUiInvisibleText">{{ labelFor(part) }}</span>
        </div>
        <span v-if="index < fields.length - 1" aria-hidden="true">:</span>
      </template>
      <div v-if="hasAmPm" class="sapMSegB sapMSegBIcons sapMSegBBtnFocusable" role="group" :aria-label="messages.ampm">
        <button type="button" class="sapMSegBBtn" :class="{ sapMSegBBtnSel: modelValue.hour < 12 }" :aria-pressed="modelValue.hour < 12" @click="selectHourPeriod('am')">
          <span class="sapMSegBBtnInner">{{ dayPeriods.am }}</span>
        </button>
        <button type="button" class="sapMSegBBtn" :class="{ sapMSegBBtnSel: modelValue.hour >= 12 }" :aria-pressed="modelValue.hour >= 12" @click="selectHourPeriod('pm')">
          <span class="sapMSegBBtnInner">{{ dayPeriods.pm }}</span>
        </button>
      </div>
      <button v-if="showCurrentTimeButton" type="button" class="sapMBtnBase sapMBtn sapMBtnText sapMBtnTransparent sapMTPNowButton" :title="messages.now" @click="setNow">
        <span class="sapMBtnInner"><span class="sapMBtnContent">{{ messages.now }}</span></span>
      </button>
    </div>
    <div class="sapMTPCClocks" role="img" :aria-label="fields.map(labelFor).join(', ')">
      <div
        v-for="part in fields"
        :key="part"
        class="sapMTPClock"
        :class="{ sapMTPCActive: activeClock === part, sapMTPCFadeIn: activeClock === part, sapMTPCSkipAnimation: part === fields[0] }"
        aria-hidden="true"
      >
        <div class="sapMTPCDial" :data-label="labelFor(part)" />
        <div class="sapMTPCItems">
          <div v-for="item in clockValues(part)" :key="item.angle" class="sapMTPCItem" :class="`sapMTPCDeg${item.angle}`">
            <span v-if="item.isLabel" class="sapMTPCDot" />
            <span v-if="item.isLabel" class="sapMTPCNumber">{{ formatNumber(item.number, part === 'hour' ? hourToken.length === 2 : pattern.includes(part === 'minute' ? 'mm' : 'ss')) }}</span>
            <span v-else class="sapMTPCMidDot" />
          </div>
        </div>
        <div class="sapMTPCSelectedItem sapMTPCItem" :class="`sapMTPCDeg${selectedAngle(part) || 360}`">
          <div class="sapMTPCMarker" />
          <div :id="`${id}-clock-${part}-selected`" class="sapMTPCNumber sapMTPCSelected">
            {{ formatNumber(part === 'hour' ? displayHour() : modelValue[part], part === 'hour' ? hourToken.length === 2 : pattern.includes(part === 'minute' ? 'mm' : 'ss')) }}
          </div>
        </div>
        <div class="sapMTPClockCover" @pointerdown="selectByPointer($event, part)" />
      </div>
    </div>
  </div>

  <div v-else :id="id" class="sapMTPInputsContainer sapMDTPTimeZoomInputs" role="application" :aria-roledescription="getUi5TimePickerMessage(locale, 'TIMEPICKER_TOGGLE_INPUT_VIEW_DESC')">
    <template v-for="(part, index) in fields" :key="part">
      <div class="sapMTPInputWrapper">
        <label class="sapMLabel" :for="`${id}-input-${part}-inner`">{{ labelFor(part) }}</label>
        <Ui5Input :id="`${id}-input-${part}`" type="Number" width="4rem" :model-value="fieldValue(part)" :aria-label="labelFor(part)" @update:model-value="setInputPart(part, $event)" />
      </div>
      <span v-if="index < fields.length - 1" class="sapMTPInputsSeparator" aria-hidden="true">:</span>
    </template>
    <div class="sapMTPSecondRow">
      <div v-if="hasAmPm" class="sapMSegB" role="group" :aria-label="messages.ampm">
        <button type="button" class="sapMSegBBtn" :class="{ sapMSegBBtnSel: modelValue.hour < 12 }" :aria-pressed="modelValue.hour < 12" @click="selectHourPeriod('am')">
          {{ dayPeriods.am }}
        </button>
        <button type="button" class="sapMSegBBtn" :class="{ sapMSegBBtnSel: modelValue.hour >= 12 }" :aria-pressed="modelValue.hour >= 12" @click="selectHourPeriod('pm')">
          {{ dayPeriods.pm }}
        </button>
      </div>
      <button v-if="showCurrentTimeButton" type="button" class="sapMBtnBase sapMBtn sapMBtnText sapMBtnTransparent" :title="messages.now" @click="setNow">
        <span class="sapMBtnInner"><span class="sapMBtnContent">{{ messages.now }}</span></span>
      </button>
    </div>
  </div>
</template>
