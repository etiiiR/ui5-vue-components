<script setup lang="ts">
import type { Ui5FeedInputAction, Ui5FeedInputPostEvent, Ui5FeedInputProps, Ui5FeedInputPublicApi } from './ui5FeedInput'
import type { Ui5TextAreaPublicApi } from './ui5TextArea'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, onMounted, onUpdated, ref, useId, watch } from 'vue'
import Ui5Avatar from './Ui5Avatar.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5FeedInputMessages } from './ui5FeedInputMessages'
import { ui5FeedInputMetadata } from './ui5FeedInputMetadata'
import { sanitizeUi5FormattedText } from './ui5FormattedTextPolicy'
import Ui5TextArea from './Ui5TextArea.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5FeedInputProps>(), {
  id: undefined,
  visible: true,
  enabled: true,
  rows: 2,
  showExceededText: false,
  maxLength: 0,
  growing: false,
  growingMaxLines: 0,
  placeholder: undefined,
  value: null,
  icon: null,
  iconDisplayShape: 'Circle',
  iconInitials: '',
  iconSize: 'M',
  showIcon: true,
  iconDensityAware: true,
  buttonTooltip: undefined,
  ariaLabelForPicture: null,
  actions: () => [],
})
const emit = defineEmits<{
  'post': [event: Ui5FeedInputPostEvent]
  'update:visible': [value: boolean]
  'update:enabled': [value: boolean]
  'update:rows': [value: number]
  'update:showExceededText': [value: boolean]
  'update:maxLength': [value: number]
  'update:growing': [value: boolean]
  'update:growingMaxLines': [value: number]
  'update:placeholder': [value: string]
  'update:value': [value: string | null]
  'update:icon': [value: string | null]
  'update:iconDisplayShape': [value: Ui5FeedInputProps['iconDisplayShape']]
  'update:iconInitials': [value: string]
  'update:iconSize': [value: Ui5FeedInputProps['iconSize']]
  'update:showIcon': [value: boolean]
  'update:iconDensityAware': [value: boolean]
  'update:buttonTooltip': [value: string | null]
  'update:ariaLabelForPicture': [value: string | null]
  'update:actions': [value: Ui5FeedInputAction[]]
}>()
const messages = useUi5Messages(ui5FeedInputMessages)
const generatedId = useId()
const root = ref<HTMLElement | null>(null)
const textAreaControl = ref<Ui5TextAreaPublicApi | null>(null)
// placeholder / buttonTooltip stay `undefined` until set, so the localized default applies (`null` means none).
const values = ref<Required<Omit<Ui5FeedInputProps, 'id' | 'actions' | 'placeholder' | 'buttonTooltip'>> & { actions: Ui5FeedInputAction[], placeholder: string | null | undefined, buttonTooltip: string | null | undefined }>({
  visible: props.visible,
  enabled: props.enabled,
  rows: props.rows,
  showExceededText: props.showExceededText,
  maxLength: props.maxLength,
  growing: props.growing,
  growingMaxLines: props.growingMaxLines,
  placeholder: props.placeholder,
  value: props.value,
  icon: props.icon,
  iconDisplayShape: props.iconDisplayShape,
  iconInitials: props.iconInitials,
  iconSize: props.iconSize,
  showIcon: props.showIcon,
  iconDensityAware: props.iconDensityAware,
  buttonTooltip: props.buttonTooltip,
  ariaLabelForPicture: props.ariaLabelForPicture,
  actions: [...props.actions],
})
const controlId = computed(() => props.id || `ui5-feed-input-${generatedId}`)
// An unset placeholder / buttonTooltip falls back to the localized SAP default (null still means none).
const placeholderText = computed(() => values.value.placeholder === undefined ? messages.value.placeholder : values.value.placeholder)
const buttonTooltipText = computed(() => values.value.buttonTooltip === undefined ? messages.value.submit : values.value.buttonTooltip)
const normalizedRows = computed(() => Math.max(2, Math.min(15, Math.trunc(values.value.rows || 2))))
const normalizedGrowingMaxLines = computed(() => values.value.growingMaxLines === 0 ? 0 : Math.max(normalizedRows.value, Math.min(15, Math.trunc(values.value.growingMaxLines))))
const manualPostEnabled = ref<boolean | undefined>(undefined)
const canPost = computed(() => values.value.enabled && (manualPostEnabled.value ?? Boolean(values.value.value?.trim())))
const validAction = computed(() => values.value.actions[0]?.icon ? values.value.actions[0] : null)
let publicApi!: Ui5FeedInputPublicApi

watch(() => props.enabled, value => values.value.enabled = value)
watch(() => props.visible, value => values.value.visible = value)
watch(() => props.rows, value => values.value.rows = value)
watch(() => props.showExceededText, value => values.value.showExceededText = value)
watch(() => props.maxLength, value => values.value.maxLength = value)
watch(() => props.growing, value => values.value.growing = value)
watch(() => props.growingMaxLines, value => values.value.growingMaxLines = value)
watch(() => props.placeholder, value => values.value.placeholder = value)
watch(() => props.value, (value) => {
  values.value.value = value
  manualPostEnabled.value = undefined
})
watch(() => props.icon, value => values.value.icon = value)
watch(() => props.iconDisplayShape, value => values.value.iconDisplayShape = value)
watch(() => props.iconInitials, value => values.value.iconInitials = value)
watch(() => props.iconSize, value => values.value.iconSize = value)
watch(() => props.showIcon, value => values.value.showIcon = value)
watch(() => props.iconDensityAware, value => values.value.iconDensityAware = value)
watch(() => props.buttonTooltip, value => values.value.buttonTooltip = value)
watch(() => props.ariaLabelForPicture, value => values.value.ariaLabelForPicture = value)
watch(() => props.actions, value => values.value.actions = [...value])

function update<K extends Exclude<keyof Ui5FeedInputProps, 'id'>>(name: K, value: Ui5FeedInputProps[K]) {
  if (name === 'rows') {
    const rows = Math.max(2, Math.min(15, Math.trunc(Number(value) || 2)))
    values.value.rows = rows
    emit('update:rows', rows)
    if (values.value.growingMaxLines !== 0 && values.value.growingMaxLines < rows) {
      values.value.growingMaxLines = rows
      emit('update:growingMaxLines', rows)
    }
    return publicApi
  }
  if (name === 'growingMaxLines') {
    const lines = Number(value) === 0 ? 0 : Math.max(normalizedRows.value, Math.min(15, Math.trunc(Number(value))))
    values.value.growingMaxLines = lines
    emit('update:growingMaxLines', lines)
    return publicApi
  }
  if (name === 'actions') {
    values.value.actions = [...(value as Ui5FeedInputAction[] ?? [])]
    emit('update:actions', [...values.value.actions])
    return publicApi
  }
  ;(values.value as Record<string, unknown>)[name] = value
  ;(emit as (event: string, value: unknown) => void)(`update:${name}`, value)
  return publicApi
}

function setValue(value: string | null) {
  manualPostEnabled.value = undefined
  return update('value', value)
}

function setVisible(value: boolean) {
  values.value.visible = value
  emit('update:visible', value)
  return publicApi
}

function setRows(value: number) {
  return update('rows', value)
}

function enablePostButton(value?: boolean) {
  manualPostEnabled.value = value
  if (value === false && values.value.value?.trim())
    manualPostEnabled.value = true
  return publicApi
}

function makePostEvent(value: string): Ui5FeedInputPostEvent {
  const parameters = Object.freeze({ value })
  return { type: 'post', target: publicApi, parameters, getId: () => 'post', getSource: () => publicApi, getParameter: name => name === 'value' ? parameters.value : undefined, getParameters: () => parameters }
}

function firePost(parameters: { value?: string } = {}) {
  const value = sanitizeUi5FormattedText(parameters.value ?? values.value.value ?? '')
  textAreaControl.value?.focus()
  emit('post', makePostEvent(value))
  setValue(null)
  return publicApi
}

function getProperty(name: keyof Ui5FeedInputProps) {
  return name === 'id' ? controlId.value : name === 'actions' ? [...values.value.actions] : name === 'placeholder' ? placeholderText.value : name === 'buttonTooltip' ? buttonTooltipText.value : values.value[name]
}

function setProperty(name: keyof Ui5FeedInputProps, value: unknown) {
  if (name === 'id')
    return publicApi
  if (name === 'value')
    return setValue(value as string | null)
  return update(name, value as never)
}

function addAction(value: Ui5FeedInputAction) {
  values.value.actions.push(value)
  emit('update:actions', [...values.value.actions])
  return publicApi
}

function insertAction(value: Ui5FeedInputAction, index: number) {
  values.value.actions.splice(Math.max(0, Math.min(index, values.value.actions.length)), 0, value)
  emit('update:actions', [...values.value.actions])
  return publicApi
}

function removeAction(value: number | Ui5FeedInputAction) {
  const index = typeof value === 'number' ? value : values.value.actions.indexOf(value)
  if (index < 0 || index >= values.value.actions.length)
    return null
  const [removed] = values.value.actions.splice(index, 1)
  emit('update:actions', [...values.value.actions])
  return removed ?? null
}

function removeAllActions() {
  const removed = [...values.value.actions]
  values.value.actions = []
  emit('update:actions', [])
  return removed
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5FeedInputMetadata,
  isA: name => ui5FeedInputMetadata.isA(name),
  toString: () => `Element sap.m.FeedInput#${controlId.value}`,
  getVisible: () => values.value.visible,
  setVisible,
  getEnabled: () => values.value.enabled,
  setEnabled: value => update('enabled', value),
  getRows: () => normalizedRows.value,
  setRows,
  getShowExceededText: () => values.value.showExceededText,
  setShowExceededText: value => update('showExceededText', value),
  getMaxLength: () => values.value.maxLength,
  setMaxLength: value => update('maxLength', Math.max(0, Math.trunc(value))),
  getGrowing: () => values.value.growing,
  setGrowing: value => update('growing', value),
  getGrowingMaxLines: () => normalizedGrowingMaxLines.value,
  setGrowingMaxLines: value => update('growingMaxLines', value),
  getPlaceholder: () => placeholderText.value,
  setPlaceholder: value => update('placeholder', value),
  getValue: () => values.value.value,
  setValue,
  getIcon: () => values.value.icon,
  setIcon: value => update('icon', value),
  getIconDisplayShape: () => values.value.iconDisplayShape,
  setIconDisplayShape: value => update('iconDisplayShape', value),
  getIconInitials: () => values.value.iconInitials,
  setIconInitials: value => update('iconInitials', value),
  getIconSize: () => values.value.iconSize,
  setIconSize: value => update('iconSize', value),
  getShowIcon: () => values.value.showIcon,
  setShowIcon: value => update('showIcon', value),
  getIconDensityAware: () => values.value.iconDensityAware,
  setIconDensityAware: value => update('iconDensityAware', value),
  getButtonTooltip: () => buttonTooltipText.value,
  setButtonTooltip: value => update('buttonTooltip', value),
  getAriaLabelForPicture: () => values.value.ariaLabelForPicture,
  setAriaLabelForPicture: value => update('ariaLabelForPicture', value),
  getProperty,
  setProperty,
  enablePostButton,
  firePost,
  getActions: () => [...values.value.actions],
  addAction,
  insertAction,
  removeAction,
  removeAllActions,
} as Ui5FeedInputPublicApi

function moveCounter() {
  const counter = root.value?.querySelector('.sapMTextAreaCounter')
  const counterContainer = root.value?.querySelector('.sapMFeedInCounter')
  if (counter && counterContainer)
    counterContainer.appendChild(counter)
}
onMounted(moveCounter)
onUpdated(moveCounter)
defineExpose(withUi5ControlBase(publicApi, ui5FeedInputMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span v-if="!values.visible" :id="`sap-ui-invisible-${controlId}`" :data-sap-ui="`sap-ui-invisible-${controlId}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
  <div v-else :id="controlId" ref="root" class="sapMFeedInBase" :class="$attrs.class" role="group" :aria-label="messages.ariaLabel" v-bind="$attrs">
    <div :id="`${controlId}-outerContainer`" class="sapMFeedIn" :class="{ sapMFeedInNoIcon: !values.showIcon, sapMFeedInDisabled: !values.enabled }">
      <figure v-if="values.showIcon" :id="`${controlId}-figure`" class="sapMFeedInFigure">
        <Ui5Avatar
          :id="`${controlId}-icon`"
          class="sapMFeedInImage"
          :class="{ sapMFeedInImageBgColor: !!values.icon }"
          :src="values.icon"
          :initials="values.iconInitials"
          :display-shape="values.iconDisplayShape"
          :display-size="values.iconSize"
          decorative
        />
      </figure>
      <div :id="`${controlId}-container`" class="sapMFeedInContainer" :class="{ sapMFeedInAcitonButtonContainer: !!validAction }">
        <Ui5TextArea
          :id="`${controlId}-textArea`"
          ref="textAreaControl"
          :value="values.value"
          :rows="normalizedRows"
          :max-length="values.maxLength"
          :show-exceeded-text="values.showExceededText"
          :placeholder="placeholderText"
          :growing="values.growing"
          :growing-max-lines="normalizedGrowingMaxLines"
          :enabled="values.enabled"
          :value-live-update="true"
          @live-change="event => { values.value = event.value; manualPostEnabled = undefined; emit('update:value', event.value) }"
        />
        <Ui5Button
          v-if="validAction"
          :id="validAction.id || `${controlId}-action`"
          class="sapMFeedInActionButton"
          :icon="validAction.icon"
          :tooltip="validAction.tooltip"
          :enabled="values.enabled && validAction.enabled !== false"
          type="Default"
        />
        <Ui5Button
          :id="`${controlId}-button`"
          icon="sap-icon://paper-plane"
          :tooltip="buttonTooltipText || undefined"
          :enabled="canPost"
          type="Default"
          @press="firePost()"
        />
      </div>
    </div>
    <!-- FeedInputRenderer: the counter container follows -outerContainer (sapMFeedIn) inside sapMFeedInBase. -->
    <div :id="`${controlId}-counterContainer`" class="sapMFeedInCounter" aria-live="polite" />
  </div>
</template>
