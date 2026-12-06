<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5LinkAccessibilityInfo, Ui5LinkPressEvent, Ui5LinkProperty, Ui5LinkProps, Ui5LinkPublicApi } from './ui5Link'
import { getUi5EmptyIndicatorText, useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { useUi5PropState } from './internal/useUi5PropState'
import { withUi5ControlBase } from './ui5ControlBase'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5LinkMetadata } from './ui5LinkMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5LinkProps>(), {
  id: undefined,
  visible: true,
  text: '',
  icon: '',
  endIcon: '',
  enabled: true,
  target: null,
  rel: null,
  width: null,
  href: null,
  validateUrl: false,
  wrapping: false,
  textAlign: 'Initial',
  textDirection: 'Inherit',
  subtle: false,
  emphasized: false,
  ariaHasPopup: 'None',
  accessibleRole: 'Default',
  reactiveAreaMode: 'Inline',
  emptyIndicatorMode: 'Off',
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  tooltip: null,
})

const emit = defineEmits<{
  'press': [event: Ui5LinkPressEvent]
  'update:text': [value: string]
  'update:visible': [value: boolean]
  'update:icon': [value: string]
  'update:endIcon': [value: string]
  'update:enabled': [value: boolean]
  'update:target': [value: string | null]
  'update:rel': [value: string | null]
  'update:width': [value: string | null]
  'update:href': [value: string | null]
  'update:validateUrl': [value: boolean]
  'update:wrapping': [value: boolean]
  'update:textAlign': [value: Ui5LinkProps['textAlign']]
  'update:textDirection': [value: Ui5LinkProps['textDirection']]
  'update:subtle': [value: boolean]
  'update:emphasized': [value: boolean]
  'update:ariaHasPopup': [value: Ui5LinkProps['ariaHasPopup']]
  'update:accessibleRole': [value: Ui5LinkProps['accessibleRole']]
  'update:reactiveAreaMode': [value: Ui5LinkProps['reactiveAreaMode']]
  'update:emptyIndicatorMode': [value: Ui5LinkProps['emptyIndicatorMode']]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:ariaLabelledBy': [value: Ui5LinkProps['ariaLabelledBy']]
  'update:ariaDescribedBy': [value: Ui5LinkProps['ariaDescribedBy']]
}>()
const generatedId = useId()
const localeLanguage = useUi5LocaleLanguage()
const emptyIndicatorText = computed(() => getUi5EmptyIndicatorText(localeLanguage.value))
const root = ref<HTMLAnchorElement | null>(null)
const styleClasses = ref<string[]>([])
const values = useUi5PropState(props)
const tooltipValue = shallowRef<Ui5ElementTooltip>(toRawTooltip(props.tooltip ?? null))
watch(() => props.tooltip, value => tooltipValue.value = toRawTooltip(value ?? null))

function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}
const tooltipText = computed(() => getTooltipText(tooltipValue.value))

const controlId = computed(() => values.id || `ui5-link-${generatedId}`)
const isButton = computed(() => values.accessibleRole === 'Button')
const validHref = computed(() => {
  if (!values.href)
    return false
  if (!values.validateUrl)
    return true
  try {
    const url = new URL(values.href, typeof window === 'undefined' ? 'https://localhost/' : window.location.href)
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)
  }
  catch {
    return false
  }
})
const domHref = computed(() => isButton.value ? undefined : values.enabled && validHref.value ? values.href! : '#')
const computedRel = computed(() => {
  const explicitRel = typeof values.rel === 'string' ? values.rel.trim() : values.rel
  if (!explicitRel && values.target && values.target !== '_self')
    return 'noopener noreferrer'
  return explicitRel || undefined
})
const labelIds = computed(() => {
  const ids = values.ariaLabelledBy.map(associationId).filter(Boolean)
  if (ids.length && !ids.includes(controlId.value))
    ids.push(controlId.value)
  return ids.join(' ') || undefined
})
const describedByIds = computed(() => values.ariaDescribedBy.map(associationId).filter(Boolean).join(' ') || undefined)
const alignStyle = computed<CSSProperties['textAlign']>(() => ({ Initial: undefined, Begin: 'start', Center: 'center', End: 'end', Left: 'left', Right: 'right' }[values.textAlign] as CSSProperties['textAlign']))
const ariaHasPopupValue = computed((): 'dialog' | 'grid' | 'listbox' | 'menu' | 'tree' | 'true' | 'false' | undefined => {
  if (values.ariaHasPopup === 'None')
    return undefined
  return values.ariaHasPopup.toLowerCase() as 'dialog' | 'grid' | 'listbox' | 'menu' | 'tree' | 'true' | 'false'
})
const showEmpty = computed(() => values.emptyIndicatorMode !== 'Off' && !values.text)
const rootStyle = computed<CSSProperties>(() => ({ width: values.width || undefined, textAlign: alignStyle.value }))
const iconInfo = computed(() => values.icon.startsWith('sap-icon://') ? sapIconRegistry[values.icon.slice('sap-icon://'.length).split('/').at(-1) ?? ''] : undefined)
const endIconInfo = computed(() => values.endIcon.startsWith('sap-icon://') ? sapIconRegistry[values.endIcon.slice('sap-icon://'.length).split('/').at(-1) ?? ''] : undefined)
let publicApi!: Ui5LinkPublicApi

function addStyleClass(name: string) {
  if (!styleClasses.value.includes(name))
    styleClasses.value = [...styleClasses.value, name]
  return publicApi
}

function removeStyleClass(name: string) {
  styleClasses.value = styleClasses.value.filter(value => value !== name)
  return publicApi
}

function hasStyleClass(name: string) {
  return styleClasses.value.includes(name)
}

function toggleStyleClass(name: string, force?: boolean) {
  return (force ?? !hasStyleClass(name)) ? addStyleClass(name) : removeStyleClass(name)
}

function associationId(value: string | { getId: () => string }) {
  return typeof value === 'string' ? value : value?.getId?.() ?? ''
}

function makePressEvent(source?: Pick<MouseEvent, 'ctrlKey' | 'metaKey'>): Ui5LinkPressEvent {
  const parameters = Object.freeze({ ctrlKey: Boolean(source?.ctrlKey), metaKey: Boolean(source?.metaKey) })
  const event: Ui5LinkPressEvent = {
    type: 'press',
    target: publicApi,
    parameters,
    defaultPrevented: false,
    preventDefault() { event.defaultPrevented = true },
    getId: () => 'press',
    getSource: () => publicApi,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
  }
  return event
}

function firePress(source?: Pick<MouseEvent, 'ctrlKey' | 'metaKey'>) {
  if (values.enabled)
    emit('press', makePressEvent(source))
  return publicApi
}

function onClick(event: MouseEvent) {
  if (!values.enabled || isButton.value || !validHref.value || !values.href)
    event.preventDefault()
  if (values.enabled) {
    const pressEvent = makePressEvent(event)
    emit('press', pressEvent)
    if (pressEvent.defaultPrevented)
      event.preventDefault()
  }
}

let spacePressed = false
let spaceCanceled = false
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && values.enabled && isButton.value) {
    event.preventDefault()
    root.value?.click()
  }
  else if (event.key === ' ' && values.enabled) {
    if (!spacePressed)
      spaceCanceled = false
    spacePressed = true
    event.preventDefault()
    root.value?.classList.add('sapMLnkPressed')
  }
  else if ((event.key === 'Escape' || event.key === 'Shift') && spacePressed) {
    spaceCanceled = true
    root.value?.classList.remove('sapMLnkPressed')
  }
  else if (spacePressed) {
    event.preventDefault()
  }
}

function onKeyup(event: KeyboardEvent) {
  if (event.key === ' ' && spacePressed) {
    const shouldFire = values.enabled && !spaceCanceled
    spacePressed = false
    spaceCanceled = false
    root.value?.classList.remove('sapMLnkPressed')
    event.preventDefault()
    if (shouldFire)
      root.value?.click()
  }
}

function setProperty(name: Ui5LinkProperty, value: string | boolean | null) {
  if (name === 'tooltip')
    return setTooltip(value as string | null)
  const normalized = name === 'visible' ? value == null ? true : Boolean(value) : value
  Object.assign(values, { [name]: normalized })
  emit(`update:${name}` as never, normalized as never)
  return publicApi
}

function setIcon(value: string) {
  if (value.startsWith('sap-icon://') && sapIconRegistry[value.slice('sap-icon://'.length).split('/').at(-1) ?? ''])
    return setProperty('icon', value)
  return publicApi
}

function setEndIcon(value: string) {
  if (!value || (value.startsWith('sap-icon://') && sapIconRegistry[value.slice('sap-icon://'.length).split('/').at(-1) ?? '']))
    return setProperty('endIcon', value)
  return publicApi
}

function getProperty(name: Ui5LinkProperty) {
  return values[name] as string | boolean | null
}

function setAssociations(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: Ui5LinkProps['ariaLabelledBy']) {
  const associationValues = [...(value ?? [])]
  Object.assign(values, { [name]: associationValues })
  emit(`update:${name}` as never, associationValues as never)
  return publicApi
}

function addAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: string | { getId: () => string }) {
  const associations = [...values[name]]
  if (!associations.some(item => associationId(item) === associationId(value)))
    associations.push(value)
  return setAssociations(name, associations)
}

function removeAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: string | { getId: () => string }) {
  return setAssociations(name, values[name].filter(item => associationId(item) !== associationId(value)))
}

function setText(value: string) {
  return setProperty('text', value)
}
function setHref(value: string | null) {
  return setProperty('href', value)
}
function setEnabled(value: boolean) {
  return setProperty('enabled', value)
}
function setWrapping(value: boolean) {
  return setProperty('wrapping', value)
}
function getTabindex() {
  return values.text && values.enabled ? '0' : '-1'
}
function getAccessibilityInfo(): Ui5LinkAccessibilityInfo {
  const role = isButton.value ? 'button' : 'link'
  const type = values.text ? (isButton.value ? 'Button' : 'Link') : undefined
  const description = [values.text, values.emphasized ? 'Emphasized' : '', values.subtle ? 'Subtle' : ''].filter(Boolean).join(' ')
  return { role, type, description, focusable: values.enabled, enabled: values.enabled }
}
function setTooltip(value: Ui5ElementTooltip) {
  tooltipValue.value = toRawTooltip(value)
  values.tooltip = getTooltipAsString(tooltipValue.value) ?? null
  emit('update:tooltip', tooltipValue.value)
  return publicApi
}

function getAggregation(name: string) {
  return name === 'tooltip' ? tooltipValue.value : null
}

function setAggregation(name: string, value: Ui5ElementTooltip) {
  if (name !== 'tooltip')
    throw new Error(`Aggregation "${name}" does not exist in sap.m.Link`)
  return setTooltip(value)
}

function removeAggregation(name: string, value?: unknown) {
  if (name !== 'tooltip')
    return null
  const current = tooltipValue.value
  if (current == null || (value !== undefined && value !== current))
    return null
  setTooltip(null)
  return current
}

function destroyAggregation(name: string) {
  if (name !== 'tooltip')
    return publicApi
  const removed = removeAggregation(name) as { destroy?: () => unknown } | null
  removed?.destroy?.()
  return publicApi
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  addStyleClass,
  removeStyleClass,
  hasStyleClass,
  toggleStyleClass,
  getVisible: () => values.visible ?? true,
  setVisible: value => setProperty('visible', value),
  getMetadata: () => ui5LinkMetadata,
  isA: name => ui5LinkMetadata.isA(name),
  toString: () => `Element sap.m.Link#${controlId.value}`,
  getProperty,
  setProperty,
  focus: () => root.value?.focus(),
  getAccessKeysFocusTarget: () => root.value,
  getText: () => values.text,
  setText,
  getIcon: () => values.icon,
  setIcon,
  getEndIcon: () => values.endIcon,
  setEndIcon,
  getHref: () => values.href,
  setHref,
  getEnabled: () => values.enabled,
  setEnabled,
  getWrapping: () => values.wrapping,
  setWrapping,
  getTarget: () => values.target,
  setTarget: value => setProperty('target', value),
  getRel: () => values.rel,
  setRel: value => setProperty('rel', value),
  getWidth: () => values.width,
  setWidth: value => setProperty('width', value),
  getValidateUrl: () => values.validateUrl,
  setValidateUrl: value => setProperty('validateUrl', value),
  getTextAlign: () => values.textAlign,
  setTextAlign: value => setProperty('textAlign', value),
  getTextDirection: () => values.textDirection,
  setTextDirection: value => setProperty('textDirection', value),
  getSubtle: () => values.subtle,
  setSubtle: value => setProperty('subtle', value),
  getEmphasized: () => values.emphasized,
  setEmphasized: value => setProperty('emphasized', value),
  getAriaHasPopup: () => values.ariaHasPopup,
  setAriaHasPopup: value => setProperty('ariaHasPopup', value),
  getAccessibleRole: () => values.accessibleRole,
  setAccessibleRole: value => setProperty('accessibleRole', value),
  getReactiveAreaMode: () => values.reactiveAreaMode,
  setReactiveAreaMode: value => setProperty('reactiveAreaMode', value),
  getEmptyIndicatorMode: () => values.emptyIndicatorMode,
  setEmptyIndicatorMode: value => setProperty('emptyIndicatorMode', value),
  getTooltip: () => tooltipValue.value,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value) ?? (tooltipValue.value == null ? '' : undefined),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  setTooltip,
  destroyTooltip: () => setTooltip(null),
  getAggregation,
  setAggregation,
  removeAggregation,
  destroyAggregation,
  getAriaLabelledBy: () => [...values.ariaLabelledBy],
  setAriaLabelledBy: value => setAssociations('ariaLabelledBy', value),
  addAriaLabelledBy: value => addAssociation('ariaLabelledBy', value),
  removeAriaLabelledBy: value => removeAssociation('ariaLabelledBy', value),
  removeAllAriaLabelledBy: () => setAssociations('ariaLabelledBy', []),
  getAriaDescribedBy: () => [...values.ariaDescribedBy],
  setAriaDescribedBy: value => setAssociations('ariaDescribedBy', value),
  addAriaDescribedBy: value => addAssociation('ariaDescribedBy', value),
  removeAriaDescribedBy: value => removeAssociation('ariaDescribedBy', value),
  removeAllAriaDescribedBy: () => setAssociations('ariaDescribedBy', []),
  getAccessibilityInfo,
  getFormFormattedValue: () => values.text,
  getFormValueProperty: () => 'text',
  getFormObservingProperties: () => ['text'],
  getFormRenderAsControl: () => true,
  getFormDoNotAdjustWidth: () => true,
  hasLabelableHTMLElement: () => false,
  _getToolbarInteractive: () => true,
  _getTabindex: getTabindex,
  _determineSelfReferencePresence: () => values.ariaLabelledBy.length > 0,
  firePress,
} as Ui5LinkPublicApi
defineExpose(withUi5ControlBase(publicApi, ui5LinkMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!values.visible"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <a
    v-else
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    class="sapMLnk"
    :class="[{
      sapMLnkMaxWidth: !values.width,
      sapMLnkDsbl: !values.enabled,
      sapMLnkWrapping: values.wrapping,
      sapMLnkSubtle: values.subtle,
      sapMLnkEmphasized: values.emphasized,
      sapMLnkLargeReactiveArea: values.reactiveAreaMode === 'Overlay',
      sapMLinkContainsEmptyIdicator: showEmpty,
    }, styleClasses]"
    :href="domHref"
    :role="isButton ? 'button' : undefined"
    :aria-disabled="!values.enabled ? 'true' : undefined"
    :aria-haspopup="ariaHasPopupValue"
    :aria-labelledby="labelIds"
    :aria-describedby="describedByIds"
    :target="values.target || undefined"
    :rel="computedRel"
    :title="tooltipText || undefined"
    :tabindex="getTabindex()"
    :dir="values.textDirection === 'Inherit' ? undefined : values.textDirection.toLowerCase()"
    :style="rootStyle"
    @click="onClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
    @blur="root?.classList.remove('sapMLnkPressed')"
  >
    <span v-if="values.text && iconInfo" class="sapUiIcon sapMLnkIcon" :class="{ sapUiIconMirrorInRTL: !iconInfo.suppressMirroring }" :data-sap-ui-icon-content="iconInfo.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
    <span class="sapMLnkText">
      <template v-if="showEmpty"><span class="sapMEmptyIndicator sapMLnkDsbl" :class="{ sapMEmptyIndicatorAuto: values.emptyIndicatorMode === 'Auto' }"><span aria-hidden="true">–</span><span class="sapUiPseudoInvisibleText">{{ emptyIndicatorText }}</span></span></template>
      <slot v-else>{{ values.text }}</slot>
    </span>
    <span v-if="values.text && endIconInfo" class="sapUiIcon sapMLnkEndIcon" :class="{ sapUiIconMirrorInRTL: !endIconInfo.suppressMirroring }" :data-sap-ui-icon-content="endIconInfo.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
  </a>
</template>
