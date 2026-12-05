<script setup lang="ts">
import type { Ui5InputBasePublicApi } from './ui5InputBase'
import type { Ui5TextAreaLiveChangeEvent, Ui5TextAreaProps, Ui5TextAreaPublicApi, Ui5TextAreaWrapping } from './ui5TextArea'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useAttrs, useId, watch } from 'vue'
import Ui5InputBase from './Ui5InputBase.vue'
import { getUi5InputBaseMessage } from './ui5InputBaseMessages'
import Ui5Text from './Ui5Text.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5TextAreaProps>(), {
  modelValue: undefined,
  value: undefined,
  rows: 2,
  cols: 20,
  width: null,
  height: null,
  maxLength: 0,
  showExceededText: false,
  wrapping: 'None',
  valueLiveUpdate: false,
  growing: false,
  growingMaxLines: 0,
  enabled: true,
  editable: true,
  required: false,
  placeholder: null,
  valueState: 'None',
  valueStateText: null,
  formattedValueStateText: null,
  showValueStateMessage: true,
  textAlign: 'Initial',
  textDirection: 'Inherit',
  visible: true,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  blocked: false,
  fieldGroupIds: () => [],
  tooltip: null,
  name: null,
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:value': [value: string]
  'input': [value: string, event: Event]
  'change': [value: string, event: Event]
  'liveChange': [event: Ui5TextAreaLiveChangeEvent]
  'focus': [event: FocusEvent]
  'blur': [event: FocusEvent]
  'propertyChange': [property: string, value: unknown]
}>()

type OwnProperty = 'rows' | 'cols' | 'height' | 'maxLength' | 'showExceededText' | 'wrapping' | 'valueLiveUpdate' | 'growing' | 'growingMaxLines'
const ownProperties: readonly OwnProperty[] = ['rows', 'cols', 'height', 'maxLength', 'showExceededText', 'wrapping', 'valueLiveUpdate', 'growing', 'growingMaxLines']

const attrs = useAttrs()
const generatedId = useId()
const baseRef = ref<Ui5InputBasePublicApi>()
const overrides = reactive<Partial<Pick<Ui5TextAreaProps, OwnProperty>>>({})
const own = computed(() => ({ ...Object.fromEntries(ownProperties.map(name => [name, props[name]])), ...overrides }) as Required<Pick<Ui5TextAreaProps, OwnProperty>>)
const controlId = computed(() => props.id || `ui5-textarea-${generatedId}`)
const counterId = computed(() => `${controlId.value}-counter`)
const liveValue = ref(String(props.modelValue ?? props.value ?? ''))
watch(() => props.modelValue ?? props.value, (value) => {
  if (value !== undefined)
    liveValue.value = String(value ?? '')
})

const counterVisible = computed(() => own.value.showExceededText && own.value.maxLength > 0)
// TextArea#_getCounterValue
const counterText = computed(() => {
  const remaining = own.value.maxLength - liveValue.value.length
  const key = `TEXTAREA_CHARACTER${Math.abs(remaining) === 1 ? '' : 'S'}_${remaining < 0 ? 'EXCEEDED' : 'LEFT'}` as const
  return getUi5InputBaseMessage(key).replace('{0}', String(Math.abs(remaining)))
})
// TextArea#setShowExceededText adds the counter to ariaLabelledBy.
const ariaLabelledBy = computed(() => {
  const ids = Array.isArray(props.ariaLabelledBy) ? props.ariaLabelledBy : (props.ariaLabelledBy ?? '').split(/\s+/).filter(Boolean)
  return own.value.showExceededText && !ids.includes(counterId.value) ? [...ids, counterId.value] : ids
})
const outerClasses = computed(() => ['sapMTextArea', own.value.showExceededText && 'sapMTextAreaWithCounter', own.value.height && 'sapMTextAreaWithHeight'])
const innerClasses = computed(() => ['sapMTextAreaInner', ...(own.value.growing ? ['sapMTextAreaGrow'] : [])])
const innerAttributes = computed(() => ({
  wrap: own.value.wrapping !== 'None' ? own.value.wrapping : undefined,
  rows: own.value.rows,
  cols: own.value.cols,
}))
const baseProps = computed(() => {
  const { rows: _rows, cols: _cols, height: _height, maxLength: _maxLength, showExceededText: _showExceededText, wrapping: _wrapping, valueLiveUpdate: _valueLiveUpdate, growing: _growing, growingMaxLines: _growingMaxLines, ...rest } = props
  return {
    ...rest,
    ...attrs,
    // InputBase normalizes a missing value to its default.
    modelValue: rest.modelValue ?? undefined,
    value: rest.value ?? undefined,
    id: controlId.value,
    ariaLabelledBy: ariaLabelledBy.value,
    // TextArea#_updateMaxLengthAttribute: the native limit is removed while the counter shows the excess.
    maxLength: own.value.showExceededText ? undefined : own.value.maxLength,
    containerRole: null,
    inputRole: undefined,
    inputAriaExpanded: undefined,
    innerTag: 'textarea' as const,
    innerClasses: innerClasses.value,
    innerAttributes: innerAttributes.value,
    innerInputStyle: textareaOverflow.value ? { overflowY: 'auto' as const } : undefined,
    commitOnEnter: false,
    updateManagedValueOnInput: own.value.valueLiveUpdate,
  }
})

// Growing: TextArea#_adjustContainerDimensions, #_setGrowingMaxHeight and #_updateOverflow.
const mirror = ref<HTMLElement | null>(null)
const mirrorMinHeight = ref<string>()
const mirrorMaxHeight = ref<string>()
const textareaOverflow = ref(false)
const isFirefox = typeof navigator !== 'undefined' && /Firefox|FxiOS/.test(navigator.userAgent)
// TextArea#_adjustContainerDimensions writes the value plus &nbsp; into the mirror.
const mirrorText = computed(() => `${liveValue.value}\u00A0`)
const mirrorStyle = computed(() => ({
  minHeight: mirrorMinHeight.value,
  maxHeight: mirrorMaxHeight.value,
  width: !props.width && own.value.cols !== 20 ? `${own.value.cols * 0.5}rem` : undefined,
}))
function lineHeight(textarea: HTMLElement) {
  const style = getComputedStyle(textarea)
  const value = Number.parseFloat(style.lineHeight)
  return Number.isNaN(value) ? 1.4 * Number.parseFloat(style.fontSize) : value
}
async function adjustContainerDimensions() {
  await nextTick()
  const textarea = baseRef.value?.getFocusDomRef() as HTMLElement | null | undefined
  if (!own.value.growing || !textarea || !mirror.value)
    return
  const line = lineHeight(textarea)
  mirrorMinHeight.value = `${own.value.rows * line}px`
  if (own.value.growingMaxLines > 0) {
    const style = getComputedStyle(mirror.value)
    let maxHeight = line * own.value.growingMaxLines + Number.parseFloat(style.paddingTop) + Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderBottomWidth)
    if (isFirefox)
      maxHeight += Number.parseFloat(style.paddingBottom)
    mirrorMaxHeight.value = `${maxHeight}px`
  }
  else {
    mirrorMaxHeight.value = undefined
  }
  await nextTick()
  updateOverflow()
}
function updateOverflow() {
  if (!mirror.value)
    return
  const maxHeight = Number.parseFloat(getComputedStyle(mirror.value).maxHeight)
  textareaOverflow.value = mirror.value.scrollHeight > maxHeight
}
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  void adjustContainerDimensions()
  if (typeof window !== 'undefined')
    window.addEventListener('resize', updateOverflow)
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => void adjustContainerDimensions())
    const root = baseRef.value?.getDomRef()
    if (root)
      resizeObserver.observe(root)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', updateOverflow)
  resizeObserver?.disconnect()
})
watch(() => [liveValue.value, own.value.growing, own.value.growingMaxLines, own.value.rows, own.value.cols], () => void adjustContainerDimensions())

function fireLiveChange(value: string) {
  emit('liveChange', { value, newValue: value })
}
function onInput(value: string, event: Event) {
  liveValue.value = value
  emit('input', value, event)
  fireLiveChange(value)
}
// TextArea#onValueRevertedByEscape
function onValueReverted(value: string) {
  liveValue.value = value
  fireLiveChange(value)
}
function onChange(value: string, event: Event) {
  liveValue.value = value
  emit('change', value, event)
}

let api!: Ui5TextAreaPublicApi
function setOwn<K extends OwnProperty>(name: K, value: Ui5TextAreaProps[K]) {
  ;(overrides as Record<string, unknown>)[name] = value
  emit('propertyChange', name, value)
  return api
}
function getValue() {
  return (baseRef.value?.getFocusDomRef() as HTMLTextAreaElement | null | undefined)?.value ?? baseRef.value?.getValue() ?? liveValue.value
}
function setValue(value: string) {
  baseRef.value?.setValue(value)
  liveValue.value = String(value ?? '')
  return api
}
// TextArea#setShowExceededText truncates the value to maxLength when the counter is switched off.
function setShowExceededText(value: boolean) {
  if (!value && own.value.maxLength)
    setValue(getValue().substring(0, own.value.maxLength))
  return setOwn('showExceededText', value)
}
const baseApi = () => baseRef.value
// Vue's exposed-instance proxy only reads keys present on the target, so InputBase methods
// commonly used by composites are listed explicitly; the rest resolve through the proxy.
const ownApi = {
  getId: () => controlId.value,
  getDomRef: () => baseApi()?.getDomRef() ?? null,
  getFocusDomRef: () => baseApi()?.getFocusDomRef() ?? null,
  focus: (options?: FocusOptions) => baseApi()?.focus(options),
  blur: () => (baseApi()?.getFocusDomRef() as HTMLElement | null | undefined)?.blur(),
  getValue,
  setValue,
  getRows: () => own.value.rows,
  setRows: (value: number) => setOwn('rows', value),
  getCols: () => own.value.cols,
  setCols: (value: number) => setOwn('cols', value),
  getHeight: () => own.value.height,
  setHeight: (value: string | null) => setOwn('height', value),
  getMaxLength: () => own.value.maxLength,
  setMaxLength: (value: number) => setOwn('maxLength', value),
  getShowExceededText: () => own.value.showExceededText,
  setShowExceededText,
  getWrapping: () => own.value.wrapping,
  setWrapping: (value: Ui5TextAreaWrapping) => setOwn('wrapping', value),
  getValueLiveUpdate: () => own.value.valueLiveUpdate,
  setValueLiveUpdate: (value: boolean) => setOwn('valueLiveUpdate', value),
  getGrowing: () => own.value.growing,
  setGrowing: (value: boolean) => setOwn('growing', value),
  getGrowingMaxLines: () => own.value.growingMaxLines,
  setGrowingMaxLines: (value: number) => setOwn('growingMaxLines', value),
  isA: (typeName: string | string[]) => (Array.isArray(typeName) ? typeName : [typeName]).includes('sap.m.TextArea') || Boolean(baseApi()?.isA(typeName)),
}
api = new Proxy(ownApi, {
  get(target, key, receiver) {
    if (Reflect.has(target, key))
      return Reflect.get(target, key, receiver)
    const value = baseApi()?.[key as keyof Ui5InputBasePublicApi]
    return typeof value === 'function' ? value.bind(baseApi()) : value
  },
}) as unknown as Ui5TextAreaPublicApi
defineExpose<Ui5TextAreaPublicApi>(api)
</script>

<template>
  <Ui5InputBase
    ref="baseRef"
    v-bind="baseProps"
    :class="outerClasses"
    :style="own.height ? { height: own.height } : undefined"
    @update:model-value="emit('update:modelValue', $event)"
    @update:value="emit('update:value', $event)"
    @input="onInput"
    @change="onChange"
    @value-reverted-by-escape="onValueReverted"
    @focus="emit('focus', $event)"
    @blur="emit('blur', $event)"
    @property-change="(property: string, value: unknown) => emit('propertyChange', property, value)"
  >
    <template v-if="own.growing" #beforeInput>
      <div :id="`${controlId}-hidden`" ref="mirror" class="sapMTextAreaMirror" :style="mirrorStyle">
        {{ mirrorText }}
      </div>
    </template>
    <template #overlay>
      <Ui5Text v-if="counterVisible" :id="counterId" class="sapMTextAreaCounter" :text="counterText" />
      <span v-else :id="`sap-ui-invisible-${counterId}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
    </template>
    <template v-if="$slots.formattedValueStateText" #formattedValueStateText>
      <slot name="formattedValueStateText" />
    </template>
  </Ui5InputBase>
</template>
