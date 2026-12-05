<script setup lang="ts">
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ObjectIdentifierProperty, Ui5ObjectIdentifierProps, Ui5ObjectIdentifierPublicApi, Ui5ObjectIdentifierTitlePressEvent } from './ui5ObjectIdentifier'
import { getUi5EmptyIndicatorText, useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, reactive, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Link from './Ui5Link.vue'
import { ui5ObjectIdentifierMetadata } from './ui5ObjectIdentifierMetadata'
import Ui5Text from './Ui5Text.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ObjectIdentifierProps>(), {
  title: null,
  text: null,
  badgeNotes: null,
  badgePeople: null,
  badgeAttachments: null,
  visible: true,
  titleActive: false,
  reactiveAreaMode: 'Inline',
  textDirection: 'Inherit',
  emptyIndicatorMode: 'Off',
  tooltip: null,
  ariaLabelledBy: () => [],
})
const emit = defineEmits<{
  'update:title': [value: string | null]
  'update:text': [value: string | null]
  'update:badgeNotes': [value: boolean | null]
  'update:badgePeople': [value: boolean | null]
  'update:badgeAttachments': [value: boolean | null]
  'update:visible': [value: boolean]
  'update:titleActive': [value: boolean]
  'update:reactiveAreaMode': [value: Ui5ObjectIdentifierProps['reactiveAreaMode']]
  'update:textDirection': [value: Ui5ObjectIdentifierProps['textDirection']]
  'update:emptyIndicatorMode': [value: Ui5ObjectIdentifierProps['emptyIndicatorMode']]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
  'update:ariaLabelledBy': [value: string[]]
  'titlePress': [event: Ui5ObjectIdentifierTitlePressEvent]
}>()
const localeLanguage = useUi5LocaleLanguage()
const emptyIndicatorText = computed(() => getUi5EmptyIndicatorText(localeLanguage.value))

const generatedId = useId()
const values = reactive({ ...props })
const root = ref<HTMLElement | null>(null)
const tooltipValue = shallowRef<Ui5ElementTooltip>(toRawTooltip(props.tooltip ?? null))
const layoutDataValue = shallowRef<unknown>(toRaw(props.layoutData ?? null))
watch(() => ({ ...props, ariaLabelledBy: [...props.ariaLabelledBy] }), (value) => {
  Object.assign(values, value)
  tooltipValue.value = toRawTooltip(value.tooltip ?? null)
  layoutDataValue.value = toRaw(value.layoutData ?? null)
})
function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}
const tooltipText = computed(() => getTooltipText(tooltipValue.value) || '')

const id = computed(() => values.id || `ui5-object-identifier-${generatedId}`)
const hasTopRow = computed(() => Boolean(values.title || values.badgeNotes || values.badgePeople || values.badgeAttachments))
const titleActive = computed(() => values.titleActive && Boolean(values.title))
const textBelow = computed(() => Boolean(values.title && values.text))
const empty = computed(() => values.emptyIndicatorMode !== 'Off' && !values.text)
const icons = computed(() => [
  values.badgeAttachments ? { name: 'attachment', label: 'Attachments' } : null,
  values.badgeNotes ? { name: 'notes', label: 'Notes' } : null,
  values.badgePeople ? { name: 'group', label: 'People' } : null,
].filter((item): item is { name: string, label: string } => item !== null).map(item => ({ ...item, icon: sapIconRegistry[item.name] })))

function getProperty(name: Ui5ObjectIdentifierProperty) {
  return values[name] as string | boolean | null
}

let publicApi!: Ui5ObjectIdentifierPublicApi
function setProperty(name: Ui5ObjectIdentifierProperty, value: string | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}

function fireTitlePress(event: MouseEvent | KeyboardEvent | Ui5ObjectIdentifierTitlePressEvent['originalEvent']) {
  if (titleActive.value)
    emit('titlePress', { domRef: root.value?.querySelector<HTMLElement>('.sapMObjectIdentifierTitle .sapMLnk') ?? null, originalEvent: event })
  return publicApi
}

function updateAssociation(value: string[]) {
  values.ariaLabelledBy = value
  emit('update:ariaLabelledBy', [...value])
}

function setLayoutData(value: unknown) {
  layoutDataValue.value = toRaw(value ?? null)
  emit('update:layoutData', layoutDataValue.value)
  return publicApi
}

function getAggregation(name: 'tooltip'): Ui5ElementTooltip
function getAggregation(name: 'layoutData'): unknown
function getAggregation(name: string): unknown
function getAggregation(name: string): unknown {
  if (name === 'tooltip')
    return tooltipValue.value
  if (name === 'layoutData')
    return layoutDataValue.value
  return null
}

function setAggregation(name: string, value: unknown) {
  if (name === 'tooltip')
    return publicApi.setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.ObjectIdentifier`)
}

function removeAggregation(name: string, value?: unknown) {
  if (name !== 'tooltip' && name !== 'layoutData')
    return null
  const current = name === 'tooltip' ? tooltipValue.value : layoutDataValue.value
  if (current == null || (value !== undefined && value !== current))
    return null
  if (name === 'tooltip')
    publicApi.setTooltip(null)
  else
    setLayoutData(null)
  return current
}

function destroyAggregation(name: string) {
  if (name !== 'tooltip' && name !== 'layoutData')
    throw new Error(`Aggregation "${name}" does not exist in sap.m.ObjectIdentifier`)
  const removed = removeAggregation(name) as { destroy?: () => unknown } | null
  removed?.destroy?.()
  return publicApi
}

publicApi = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getTitleDomRef: () => root.value?.querySelector<HTMLElement>('.sapMObjectIdentifierTitle .sapMLnk, .sapMObjectIdentifierTitle .sapMText') ?? null,
  getMetadata: () => ui5ObjectIdentifierMetadata,
  isA: name => ui5ObjectIdentifierMetadata.isA(name),
  toString: () => `Element sap.m.ObjectIdentifier#${id.value}`,
  getProperty,
  setProperty,
  getTitle: () => values.title,
  setTitle: value => setProperty('title', value),
  getText: () => values.text,
  setText: value => setProperty('text', value),
  getBadgeNotes: () => values.badgeNotes ?? false,
  setBadgeNotes: value => setProperty('badgeNotes', value),
  getBadgePeople: () => values.badgePeople ?? false,
  setBadgePeople: value => setProperty('badgePeople', value),
  getBadgeAttachments: () => values.badgeAttachments ?? false,
  setBadgeAttachments: value => setProperty('badgeAttachments', value),
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getTitleActive: () => values.titleActive,
  setTitleActive: value => setProperty('titleActive', value),
  getReactiveAreaMode: () => values.reactiveAreaMode,
  setReactiveAreaMode: value => setProperty('reactiveAreaMode', value),
  getTextDirection: () => values.textDirection,
  setTextDirection: value => setProperty('textDirection', value),
  getEmptyIndicatorMode: () => values.emptyIndicatorMode,
  setEmptyIndicatorMode: value => setProperty('emptyIndicatorMode', value),
  getTooltip: () => tooltipValue.value,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value) ?? (tooltipValue.value == null ? '' : undefined),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  setTooltip: (value) => {
    tooltipValue.value = toRawTooltip(value)
    values.tooltip = getTooltipAsString(tooltipValue.value) ?? null
    emit('update:tooltip', tooltipValue.value)
    return publicApi
  },
  destroyTooltip: () => publicApi.setTooltip(null),
  getLayoutData: () => layoutDataValue.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getAggregation,
  setAggregation,
  removeAggregation,
  destroyAggregation,
  getAriaLabelledBy: () => [...values.ariaLabelledBy],
  addAriaLabelledBy: (id) => {
    if (!values.ariaLabelledBy.includes(id))
      updateAssociation([...values.ariaLabelledBy, id])
    return publicApi
  },
  removeAriaLabelledBy: (id) => {
    const index = typeof id === 'number' ? id : values.ariaLabelledBy.indexOf(id)
    if (index < 0 || index >= values.ariaLabelledBy.length)
      return null
    const [removed] = values.ariaLabelledBy.splice(index, 1)
    emit('update:ariaLabelledBy', [...values.ariaLabelledBy])
    return removed
  },
  removeAllAriaLabelledBy: () => {
    const removed = [...values.ariaLabelledBy]
    updateAssociation([])
    return removed
  },
  getAccessibilityInfo: () => ({ type: values.title || values.text ? 'Object Identifier' : '', description: `${values.title ?? ''} ${values.text ?? ''}`.trim(), focusable: titleActive.value }),
  fireTitlePress,
}
defineExpose(withUi5ControlBase(publicApi, ui5ObjectIdentifierMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    v-if="values.visible"
    v-bind="$attrs"
    :id="id"
    ref="root"
    class="sapMObjectIdentifier"
    :title="tooltipText || undefined"
  >
    <div class="sapMObjectIdentifierTopRow" :style="hasTopRow ? undefined : { display: 'none' }">
      <div :id="`${id}-title`" class="sapMObjectIdentifierTitle">
        <slot name="title" :title="values.title" :active="titleActive" :press="fireTitlePress">
          <Ui5Link
            v-if="titleActive"
            :id="`${id}-link`"
            :text="values.title ?? ''"
            :reactive-area-mode="values.reactiveAreaMode"
            :aria-labelled-by="values.ariaLabelledBy"
            @press="fireTitlePress"
          />
          <Ui5Text v-else-if="values.title" :id="`${id}-txt`" :text="values.title" />
        </slot>
      </div>
      <div class="sapMObjectIdentifierIcons">
        <span v-for="item in icons" :key="item.name" class="sapMObjectIdentifierIconSpan" aria-hidden="true">
          <span class="sapUiIcon" :class="{ sapUiIconMirrorInRTL: item.icon && !item.icon.suppressMirroring }" :data-sap-ui-icon-content="item.icon?.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
        </span>
      </div>
    </div>
    <span v-if="empty" class="sapMEmptyIndicator" :class="{ sapMEmptyIndicatorAuto: values.emptyIndicatorMode === 'Auto' }"><span aria-hidden="true">–</span><span class="sapUiPseudoInvisibleText">{{ emptyIndicatorText }}</span></span>
    <div v-else :id="`${id}-text`" class="sapMObjectIdentifierText" :class="{ sapMObjectIdentifierTextBellow: textBelow }">
      <Ui5Text v-if="values.text" :text="values.text" :text-direction="values.textDirection" />
    </div>
  </div>
</template>

<style>
.sapMObjectIdentifierIcons {
  display: inline-block;
  overflow: hidden;
  color: var(--sapContent_NonInteractiveIconColor);
  font-size: 1rem;
  text-align: right;
  vertical-align: middle;
}
.sapMObjectIdentifierIconSpan {
  padding: 0 0 0 0.5rem;
}
.sapMObjectIdentifierTitle .sapMLnk .sapMLnkText,
.sapMObjectIdentifierTitle .sapMText {
  display: inline;
  overflow: visible;
  font-size: 1rem;
  font-weight: bold;
  white-space: normal;
  word-break: break-word;
}
.sapMObjectIdentifierTitle .sapMText {
  color: var(--sapGroup_TitleTextColor);
}
.sapMObjectIdentifierTitle .sapMLnk {
  color: var(--sapLinkColor);
}
.sapMObjectIdentifierText .sapMText,
.sapMObjectIdentifierText,
.sapMObjectIdentifier {
  color: var(--sapContent_LabelColor);
}
.sapMObjectIdentifierText {
  padding-top: 0;
  font-size: 0.875rem;
}
.sapMObjectIdentifierTextBellow {
  margin-top: 0.5rem;
}
.sapMObjectIdentifierTitle {
  display: inline;
}
.sapMObjectIdentifier .sapMEmptyIndicator.sapMEmptyIndicatorAuto {
  display: none;
}
.sapMShowEmpty-CTX .sapMObjectIdentifier .sapMEmptyIndicator.sapMEmptyIndicatorAuto {
  display: inline-block;
}
</style>
