<script setup lang="ts">
import type { Ui5IBarParentContext } from './ui5IBarContext'
import type { Ui5PanelAccessibleRole, Ui5PanelBackgroundDesign, Ui5PanelExpandEvent, Ui5PanelProps, Ui5PanelPublicApi } from './ui5Panel'
import { computed, getCurrentInstance, nextTick, onMounted, onUpdated, ref, useId, useSlots, useTemplateRef, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { Ui5IBarContextProvider } from './ui5IBarContext'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5PanelMetadata } from './ui5PanelMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5PanelProps>(), {
  headerText: '',
  width: '100%',
  height: 'auto',
  expandable: false,
  expanded: false,
  expandAnimation: true,
  backgroundDesign: 'Translucent',
  accessibleRole: 'Form',
  stickyHeader: false,
})
const emit = defineEmits<{
  'update:headerText': [value: string]
  'update:width': [value: string]
  'update:height': [value: string]
  'update:expandable': [value: boolean]
  'update:expanded': [value: boolean]
  'update:backgroundDesign': [value: Ui5PanelBackgroundDesign]
  'update:accessibleRole': [value: Ui5PanelAccessibleRole]
  'update:stickyHeader': [value: boolean]
  'expand': [event: Ui5PanelExpandEvent]
}>()
const generatedId = useId()
const slots = useSlots()
const id = computed(() => props.id || `ui5-panel-${generatedId}`)
const root = useTemplateRef<HTMLElement>('root')
const wrapper = useTemplateRef<HTMLElement>('wrapper')
const infoPart = useTemplateRef<HTMLElement>('infoPart')
const content = useTemplateRef<HTMLElement>('content')
const expandButton = useTemplateRef<{ getDomRef?: () => HTMLElement | null }>('expandButton')

// The expanded property; DOM classes and aria-expanded follow it only on re-rendering,
// which Panel#setExpanded defers until the slide animation completes.
const current = ref(props.expanded)
const rendered = ref(props.expanded)
const partsHidden = ref(props.expandable && !props.expanded)
// The constructor's setExpanded(true) adds sapMPanelAnimating without a DOM to animate, so it stays.
const animating = ref(props.expanded)
const toolbarTitleId = ref<string | null>(null)
const contentHeight = ref(props.height)
const isFirefox = typeof navigator !== 'undefined' && /Firefox|FxiOS/.test(navigator.userAgent)
const iconTooltip = 'Expand/Collapse'
let pendingToggle = false
let interactiveExpand = false
let animationRun = 0

const hasHeaderToolbar = () => Boolean(slots.headerToolbar)
const classes = computed(() => [
  'sapMPanel',
  props.stickyHeader && 'sapMPanelHasStickyHeader',
  props.expandable && 'sapMPanelExpandable',
  rendered.value && 'sapMPanelExpanded',
  animating.value && 'sapMPanelAnimating',
])
const panelRole = computed(() => props.accessibleRole === 'None' ? undefined : props.accessibleRole.toLowerCase())
// Panel#_getLabellingElementId: the header toolbar's title id is only known after rendering.
function ariaLabelledBy() {
  if (hasHeaderToolbar())
    return toolbarTitleId.value ?? undefined
  return !props.expandable && props.headerText ? `${id.value}-header` : undefined
}
const wrapperClass = () => hasHeaderToolbar() ? 'sapMPanelWrappingDivTb' : 'sapMPanelWrappingDiv'
const headerToolbarContext: Ui5IBarParentContext = { autoDesign: 'Transparent', styleClasses: ['sapMPanelHeaderTB'] }
const infoToolbarContext: Ui5IBarParentContext = { autoDesign: 'Info', styleClasses: ['sapMPanelInfoTB'] }
const partStyle = computed(() => partsHidden.value ? { display: 'none' } : undefined)

// Panel#onAfterRendering: header toolbar title id and Panel#_setContentHeight.
function syncAfterRendering() {
  const next = hasHeaderToolbar() ? root.value?.querySelector('.sapMPanelHeaderTB > .sapMTitle')?.id || null : null
  if (toolbarTitleId.value !== next)
    toolbarTitleId.value = next
  let height = props.height
  if (props.height !== 'auto' && content.value)
    height = `calc(100% - ${content.value.offsetTop}px)`
  if (contentHeight.value !== height)
    contentHeight.value = height
}
onMounted(syncAfterRendering)
onUpdated(syncAfterRendering)

function rerender() {
  rendered.value = current.value
  partsHidden.value = props.expandable && !current.value
}
watch(() => props.expandable, () => {
  animationRun++
  rerender()
})

// jQuery#slideToggle: animates height, vertical paddings and margins with the "swing" easing.
const slideProperties = ['height', 'paddingTop', 'paddingBottom', 'marginTop', 'marginBottom'] as const
function slide(elements: HTMLElement[], show: boolean): Promise<void> {
  const duration = props.expandAnimation ? 400 : 0
  if (!duration || typeof Element === 'undefined' || !('animate' in Element.prototype))
    return Promise.resolve()
  return Promise.all(elements.map((element) => {
    const style = getComputedStyle(element)
    const full: Keyframe = { overflow: 'hidden' }
    const empty: Keyframe = { overflow: 'hidden' }
    slideProperties.forEach((property) => {
      full[property] = style[property]
      empty[property] = '0px'
    })
    return element.animate(show ? [empty, full] : [full, empty], { duration, easing: 'cubic-bezier(0.445, 0.05, 0.55, 0.95)' }).finished.catch(() => undefined)
  })).then(() => undefined)
}
async function toggleExpandCollapse(expanded: boolean) {
  const run = ++animationRun
  if (expanded) {
    partsHidden.value = false
    await nextTick()
  }
  const parts = [infoPart.value, content.value].filter((element): element is HTMLElement => Boolean(element))
  await slide(parts, expanded)
  if (run !== animationRun)
    return
  animating.value = false
  rerender()
}

function setExpanded(value: boolean) {
  if (value === current.value)
    return api
  current.value = value
  emit('update:expanded', value)
  animating.value = true
  if (!props.expandable) {
    interactiveExpand = false
    return api
  }
  void toggleExpandCollapse(value)
  const parameters = Object.freeze({ expand: value, triggeredByInteraction: interactiveExpand })
  interactiveExpand = false
  emit('expand', {
    type: 'expand',
    parameters,
    getId: () => 'expand',
    getParameter: name => parameters[name],
    getParameters: () => parameters,
  })
  return api
}
watch(() => props.expanded, value => setExpanded(value))

function toggleInteractive() {
  interactiveExpand = true
  setExpanded(!current.value)
}
// Panel#ontap: only the header wrapper toggles a panel without a header toolbar.
function onTap(event: Event) {
  if (!props.expandable || hasHeaderToolbar() || !wrapper.value)
    return
  if (event.target instanceof Node && wrapper.value.contains(event.target))
    toggleInteractive()
}
function plainKey(event: KeyboardEvent) {
  return !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
}
function onKeydown(event: KeyboardEvent) {
  if (!plainKey(event))
    return
  if (event.key === 'Enter') {
    onTap(event)
  }
  else if (event.key === ' ') {
    if ([wrapper.value, expandButton.value?.getDomRef?.()].includes(event.target as HTMLElement))
      event.preventDefault()
    if (!event.repeat)
      pendingToggle = true
  }
  else if (event.key === 'Escape' && pendingToggle) {
    pendingToggle = false
    event.preventDefault()
  }
}
function onKeyup(event: KeyboardEvent) {
  if (event.key !== ' ')
    return
  if (pendingToggle)
    onTap(event)
  pendingToggle = false
}

let api!: Ui5PanelPublicApi
api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5PanelMetadata,
  isA: name => ui5PanelMetadata.isA(name),
  getHeaderText: () => props.headerText,
  setHeaderText: (value) => {
    emit('update:headerText', value)
    return api
  },
  getWidth: () => props.width,
  setWidth: (value) => {
    emit('update:width', value)
    return api
  },
  getHeight: () => props.height,
  setHeight: (value) => {
    emit('update:height', value)
    return api
  },
  getExpandable: () => props.expandable,
  setExpandable: (value) => {
    emit('update:expandable', value)
    return api
  },
  getExpanded: () => current.value,
  setExpanded: value => setExpanded(value),
  getBackgroundDesign: () => props.backgroundDesign,
  setBackgroundDesign: (value) => {
    emit('update:backgroundDesign', value)
    return api
  },
  getAccessibleRole: () => props.accessibleRole,
  setAccessibleRole: (value) => {
    emit('update:accessibleRole', value)
    return api
  },
  getStickyHeader: () => props.stickyHeader,
  setStickyHeader: (value) => {
    emit('update:stickyHeader', value)
    return api
  },
}
defineExpose(withUi5ControlBase(api, ui5PanelMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    v-bind="$attrs" :id="id" ref="root" data-sap-ui-fastnavgroup="true" :role="panelRole" :aria-labelledby="ariaLabelledBy()"
    :class="classes" :style="{ width: props.width, height: props.height }"
    @click="onTap" @keydown="onKeydown" @keyup="onKeyup"
  >
    <div
      :role="hasHeaderToolbar() ? undefined : 'heading'" :aria-level="hasHeaderToolbar() ? undefined : '2'"
      class="sapMPanelHeadingDiv" :class="{ sapMPanelStickyHeadingDiv: props.stickyHeader }"
    >
      <div
        v-if="props.expandable" ref="wrapper"
        :tabindex="hasHeaderToolbar() ? undefined : 0" :role="hasHeaderToolbar() ? undefined : 'button'"
        :aria-expanded="hasHeaderToolbar() ? undefined : rendered" :aria-controls="hasHeaderToolbar() ? undefined : `${id}-content`"
        :class="[wrapperClass(), rendered && `${wrapperClass()}Expanded`]"
      >
        <Ui5Button
          v-if="hasHeaderToolbar()" :id="`${id}-expandButton`" ref="expandButton" icon="sap-icon://slim-arrow-right" type="Transparent"
          :tooltip="iconTooltip" :class="{ sapMPanelExpandBtnRotated: current }" :aria-expanded="rendered" :aria-controls="`${id}-content`"
          @press="toggleInteractive"
        />
        <span
          v-else role="presentation" aria-hidden="true" :aria-label="iconTooltip" :data-sap-ui-icon-content="sapIconRegistry['slim-arrow-right']?.content"
          class="sapUiIcon sapUiIconMirrorInRTL" :class="{ sapMPanelExpandIconRotated: current }" style="font-family: SAP-icons"
        ><span :title="iconTooltip" aria-hidden="true" class="sapUiIconTitle" /></span>
        <Ui5IBarContextProvider v-if="hasHeaderToolbar()" :value="headerToolbarContext">
          <slot name="headerToolbar" />
        </Ui5IBarContextProvider>
        <div v-else :id="`${id}-header`" class="sapMPanelHdr">
          {{ props.headerText }}
        </div>
      </div>
      <Ui5IBarContextProvider v-else-if="hasHeaderToolbar()" :value="headerToolbarContext">
        <slot name="headerToolbar" />
      </Ui5IBarContextProvider>
      <div v-else-if="props.headerText" :id="`${id}-header`" class="sapMPanelHdr">
        {{ props.headerText }}
      </div>
    </div>
    <template v-if="slots.infoToolbar">
      <div v-if="props.expandable" ref="infoPart" class="sapMPanelExpandablePart" :style="partStyle">
        <Ui5IBarContextProvider :value="infoToolbarContext">
          <slot name="infoToolbar" />
        </Ui5IBarContextProvider>
      </div>
      <Ui5IBarContextProvider v-else :value="infoToolbarContext">
        <slot name="infoToolbar" />
      </Ui5IBarContextProvider>
    </template>
    <div
      :id="`${id}-content`" ref="content" :tabindex="isFirefox ? '-1' : undefined"
      class="sapMPanelContent" :class="[`sapMPanelBG${props.backgroundDesign}`, props.expandable && 'sapMPanelExpandablePart']"
      :style="[{ height: contentHeight }, partStyle]"
    >
      <slot />
    </div>
  </div>
</template>
