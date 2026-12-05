<script setup lang="ts">
import type { Ui5TimePickerClockPart, Ui5TimePickerViewTime } from './ui5TimePickerViews'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5TimePickerMessage } from './ui5TimePickerMessages'
import { ui5FormatTimeByPattern, ui5FormatTimePickerViewValue, ui5ParseTimeByPattern, ui5ParseTimePickerViewValue, ui5TimePickerClockDegrees, ui5TimePickerClockHour12At, ui5TimePickerClockItems, ui5TimePickerClockItems12, ui5TimePickerClockValueAt, ui5TimePickerDayPeriods, ui5TimePickerFormatFlags, ui5TimePickerFrom12Hour, ui5TimePickerSnapToStep, ui5TimePickerStepValue, ui5TimePickerTo12Hour } from './ui5TimePickerViews'
import { ui5TimePickerViewsMessages } from './ui5TimePickerViewsMessages'

/**
 * sap.m.TimePickerClocks (SAPUI5 1.153, the clock view of the TimePicker popup): spinbutton buttons for hours, minutes
 * and (with `showSeconds`) seconds above the clock dial of the active part; a click on the dial sets the value of that
 * part. `value` is `HH:mm[:ss]` (24 hours). The AM/PM period switch of 12-hour formats is not implemented.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  value?: string
  showSeconds?: boolean
  /** The 12-hour face: hours 1 to 12 on a 12-hour dial and the AM / PM switch (`value` stays `HH:mm[:ss]`, 24 hours). */
  hours12?: boolean
  /** A display format pattern (`HH:mm:ss`, `hh:mm a`, ...): it decides the 12-hour face and the seconds unless `hours12` / `showSeconds` are given. */
  displayFormat?: string
  /** sap.m.TimePicker#valueFormat: the pattern of `value` (default the 24-hour `HH:mm[:ss]`). */
  valueFormat?: string
  /** TimePickerClocks#skipAnimation: the first clock is shown without the fade-in animation. */
  skipAnimation?: boolean
  /** TimePickerClocks#minutesStep / #secondsStep: the dial and the arrow keys move in these steps. */
  minutesStep?: number
  secondsStep?: number
  /** TimePickerClocks#support2400: the top hour position is 24 (24:00:00, minutes and seconds 0). */
  support2400?: boolean
  /** TimePickerClocks#showCurrentTimeButton: the `-now` button sets the current time. */
  showCurrentTimeButton?: boolean
  /** TimePickerClocks#localeId: the locale of the AM/PM texts and the Now tooltip (default: the app locale). */
  localeId?: string
}>(), { id: undefined, value: '00:00:00', showSeconds: undefined, hours12: undefined, displayFormat: undefined, valueFormat: undefined, skipAnimation: false, minutesStep: 1, secondsStep: 1, support2400: false, showCurrentTimeButton: false, localeId: undefined })
const emit = defineEmits<{ 'update:value': [value: string], 'change': [event: { value: string }] }>()
const messages = useUi5Messages(ui5TimePickerViewsMessages)
const localeLanguage = useUi5LocaleLanguage()
const effectiveLocale = computed(() => props.localeId || localeLanguage.value)
const dayPeriods = computed(() => ui5TimePickerDayPeriods(effectiveLocale.value))
// SegmentedButton#_updateWidth: without an own width the switch gets the widest rendered button width times the button
// count plus 1px (border compensation), or the sapMSegBFit class when that does not fit its parent.
const periodSwitch = ref<HTMLUListElement | null>(null)
const periodSwitchWidth = ref<string | undefined>()
const periodSwitchFit = ref(false)
function measurePeriodSwitch() {
  const list = periodSwitch.value
  if (!list)
    return
  const items = Array.from(list.children) as HTMLElement[]
  list.style.width = ''
  items.forEach(item => item.style.width = '')
  const widest = Math.max(0, ...items.map(item => item.getBoundingClientRect().width))
  items.forEach(item => item.style.width = '50%')
  const parentWidth = list.parentElement?.clientWidth ?? 0
  periodSwitchFit.value = widest > 0 && parentWidth > 0 && widest * items.length > parentWidth
  periodSwitchWidth.value = widest > 0 && !periodSwitchFit.value ? `${Math.round((widest * items.length + 1) * 10000) / 10000}px` : undefined
}
onMounted(() => void nextTick(measurePeriodSwitch))
function formatValue(next: Ui5TimePickerViewTime) {
  return props.valueFormat ? ui5FormatTimeByPattern(next, props.valueFormat, dayPeriods.value) : ui5FormatTimePickerViewValue(next, withSeconds.value)
}
const flags = computed(() => ui5TimePickerFormatFlags(props.displayFormat))
const use12 = computed(() => props.hours12 ?? flags.value.hours12)
watch([dayPeriods, use12], () => void nextTick(measurePeriodSwitch))
const withSeconds = computed(() => props.showSeconds ?? (props.displayFormat ? flags.value.showSeconds : true))
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-time-picker-clocks-${generatedId}`)
const time = computed(() => {
  if (props.support2400 && /^\s*24\D/.test(props.value))
    return { hour: 24, minute: 0, second: 0 }
  return (props.valueFormat ? ui5ParseTimeByPattern(props.value, props.valueFormat, dayPeriods.value) : null) ?? ui5ParseTimePickerViewValue(props.value, props.support2400)
})
const stepOf = (part: Ui5TimePickerClockPart) => part === 'minute' ? props.minutesStep : part === 'second' ? props.secondsStep : 1
const active = ref<Ui5TimePickerClockPart>('hour')
// The first clock fades in without animation when skipAnimation is set; a switch to another clock animates (TimePickerClocks#_switchClock).
const skipFadeAnimation = ref(props.skipAnimation)
watch(active, () => skipFadeAnimation.value = false)
// TimePickerClocks#_switchClock: the current clock fades out (sapMTPCFadeOut); when its number transition ends the new
// clock fades in. Without a running transition (no animation, tests) the switch happens at once.
const fadingOut = ref<Ui5TimePickerClockPart | null>(null)
let fadeTimer: ReturnType<typeof setTimeout> | undefined
function switchTo(part: Ui5TimePickerClockPart) {
  if (part === active.value || fadingOut.value)
    return
  const key = parts.value.find(entry => entry.part === active.value)?.key
  const number = key ? document.getElementById(`${controlId.value}-clock${key}`)?.querySelector<HTMLElement>('.sapMTPCItems .sapMTPCNumber') : null
  const finish = () => {
    clearTimeout(fadeTimer)
    number?.removeEventListener('transitionend', finish)
    fadingOut.value = null
    active.value = part
  }
  const duration = number ? Number.parseFloat(getComputedStyle(number).transitionDuration) || 0 : 0
  fadingOut.value = active.value
  if (!number || duration <= 0) {
    finish()
    return
  }
  number.addEventListener('transitionend', finish)
  fadeTimer = setTimeout(finish, duration * 1000 + 100)
}
onBeforeUnmount(() => clearTimeout(fadeTimer))
const face = computed(() => ui5TimePickerTo12Hour(time.value.hour))
const parts = computed(() => [
  { part: 'hour' as const, key: 'H', label: messages.value.hours, max: use12.value ? 12 : props.support2400 ? 24 : 23 },
  { part: 'minute' as const, key: 'M', label: messages.value.minutes, max: 59 },
  ...(withSeconds.value ? [{ part: 'second' as const, key: 'S', label: messages.value.seconds, max: 59 }] : []),
])
const clockOrder = computed(() => parts.value)
function setValue(part: Ui5TimePickerClockPart, value: number) {
  const next = { ...time.value, [part]: value }
  // 24:00:00 only exists with zero minutes and seconds.
  if (part === 'hour' && value === 24) {
    next.minute = 0
    next.second = 0
  }
  else if (part !== 'hour' && value !== 0 && next.hour === 24) {
    next.hour = 0
  }
  const formatted = formatValue(next)
  emit('update:value', formatted)
  emit('change', { value: formatted })
}
function pointerValue(part: Ui5TimePickerClockPart, event: MouseEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const angle = (Math.atan2(event.clientX - (rect.left + rect.width / 2), (rect.top + rect.height / 2) - event.clientY) * 180) / Math.PI
  if (part === 'hour' && use12.value)
    return ui5TimePickerFrom12Hour(ui5TimePickerClockHour12At(angle), face.value.pm)
  const value = ui5TimePickerClockValueAt(part, angle)
  if (part === 'hour')
    return props.support2400 && value === 0 ? 24 : value
  return ui5TimePickerSnapToStep(value, stepOf(part), 60)
}
function onCoverClick(part: Ui5TimePickerClockPart, event: MouseEvent) {
  setValue(part, pointerValue(part, event))
}
/** Dragging on the dial follows the pointer; releasing the button ends the drag. */
let dragging = false
function onCoverDown(part: Ui5TimePickerClockPart, event: MouseEvent) {
  dragging = true
  setValue(part, pointerValue(part, event))
}
function onCoverMove(part: Ui5TimePickerClockPart, event: MouseEvent) {
  if (dragging && event.buttons === 1)
    setValue(part, pointerValue(part, event))
}
function onCoverUp() {
  dragging = false
}
function setPeriod(pm: boolean) {
  const next = { ...time.value, hour: ui5TimePickerFrom12Hour(face.value.hour, pm) }
  const formatted = formatValue(next)
  emit('update:value', formatted)
  emit('change', { value: formatted })
}
const shown = (part: Ui5TimePickerClockPart) => part === 'hour' && use12.value ? face.value.hour : time.value[part]
const items = (part: Ui5TimePickerClockPart) => part === 'hour' && use12.value ? ui5TimePickerClockItems12() : ui5TimePickerClockItems(part, props.support2400)
const selectedDegrees = (part: Ui5TimePickerClockPart) => part === 'hour' && use12.value ? face.value.hour * 30 : ui5TimePickerClockDegrees(part, time.value[part])
/** TimePickerClock#modifyValue for one clock. */
function modifyValue(part: Ui5TimePickerClockPart, increase: boolean) {
  const max = parts.value.find(entry => entry.part === part)?.max ?? 59
  const delta = increase ? 1 : -1
  if (part === 'hour' && use12.value) {
    setValue('hour', ui5TimePickerFrom12Hour(((face.value.hour - 1 + delta + 12) % 12) + 1, face.value.pm))
    return
  }
  if (part === 'hour') {
    setValue(part, (time.value[part] + delta + max + 1) % (max + 1))
    return
  }
  setValue(part, ui5TimePickerStepValue(time.value[part], stepOf(part), max, increase))
}
// Direct number entry: the typed digits select the value of the active clock (step 1), two digits or a value that
// cannot grow move on to the next clock (TimePickerClocks#onkeydown).
let digitBuffer = ''
let digitTimer: ReturnType<typeof setTimeout> | undefined
function switchToNextClock() {
  const index = parts.value.findIndex(entry => entry.part === active.value)
  const next = parts.value[(index + 1) % parts.value.length]
  if (next)
    switchTo(next.part)
}
function onDigit(digit: string) {
  clearTimeout(digitTimer)
  const entry = parts.value.find(item => item.part === active.value)
  if (!entry || stepOf(entry.part) !== 1)
    return
  const buffer = digitBuffer + digit
  const value = Number.parseInt(buffer, 10)
  const min = entry.part === 'hour' && use12.value ? 1 : 0
  if (value > entry.max) {
    digitBuffer = ''
    return
  }
  digitBuffer = buffer
  if (value >= min) {
    if (entry.part === 'hour' && use12.value)
      setValue('hour', ui5TimePickerFrom12Hour(value, face.value.pm))
    else
      setValue(entry.part, value)
  }
  if (buffer.length >= 2 || value * 10 > entry.max) {
    digitBuffer = ''
    switchToNextClock()
    return
  }
  digitTimer = setTimeout(() => digitBuffer = '', 1000)
}
/** TimePickerClocks#onkeydown on the whole clocks container. */
function onKeydown(event: KeyboardEvent) {
  if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && !event.altKey && !event.metaKey) {
    event.preventDefault()
    modifyValue(active.value, event.key === 'ArrowUp')
    return
  }
  if ((event.key === 'PageUp' || event.key === 'PageDown') && !event.altKey) {
    event.preventDefault()
    const part: Ui5TimePickerClockPart = event.ctrlKey || event.metaKey ? 'second' : event.shiftKey ? 'minute' : 'hour'
    if (!parts.value.some(entry => entry.part === part))
      return
    modifyValue(part, event.key === 'PageUp')
    switchTo(part)
    return
  }
  if (use12.value && /^[ap]$/i.test(event.key) && !event.ctrlKey && !event.metaKey) {
    event.preventDefault()
    setPeriod(event.key.toLowerCase() === 'p')
    return
  }
  if (event.key === ':') {
    event.preventDefault()
    digitBuffer = ''
    switchToNextClock()
    return
  }
  if (/^\d$/.test(event.key)) {
    event.preventDefault()
    onDigit(event.key)
  }
}
onBeforeUnmount(() => clearTimeout(digitTimer))
/** The `-now` button: the current time, minutes and seconds rounded down to their steps. */
function setCurrentTime() {
  const now = new Date()
  const next = { hour: now.getHours(), minute: now.getMinutes() - (now.getMinutes() % Math.max(1, props.minutesStep)), second: now.getSeconds() - (now.getSeconds() % Math.max(1, props.secondsStep)) }
  const formatted = formatValue(next)
  emit('update:value', formatted)
  emit('change', { value: formatted })
}
const pad = (value: number) => String(value).padStart(2, '0')
const nowText = computed(() => getUi5TimePickerMessage(effectiveLocale.value, 'TIMEPICKER_TOOLTIP_NOW'))
</script>

<template>
  <div :id="controlId" v-bind="$attrs" class="sapMTPClocksContainer" @keydown="onKeydown">
    <div dir="ltr" class="sapMTPCButtons">
      <template v-for="(entry, index) in parts" :key="entry.part">
        <span v-if="index > 0" aria-hidden="true">:</span>
        <div :id="`${controlId}-btn${entry.key}`" :aria-describedby="`${controlId}-btn${entry.key}-tooltip`" :aria-valuemin="entry.part === 'hour' && use12 ? 1 : 0" :aria-valuemax="entry.max" :aria-valuenow="shown(entry.part)" :aria-label="entry.label" :aria-valuetext="`${shown(entry.part)} ${entry.label}`" role="spinbutton" :title="entry.label" tabindex="0" class="sapMBtnBase sapMBtn" @click="switchTo(entry.part)">
          <span :id="`${controlId}-btn${entry.key}-inner`" class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnText sapMBtnDefault" :class="{ sapMToggleBtnPressed: active === entry.part }"><span :id="`${controlId}-btn${entry.key}-content`" class="sapMBtnContent"><bdi :id="`${controlId}-btn${entry.key}-BDI-content`">{{ pad(shown(entry.part)) }}</bdi></span></span>
          <span :id="`${controlId}-btn${entry.key}-tooltip`" class="sapUiInvisibleText">{{ entry.label }}</span>
        </div>
      </template>
      <template v-if="use12">
        <span aria-hidden="true" />
        <ul :id="`${controlId}-format`" ref="periodSwitch" :title="messages.hourRange" role="listbox" aria-multiselectable="false" aria-orientation="horizontal" class="sapMSegB sapMSegBEqualSized" :class="{ sapMSegBFit: periodSwitchFit }" tabindex="-1" :style="periodSwitchWidth ? { width: periodSwitchWidth } : undefined">
          <li v-for="(period, index) in dayPeriods" :key="index" :tabindex="(index === 1) === face.pm ? 0 : -1" role="option" :aria-posinset="index + 1" aria-setsize="2" :aria-selected="(index === 1) === face.pm" class="sapMSegBBtn sapMSegBBtnFocusable" :class="{ sapMSegBBtnSel: (index === 1) === face.pm, sapMSegBtnLastVisibleButton: index === 1 }" style="width: 50%;" @click="setPeriod(index === 1)">
            <div class="sapMSegBBtnInnerWrapper">
              <div class="sapMSegBBtnInner">
                {{ period }}
              </div>
            </div>
          </li>
        </ul>
      </template>
      <button v-if="showCurrentTimeButton" :id="`${controlId}-now`" class="sapMBtnBase sapMBtn sapMTPNow" type="button" :aria-label="nowText" :title="nowText" @click="setCurrentTime">
        <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnIconFirst sapMBtnTransparent">
          <span class="sapUiIcon sapMBtnIcon sapMIcon" :data-sap-ui-icon-content="sapIconRegistry.present?.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
        </span>
      </button>
    </div>
    <div role="img" :aria-label="messages.clockDial" class="sapMTPCClocks">
      <div v-for="entry in clockOrder" :id="`${controlId}-clock${entry.key}`" :key="entry.part" aria-hidden="true" class="sapMTPClock" :class="{ sapMTPCSkipAnimation: skipFadeAnimation && active === entry.part, sapMTPCFadeIn: active === entry.part, sapMTPCFadeOut: fadingOut === entry.part }">
        <div :data-label="entry.label" class="sapMTPCDial" />
        <div class="sapMTPCItems">
          <div v-for="item in items(entry.part)" :key="item.degrees" class="sapMTPCItem" :class="`sapMTPCDeg${item.degrees}`">
            <template v-if="item.label !== null">
              <span class="sapMTPCDot" /><span class="sapMTPCNumber">{{ item.label }}</span>
            </template>
            <span v-else class="sapMTPCMidDot" />
          </div>
        </div>
        <div class="sapMTPCSelectedItem sapMTPCItem" :class="`sapMTPCDeg${selectedDegrees(entry.part)}`">
          <div class="sapMTPCMarker" />
          <div :id="`${controlId}-clock${entry.key}-selected`" class="sapMTPCNumber sapMTPCSelected">
            {{ shown(entry.part) }}
          </div>
        </div>
        <div class="sapMTPClockCover" @click="onCoverClick(entry.part, $event)" @mousedown="onCoverDown(entry.part, $event)" @mousemove="onCoverMove(entry.part, $event)" @mouseup="onCoverUp" @mouseleave="onCoverUp" />
      </div>
    </div>
  </div>
</template>
