<script setup lang="ts">
import type { Ui5GenericTilePublicApi } from './ui5GenericTile'
import type { Ui5GenericTileMessageKey } from './ui5GenericTileMessages'
import type { Ui5SlideTileItem, Ui5SlideTilePressEvent, Ui5SlideTileProps, Ui5SlideTilePublicApi } from './ui5SlideTile'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, reactive, ref, toRaw, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5PhoneDevice } from './ui5Device'
import Ui5GenericTile from './Ui5GenericTile.vue'
import { getUi5GenericTileMessage } from './ui5GenericTileMessages'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5IconInfo } from './ui5IconTexts'
import { ui5SlideTileMetadata } from './ui5SlideTileMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5SlideTileProps>(), {
  displayTime: 5000,
  transitionTime: 500,
  scope: 'Display',
  sizeBehavior: 'Responsive',
  tiles: () => [],
})
const emit = defineEmits<{
  'update:displayTime': [value: number]
  'update:transitionTime': [value: number]
  'update:scope': [value: NonNullable<Ui5SlideTileProps['scope']>]
  'update:sizeBehavior': [value: NonNullable<Ui5SlideTileProps['sizeBehavior']>]
  'update:tiles': [value: Ui5SlideTileItem[]]
  'press': [event: Ui5SlideTilePressEvent]
}>()
const INDICATOR_SIZE = 24
const id = props.id || `ui5-slide-tile-${useId()}`
const values = reactive({ ...props, tiles: [...props.tiles] })
const root = ref<HTMLElement | null>(null)
const tileRefs = ref<Array<Ui5GenericTilePublicApi | null>>([])
const wrapperRefs = ref<Array<HTMLElement | null>>([])
const text = (key: Ui5GenericTileMessageKey) => getUi5GenericTileMessage(key)
const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
const direction = isRtl ? 'right' : 'left'

// Animation state (SlideTile#_iCurrentTile, _iPreviousTile, _bAnimationPause, _iCurrAnimationTime, _iStartTime).
const currentTile = ref(0)
let previousTile: number | undefined
const animationPaused = ref(false)
let currAnimationTime = 0
let startTime = Date.now()
let timerId: ReturnType<typeof setTimeout> | undefined
let doneTimers: Array<ReturnType<typeof setTimeout>> = []
// SlideTile#exit: once unmounted, no pending tick or transition may start the next cycle.
let disposed = false
const offsets = ref<Record<number, string | undefined>>({})
const transitions = ref<Record<number, number>>({})
const ariaText = ref('')
const hover = ref(false)
const iconPressed = ref(false)
let mouseDown = false
let prevStateNormal = false
const smallPhone = ref(false)
const largeScreen = ref(false)
const smallScreen = ref(false)
const phone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const indicator = reactive({ start: 0, end: 0, visibleStart: 0, visibleEnd: 0, scrolling: 0 })
const leftEnabled = ref(true)
const rightEnabled = ref(true)

const tileCount = computed(() => values.tiles.length)
const frameType = computed(() => values.tiles[currentTile.value]?.frameType ?? 'OneByOne')
const pausePlayIcon = computed(() => animationPaused.value ? 'media-play' : 'media-pause')
const pausePlayIconText = computed(() => {
  const info = getUi5IconInfo(`sap-icon://${pausePlayIcon.value}`)
  return info ? info.text || info.name : ''
})
let api!: Ui5SlideTilePublicApi

watch(() => props.tiles, (tiles) => {
  values.tiles = [...tiles]
  currentTile.value = Math.min(currentTile.value, Math.max(tiles.length - 1, 0))
  void restart()
})
watch(() => [props.displayTime, props.transitionTime, props.sizeBehavior] as const, ([displayTime, transitionTime, sizeBehavior]) => {
  values.displayTime = displayTime
  values.transitionTime = transitionTime
  values.sizeBehavior = sizeBehavior
})
watch(() => props.scope, value => setScope(value))

function getDisplayTime() {
  return values.displayTime ?? 5000
}
function getTransitionTime() {
  return values.transitionTime ?? 500
}
function getNextTileIndex(index: number) {
  return index + 1 < tileCount.value ? index + 1 : 0
}
function getPreviousTileIndex(index: number) {
  return index > 0 ? index - 1 : tileCount.value - 1
}
function format(key: Ui5GenericTileMessageKey, args: Array<string | number>) {
  return args.reduce<string>((result, arg, index) => result.replace(`{${index}}`, String(arg)), text(key))
}
function getPrefixText(pause?: boolean) {
  const state = pause || animationPaused.value ? 'SLIDETILE_INSTANCE_FOCUS_PAUSE' : 'SLIDETILE_INSTANCE_FOCUS_SCROLL'
  const tileText = tileRefs.value[currentTile.value]?.getAriaText(true) ?? values.tiles[currentTile.value]?.header ?? ''
  return format(state, [currentTile.value + 1, tileCount.value]) + tileText.replace(/\s/g, ' ')
}
function setAriaDescriptor(avoidAriaUpdate?: boolean) {
  if (avoidAriaUpdate || !values.tiles[currentTile.value])
    return
  let result = getPrefixText()
  if (values.scope === 'Actions') {
    result = `${text('GENERICTILE_ACTIONS_ARIA_TEXT')}\n${result}`
  }
  else if (tileCount.value > 1 && values.scope === 'Display') {
    result += `\n${text('SLIDETILE_MULTIPLE_CONTENT')}\n${text('SLIDETILE_TOGGLE_SLIDING')}`
    if (animationPaused.value)
      result += `\n${text('SLIDETILE_SCROLL_BACK')}\n${text('SLIDETILE_SCROLL_FORWARD')}`
  }
  ariaText.value = `${result}\n${text('SLIDETILE_ACTIVATE')}`
}
function getIndicatorLastIndexInfo(): { index?: number, overflow?: boolean } {
  const tileFrameType = values.tiles[0]?.frameType
  if (tileFrameType === 'TwoByOne' || tileFrameType === 'Stretch')
    return indicator.end > 4 ? { index: 4, overflow: true } : { index: indicator.end, overflow: false }
  if (tileFrameType === 'OneByOne' && (values.sizeBehavior === 'Small' || smallPhone.value))
    return indicator.end > 2 ? { index: 2, overflow: true } : { index: indicator.end, overflow: false }
  if (tileFrameType === 'OneByOne')
    return indicator.end > 3 ? { index: 3, overflow: true } : { index: indicator.end, overflow: false }
  return {}
}
function resetIndicator(start: boolean) {
  indicator.start = 0
  indicator.end = tileCount.value - 1
  const { index = 0, overflow } = getIndicatorLastIndexInfo()
  if (start) {
    indicator.visibleStart = 0
    indicator.visibleEnd = index
    indicator.scrolling = 0
  }
  else if (overflow) {
    indicator.scrolling = -1 * INDICATOR_SIZE * (indicator.end - index)
    indicator.visibleStart = indicator.end - index
    indicator.visibleEnd = indicator.end
  }
}
function enableIndicatorScrolling(backward?: boolean) {
  const forward = backward === undefined ? null : !backward
  doneTimers.push(setTimeout(() => {
    leftEnabled.value = currentTile.value !== indicator.start
    rightEnabled.value = currentTile.value !== indicator.end
  }, 200))
  const { overflow } = getIndicatorLastIndexInfo()
  if (currentTile.value === 0 && overflow) {
    resetIndicator(true)
  }
  else if (currentTile.value === indicator.end && overflow) {
    resetIndicator(false)
  }
  else if ((forward === null || forward) && currentTile.value > indicator.visibleEnd) {
    indicator.visibleEnd++
    indicator.visibleStart++
    indicator.scrolling -= INDICATOR_SIZE
  }
  else if (!forward && currentTile.value < indicator.visibleStart) {
    indicator.visibleEnd--
    indicator.visibleStart--
    indicator.scrolling += INDICATOR_SIZE
  }
}
function scrollToTile(index: number) {
  if (index < 0)
    return
  offsets.value = { ...offsets.value, [index]: '0rem' }
  currentTile.value = index
  setAriaDescriptor()
}
// SlideTile#_performScroll: jQuery animate of the wrappers' left/right offset becomes a CSS transition.
function performScroll(transitionTime: number, backward?: boolean, nextTile?: number | null, pause?: boolean, avoidAriaUpdate?: boolean, firstAnimation?: boolean) {
  if (nextTile && nextTile >= 0)
    currentTile.value = nextTile
  const to = currentTile.value
  if (previousTile !== undefined) {
    const from = previousTile
    const widthFrom = `${wrapperRefs.value[from]?.offsetWidth ?? 0}px`
    const start: Record<number, string | undefined> = { ...offsets.value }
    if (firstAnimation)
      start[to] = widthFrom
    if (backward)
      start[to] = `-${widthFrom}`
    transitions.value = { [from]: 0, [to]: 0 }
    offsets.value = start
    void nextTick(() => {
      if (disposed)
        return
      // Force the start position to be painted before the transition starts.
      void wrapperRefs.value[to]?.offsetWidth
      transitions.value = { [from]: transitionTime, [to]: transitionTime }
      offsets.value = { ...offsets.value, [from]: backward ? widthFrom : `-${widthFrom}`, [to]: '0rem' }
      doneTimers.push(setTimeout(() => {
        offsets.value = { ...offsets.value, [from]: undefined }
        transitions.value = {}
        currAnimationTime = 0
        if (!pause)
          startAnimation()
      }, transitionTime))
    })
  }
  else {
    offsets.value = { ...offsets.value, [to]: '0rem' }
  }
  setAriaDescriptor(avoidAriaUpdate)
  enableIndicatorScrolling(backward)
}
function scrollToNextTile(pause?: boolean, backward?: boolean, nextTile?: number | null, avoidAriaUpdate?: boolean) {
  let transitionTime = currAnimationTime - getDisplayTime()
  transitionTime = getTransitionTime() - (transitionTime > 0 ? transitionTime : 0)
  const firstAnimation = transitionTime === getTransitionTime()
  if (firstAnimation) {
    const next = backward ? getPreviousTileIndex(currentTile.value) : getNextTileIndex(currentTile.value)
    previousTile = currentTile.value
    currentTile.value = next
  }
  performScroll(transitionTime, backward, nextTile, pause, avoidAriaUpdate, firstAnimation)
}
function scrollToNextTileManually(pause?: boolean, backward?: boolean, nextTile?: number | null, avoidAriaUpdate?: boolean) {
  let transitionTime = currAnimationTime - getDisplayTime()
  if (currAnimationTime > 5000)
    currAnimationTime = 0
  transitionTime = getTransitionTime() - (transitionTime > 0 ? transitionTime : 0)
  const next = backward ? getPreviousTileIndex(currentTile.value) : getNextTileIndex(currentTile.value)
  previousTile = currentTile.value
  currentTile.value = next
  performScroll(transitionTime, backward, nextTile, pause, avoidAriaUpdate)
}
function stopAnimation(_needInvalidate?: boolean, avoidAriaUpdate?: boolean) {
  currAnimationTime += Date.now() - startTime
  if (timerId)
    clearTimeout(timerId)
  animationPaused.value = true
  if (currAnimationTime > getDisplayTime())
    scrollToNextTile(true, undefined, null, avoidAriaUpdate)
  else
    setAriaDescriptor(avoidAriaUpdate)
}
function startAnimation(isFocusOut?: boolean, avoidAriaUpdate?: boolean) {
  const displayTime = getDisplayTime() - currAnimationTime
  if (timerId)
    clearTimeout(timerId)
  if (disposed)
    return
  timerId = setTimeout(scrollToNextTile, displayTime)
  startTime = Date.now()
  animationPaused.value = false
  if (!isFocusOut)
    setAriaDescriptor(avoidAriaUpdate)
}
function toggleAnimation() {
  if (tileCount.value > 1) {
    if (animationPaused.value)
      startAnimation()
    else
      stopAnimation()
  }
  return api
}
function updateLayoutClasses() {
  const width = root.value?.offsetWidth ?? 0
  const height = root.value?.offsetHeight ?? 0
  smallPhone.value = values.sizeBehavior === 'Small' || window.matchMedia?.('(max-width: 374px)').matches === true
  largeScreen.value = width >= 800
  if (root.value && height > 0 && height < 180)
    smallScreen.value = true
}
// SlideTile#onBeforeRendering + onAfterRendering.
async function restart() {
  if (timerId)
    clearTimeout(timerId)
  doneTimers.forEach(clearTimeout)
  doneTimers = []
  const lastTile = currentTile.value
  previousTile = undefined
  offsets.value = {}
  transitions.value = {}
  currAnimationTime = 0
  startTime = Date.now()
  animationPaused.value = false
  await nextTick()
  if (disposed)
    return
  if (lastTile >= 0 && tileCount.value > 1)
    scrollToTile(lastTile)
  else
    scrollToNextTile()
  if (tileCount.value > 1 && values.scope === 'Display') {
    startAnimation()
    resetIndicator(true)
  }
  else {
    animationPaused.value = true
  }
}
function setScope(value: NonNullable<Ui5SlideTileProps['scope']>) {
  if (values.scope === value)
    return api
  values.scope = value
  emit('update:scope', value)
  void restart()
  return api
}
function emitPress(action?: string, target?: Element | null) {
  const parameters = Object.freeze({ scope: values.scope ?? 'Display', ...(action ? { action } : {}), ...(target === undefined ? {} : { domRef: target }) })
  emit('press', {
    type: 'press',
    target: api,
    parameters,
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
  })
}
function onClick(event: MouseEvent) {
  root.value?.focus()
  if (values.scope === 'Actions') {
    const removeButton = (event.target as Element | null)?.closest('.sapMSTRemoveButton')
    if (removeButton)
      emitPress('Remove', removeButton)
    else
      emitPress('Press', root.value)
    event.preventDefault()
  }
}
function onIndicatorClick(index: number) {
  if (currentTile.value !== index)
    scrollToNextTileManually(animationPaused.value, currentTile.value > index, index)
}
function onMouseDown(event: MouseEvent) {
  if ((event.target as Element | null)?.classList.contains('sapMSTIconClickTapArea')) {
    iconPressed.value = true
    mouseDown = true
  }
}
function onMouseUp() {
  if (values.scope === 'Display' && iconPressed.value) {
    toggleAnimation()
    iconPressed.value = false
  }
}
function onKeyDown(event: KeyboardEvent) {
  if (event.key === ' ')
    event.preventDefault()
  if (values.scope === 'Display' && event.key === 'Enter' && (event.target as Element | null)?.tagName !== 'BUTTON')
    tileRefs.value[currentTile.value]?.getDomRef()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
}
function onKeyUp(event: KeyboardEvent) {
  const isButton = (event.target as Element | null)?.tagName === 'BUTTON'
  if (values.scope === 'Display') {
    if (event.key === 'Enter' && !isButton) {
      tileRefs.value[currentTile.value]?.getDomRef()?.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' }))
      return
    }
    if (event.key === ' ' && !isButton) {
      toggleAnimation()
      prevStateNormal = !animationPaused.value
    }
    if (event.key.toLowerCase() === 'b' && animationPaused.value)
      scrollToNextTile(true, true)
    if (event.key.toLowerCase() === 'f' && animationPaused.value)
      scrollToNextTile(true, false)
  }
  else if (values.scope === 'Actions') {
    if (event.key === ' ' || event.key === 'Enter') {
      emitPress('Press', root.value)
      event.preventDefault()
    }
    else if (event.key === 'Delete' || event.key === 'Backspace') {
      emitPress('Remove', root.value?.querySelector('.sapMSTRemoveButton') ?? null)
      event.preventDefault()
    }
  }
}
function onFocusIn(event: FocusEvent) {
  if (!mouseDown) {
    prevStateNormal = !animationPaused.value
    stopAnimation(undefined, event.target !== root.value)
  }
}
function onFocusOut(event: FocusEvent) {
  const insideIds = [id, `${id}-left-scroll`, `${id}-right-scroll`]
  const nextInside = insideIds.includes((event.relatedTarget as Element | null)?.id ?? '')
  if (!mouseDown && prevStateNormal)
    startAnimation(true, !nextInside)
  mouseDown = false
}
function onScrollButtonFocusIn() {
  ariaText.value = getPrefixText(true)
}
function onScrollPress(backward: boolean) {
  scrollToNextTileManually(true, backward, null, true)
  ariaText.value = getPrefixText()
}
function updateTiles() {
  emit('update:tiles', [...values.tiles])
  void restart()
}
function addTile(tile: Ui5SlideTileItem) {
  values.tiles.push(tile)
  updateTiles()
  return api
}
function insertTile(tile: Ui5SlideTileItem, index: number) {
  values.tiles.splice(Math.max(0, Math.min(values.tiles.length, index)), 0, tile)
  updateTiles()
  return api
}
function removeTile(tile: Ui5SlideTileItem | number) {
  const index = typeof tile === 'number' ? tile : values.tiles.findIndex(item => toRaw(item) === tile)
  const removed = index >= 0 && index < values.tiles.length ? values.tiles.splice(index, 1)[0] ?? null : null
  currentTile.value = Math.min(currentTile.value, Math.max(values.tiles.length - 1, 0))
  updateTiles()
  return removed
}
function removeAllTiles() {
  const removed = values.tiles.splice(0)
  currentTile.value = 0
  updateTiles()
  return removed
}
function next() {
  scrollToNextTileManually(animationPaused.value, false)
  return api
}
function previous() {
  scrollToNextTileManually(animationPaused.value, true)
  return api
}
api = {
  getId: () => id,
  getDomRef: () => root.value,
  getMetadata: () => ui5SlideTileMetadata,
  isA: name => ui5SlideTileMetadata.isA(name),
  getDisplayTime: () => values.displayTime ?? 5000,
  setDisplayTime: (value) => {
    values.displayTime = value
    emit('update:displayTime', value)
    return api
  },
  getTransitionTime: () => values.transitionTime ?? 500,
  setTransitionTime: (value) => {
    values.transitionTime = value
    emit('update:transitionTime', value)
    return api
  },
  getScope: () => values.scope ?? 'Display',
  setScope,
  getSizeBehavior: () => values.sizeBehavior ?? 'Responsive',
  setSizeBehavior: (value) => {
    values.sizeBehavior = value
    emit('update:sizeBehavior', value)
    return api
  },
  getTiles: () => [...values.tiles],
  addTile,
  insertTile,
  removeTile,
  removeAllTiles,
  indexOfTile: tile => values.tiles.findIndex(item => toRaw(item) === tile),
  getCurrentTileIndex: () => currentTile.value,
  next,
  previous,
  toggleAnimation,
}
defineExpose(withUi5ControlBase(api, ui5SlideTileMetadata, { instance: getCurrentInstance() }))
onMounted(() => {
  updateLayoutClasses()
  window.addEventListener('resize', updateLayoutClasses)
  void restart()
})
onBeforeUnmount(() => {
  disposed = true
  if (timerId)
    clearTimeout(timerId)
  doneTimers.forEach(clearTimeout)
  doneTimers = []
  window.removeEventListener('resize', updateLayoutClasses)
})
</script>

<template>
  <div
    :id="id"
    ref="root"
    v-bind="$attrs"
    class="sapMST"
    :class="[`sapMSTScope${values.scope}`, frameType, {
      sapMSTPauseIcon: !animationPaused,
      sapMSTIndicatorVisible: tileCount > 1,
      sapMSTPhone: phone,
      sapMTileSmallPhone: smallPhone,
      sapMSTLargeScreen: largeScreen,
      sapMSTSmallScreen: smallScreen,
      sapMSTHvr: hover,
      sapMSTIconPressed: iconPressed,
    }]"
    :style="{ width: props.width || undefined, height: props.height || undefined }"
    tabindex="0"
    role="application"
    :aria-roledescription="text('SLIDETILE')"
    :aria-describedby="`${id}-ariaText`"
    @click="onClick"
    @mousedown="onMouseDown"
    @mouseup="onMouseUp"
    @touchstart="hover = values.scope === 'Display'"
    @touchend="hover = false"
    @touchcancel="hover = false; iconPressed = false"
    @keydown="onKeyDown"
    @keyup="onKeyUp"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
  >
    <span :id="`${id}-ariaText`" class="sapUiInvisibleText" aria-hidden="true">{{ ariaText }}</span>
    <template v-if="tileCount > 1 && values.scope === 'Display'">
      <div class="sapMSTIconClickTapArea" :title="text(animationPaused ? 'SLIDETILEPLAY' : 'SLIDETILEPAUSE')" />
      <div class="sapMSTIconDisplayArea" />
      <div class="sapMSTIconNestedArea">
        <span :id="`${id}-pause-play-icon`" role="presentation" aria-hidden="true" :aria-label="pausePlayIconText" :data-sap-ui-icon-content="sapIconRegistry[pausePlayIcon]?.content" class="sapUiIcon" :class="{ sapUiIconMirrorInRTL: !sapIconRegistry[pausePlayIcon]?.suppressMirroring }" style="font-family: 'SAP-icons'; font-size: 1rem; color: #ffffff"><span v-if="pausePlayIconText" class="sapUiIconTitle" :title="pausePlayIconText" aria-hidden="true" /></span>
      </div>
      <div :id="`${id}-tilesIndicator`" class="sapMSTBulleted sapUiSizeCompact">
        <Ui5Button :id="`${id}-left-scroll`" icon="sap-icon://navigation-left-arrow" type="Transparent" :tooltip="text('SLIDETILE_PREVIOUS')" :enabled="leftEnabled" :aria-described-by="[`${id}-ariaText`]" @press="onScrollPress(true)" @focusin.stop="onScrollButtonFocusIn" />
        <div :id="`${id}-tilesWrapper`" class="sapMSTIndicatorWrapper">
          <div v-for="(tile, index) in values.tiles" :id="`${id}-indicatorTap-${index}`" :key="tile.id" class="sapMSTIndicatorTapArea" :style="{ transform: `translateX(${indicator.scrolling}px)` }" @click.stop="onIndicatorClick(index)">
            <span :id="`${id}-tileIndicator-${index}`" :title="text('SLIDETILERADIOBUTTON')" class="sapMSTIndicator" :class="{ sapMSTActive: index === currentTile }" />
          </div>
        </div>
        <Ui5Button :id="`${id}-right-scroll`" icon="sap-icon://navigation-right-arrow" type="Transparent" :tooltip="text('SLIDETILE_NEXT')" :enabled="rightEnabled" :aria-described-by="[`${id}-ariaText`]" @press="onScrollPress(false)" @focusin.stop="onScrollButtonFocusIn" />
      </div>
    </template>
    <div class="sapMSTOverflowHidden" aria-hidden="true">
      <div
        v-for="(tile, index) in values.tiles"
        :id="`${id}-wrapper-${index}`"
        :key="tile.id"
        :ref="(element) => { wrapperRefs[index] = element as HTMLElement | null }"
        class="sapMSTWrapper"
        :class="{ sapMGTTileStretch: tile.frameType === 'Stretch' && tile.mode === 'ArticleMode' }"
        :style="{ [direction]: offsets[index], transition: transitions[index] ? `${direction} ${transitions[index]}ms ease-in-out` : undefined }"
      >
        <slot name="tile" :tile="tile" :index="index" :scope="values.scope" :press="emitPress">
          <Ui5GenericTile
            :ref="(instance) => { tileRefs[index] = instance as unknown as Ui5GenericTilePublicApi | null }"
            v-bind="tile"
            :size-behavior="values.sizeBehavior"
            :press-enabled="values.scope === 'Display'"
            :_show-actions-view="values.scope === 'Actions'"
            :_in-slide-tile="true"
            @press="values.scope === 'Display' && emitPress()"
          >
            <template #tileContent>
              <slot name="tileContent" :tile="tile" :index="index" />
            </template>
          </Ui5GenericTile>
        </slot>
      </div>
    </div>
    <template v-if="values.scope === 'Actions'">
      <Ui5Button :id="`${id}-action-remove`" class="sapUiSizeCompact sapMSTRemoveButton" icon="sap-icon://decline" :tooltip="text('GENERICTILE_REMOVEBUTTON_TEXT')" :tab-index="-1" />
      <Ui5Button :id="`${id}-action-more`" class="sapMPointer sapMSTMoreIcon" icon="sap-icon://overflow" type="Unstyled" :tab-index="-1" />
    </template>
    <div :id="`${id}-focus`" class="sapMSTFocusDiv" />
  </div>
</template>
