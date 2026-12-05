<script setup lang="ts">
import type { Ui5FixFlexProps, Ui5FixFlexPublicApi, Ui5FixFlexScrollDelegate } from './ui5FixFlex'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5FixFlexMetadata } from './ui5FixFlexMetadata'

/**
 * sap.ui.layout.FixFlex (FixFlexRenderer): -Fixed (fixContent slot) and -Flexible > -FlexibleContainer (flexContent slot)
 * in a flex column or row. ScrollEnablement styles the root and -Flexible (sapUiScrollDelegate, overflow). With a
 * minFlexSize, FixFlex#_changeScrolling switches between scrolling the flexible part (sapUiFixFlexInnerScrolling) and
 * scrolling the whole control (sapUiFixFlexScrolling) whenever the sizes change.
 */
const props = withDefaults(defineProps<Ui5FixFlexProps>(), { id: undefined, vertical: true, fixFirst: true, fixContentSize: 'auto', minFlexSize: 0 })
const emit = defineEmits<{
  'update:vertical': [value: boolean]
  'update:fixFirst': [value: boolean]
  'update:fixContentSize': [value: string]
  'update:minFlexSize': [value: number]
}>()
defineSlots<{ fixContent?: () => unknown, flexContent?: () => unknown, default?: () => unknown }>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-fix-flex-${generatedId}`)
const vertical = ref(props.vertical)
const fixFirst = ref(props.fixFirst)
const fixContentSize = ref(props.fixContentSize)
const minFlexSize = ref(props.minFlexSize)
watch(() => props.vertical, value => vertical.value = value)
watch(() => props.fixFirst, value => fixFirst.value = value)
watch(() => props.fixContentSize, value => fixContentSize.value = value)
watch(() => props.minFlexSize, value => minFlexSize.value = value)

const root = ref<HTMLElement | null>(null)
const fixed = ref<HTMLElement | null>(null)
const flexible = ref<HTMLElement | null>(null)
const flexibleContainer = ref<HTMLElement | null>(null)
/** null until measured: the renderer only knows sapUiFixFlexInnerScrolling (minFlexSize !== 0). */
const scrolling = ref<'inner' | 'outer' | null>(null)
const containerGrowing = ref(false)
const flexibleStyle = ref<string | undefined>(undefined)

const rootClasses = computed(() => ({
  sapUiFixFlexInnerScrolling: scrolling.value === null ? minFlexSize.value !== 0 : scrolling.value === 'inner',
  sapUiFixFlexScrolling: scrolling.value === 'outer',
  sapUiFixFlexRow: !vertical.value,
  sapUiScrollDelegate: true,
}))
/** ScrollEnablement#_setOverflow: the outer scroller only scrolls (in the layout direction) when the whole control scrolls. */
const rootStyle = computed(() => {
  if (scrolling.value !== 'outer')
    return 'overflow: hidden;'
  return vertical.value ? 'overflow: hidden auto;' : 'overflow: auto hidden;'
})
/**
 * -Flexible: the attribute _changeScrolling writes, followed by the inner ScrollEnablement overflow its onAfterRendering
 * re-applies. Both directions scroll when minFlexSize is set; scrolling the whole control turns the layout direction off.
 */
const flexibleInlineStyle = computed(() => {
  const scrolls = minFlexSize.value !== 0
  const outer = scrolling.value === 'outer'
  const overflowX = scrolls && !(outer && !vertical.value) ? 'auto' : 'hidden'
  const overflowY = scrolls && !(outer && vertical.value) ? 'auto' : 'hidden'
  const overflow = overflowX === overflowY ? `overflow: ${overflowX};` : `overflow: ${overflowX} ${overflowY};`
  return `${outer && flexibleStyle.value ? `${flexibleStyle.value}; ` : ''}${overflow}`
})
const fixedStyle = computed(() => fixContentSize.value === 'auto' ? undefined : { [vertical.value ? 'height' : 'width']: fixContentSize.value })
const containerStyle = computed(() => minFlexSize.value === 0 ? undefined : { [vertical.value ? 'minHeight' : 'minWidth']: `${minFlexSize.value}px` })

/** FixFlex#_changeScrolling */
function changeScrolling() {
  const element = root.value
  if (!element || minFlexSize.value === 0) {
    scrolling.value = null
    return
  }
  const flexSize = vertical.value ? element.clientHeight - (fixed.value?.offsetHeight ?? 0) : element.clientWidth - (fixed.value?.offsetWidth ?? 0)
  const direction = vertical.value ? 'height' : 'width'
  if (flexSize <= minFlexSize.value) {
    scrolling.value = 'outer'
    const childHeight = (flexibleContainer.value?.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0
    flexibleStyle.value = childHeight > minFlexSize.value ? `min-${direction}:${minFlexSize.value}px` : `${direction}:${minFlexSize.value}px`
  }
  else {
    scrolling.value = 'inner'
    changeFlexibleContainerScroll()
    flexibleStyle.value = ''
  }
}
/** FixFlex#_changeFlexibleContainerScroll: the container grows (static position) when its content is taller. */
function changeFlexibleContainerScroll() {
  const container = flexibleContainer.value
  if (!container)
    return
  const containerHeight = container.offsetHeight
  const childrenHeight = (container.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0
  if (containerHeight !== childrenHeight)
    containerGrowing.value = containerHeight <= childrenHeight
}

let observer: ResizeObserver | undefined
function observe() {
  observer?.disconnect()
  observer = undefined
  if (minFlexSize.value === 0 || typeof ResizeObserver === 'undefined')
    return
  observer = new ResizeObserver(changeScrolling)
  for (const element of [root.value, fixed.value, flexibleContainer.value?.firstElementChild ?? null]) {
    if (element)
      observer.observe(element)
  }
}
onMounted(() => {
  observe()
  changeScrolling()
})
watch([minFlexSize, vertical, fixFirst, fixContentSize], () => void nextTick(() => {
  scrolling.value = null
  flexibleStyle.value = undefined
  observe()
  changeScrolling()
}))
onBeforeUnmount(() => observer?.disconnect())

const scrollDelegate: Ui5FixFlexScrollDelegate = {
  getContainerDomRef: () => flexible.value,
  getVertical: () => minFlexSize.value !== 0 && scrolling.value !== 'outer' && vertical.value,
  getHorizontal: () => minFlexSize.value !== 0 && scrolling.value !== 'outer' && !vertical.value,
  scrollTo: (x, y) => flexible.value?.scrollTo?.(x, y),
}
let exposed: Ui5FixFlexPublicApi
function setter<T>(target: { value: T }, event: 'update:vertical' | 'update:fixFirst' | 'update:fixContentSize' | 'update:minFlexSize') {
  return (value: T) => {
    target.value = value
    ;(emit as (name: string, value: T) => void)(event, value)
    return exposed
  }
}
const api: Ui5FixFlexPublicApi = {
  getId: () => controlId.value,
  getDomRef: suffix => suffix ? document.getElementById(`${controlId.value}-${suffix}`) : root.value,
  getMetadata: () => ui5FixFlexMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5FixFlexMetadata.isA(type)) : ui5FixFlexMetadata.isA(name),
  getVertical: () => vertical.value,
  setVertical: setter(vertical, 'update:vertical'),
  getFixFirst: () => fixFirst.value,
  setFixFirst: setter(fixFirst, 'update:fixFirst'),
  getFixContentSize: () => fixContentSize.value,
  setFixContentSize: setter(fixContentSize, 'update:fixContentSize'),
  getMinFlexSize: () => minFlexSize.value,
  setMinFlexSize: setter(minFlexSize, 'update:minFlexSize'),
  getScrollDelegate: () => scrollDelegate,
}
exposed = withUi5ControlBase(api, ui5FixFlexMetadata, { instance: getCurrentInstance() }) as Ui5FixFlexPublicApi
defineExpose(exposed)
</script>

<template>
  <div :id="controlId" ref="root" class="sapUiFixFlex sapUiScrollDelegate" :class="[rootClasses]" :style="rootStyle">
    <div v-if="fixFirst" :id="`${controlId}-Fixed`" ref="fixed" class="sapUiFixFlexFixed" :style="fixedStyle">
      <slot name="fixContent" />
    </div>
    <div :id="`${controlId}-Flexible`" ref="flexible" class="sapUiFixFlexFlexible sapUiScrollDelegate" :style="flexibleInlineStyle">
      <div :id="`${controlId}-FlexibleContainer`" ref="flexibleContainer" class="sapUiFixFlexFlexibleContainer" :class="{ sapUiFixFlexFlexibleContainerGrowing: containerGrowing }" :style="containerStyle">
        <slot name="flexContent">
          <slot />
        </slot>
      </div>
    </div>
    <div v-if="!fixFirst" :id="`${controlId}-Fixed`" ref="fixed" class="sapUiFixFlexFixed" :style="fixedStyle">
      <slot name="fixContent" />
    </div>
  </div>
</template>
