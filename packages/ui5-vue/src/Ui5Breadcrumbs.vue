<script setup lang="ts">
import type { Ui5BreadcrumbLink, Ui5BreadcrumbsProps, Ui5BreadcrumbsPublicApi, Ui5BreadcrumbsSeparatorStyle } from './ui5Breadcrumbs'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, ref, useId, watch } from 'vue'
import { ui5BreadcrumbsMessages } from './ui5BreadcrumbsMessages'
import { ui5BreadcrumbsMetadata } from './ui5BreadcrumbsMetadata'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5Link from './Ui5Link.vue'

const props = withDefaults(defineProps<Ui5BreadcrumbsProps>(), {
  id: undefined,
  visible: true,
  links: () => [],
  currentLocation: null,
  currentLocationText: null,
  separatorStyle: 'Slash',
})
const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:links': [value: Ui5BreadcrumbLink[]]
  'update:currentLocationText': [value: string | null]
  'update:currentLocation': [value: Ui5BreadcrumbLink | null]
  'update:separatorStyle': [value: Ui5BreadcrumbsSeparatorStyle]
}>()

const messages = useUi5Messages(ui5BreadcrumbsMessages)
const generatedId = useId()
const root = ref<HTMLElement | null>(null)
const visibleValue = ref(props.visible)
const linksValue = ref([...props.links])
const currentLocationValue = ref(props.currentLocation)
const currentLocationTextValue = ref(props.currentLocationText)
const separatorStyleValue = ref(props.separatorStyle)
const controlId = computed(() => props.id || `ui5-breadcrumbs-${generatedId}`)
const separatorText = computed(() => ({
  Slash: '/',
  BackSlash: '\\',
  DoubleSlash: '//',
  DoubleBackSlash: '\\\\',
  GreaterThan: '>',
  DoubleGreaterThan: '>>',
}[separatorStyleValue.value]))
const currentLabel = computed(() => {
  const count = linksValue.value.length + 1
  const text = currentLocationValue.value?.text ?? currentLocationTextValue.value ?? ''
  return `${text} ${count} of ${count}`.trim()
})

watch(() => props.visible, value => visibleValue.value = value)
watch(() => props.links, value => linksValue.value = [...value])
watch(() => props.currentLocation, value => currentLocationValue.value = value)
watch(() => props.currentLocationText, value => currentLocationTextValue.value = value)
watch(() => props.separatorStyle, value => separatorStyleValue.value = value)

let api!: Ui5BreadcrumbsPublicApi
function setVisible(value: boolean) {
  visibleValue.value = value
  emit('update:visible', value)
  return api
}
function setLinks(value: Ui5BreadcrumbLink[]) {
  linksValue.value = [...value]
  emit('update:links', [...linksValue.value])
  return api
}
function addLink(value: Ui5BreadcrumbLink) {
  return setLinks([...linksValue.value, value])
}
function insertLink(value: Ui5BreadcrumbLink, index: number) {
  const next = [...linksValue.value]
  next.splice(Math.max(0, Math.min(index, next.length)), 0, value)
  return setLinks(next)
}
function removeLink(value: Ui5BreadcrumbLink | number | string) {
  const index = typeof value === 'number'
    ? value
    : typeof value === 'string'
      ? linksValue.value.findIndex(link => link.id === value)
      : linksValue.value.indexOf(value)
  if (index < 0 || index >= linksValue.value.length)
    return null
  const next = [...linksValue.value]
  const [removed] = next.splice(index, 1)
  setLinks(next)
  return removed ?? null
}
function removeAllLinks() {
  const removed = [...linksValue.value]
  setLinks([])
  return removed
}
function setCurrentLocationText(value: string | null) {
  currentLocationTextValue.value = value
  emit('update:currentLocationText', value)
  return api
}
function setCurrentLocation(value: Ui5BreadcrumbLink | null) {
  currentLocationValue.value = value
  emit('update:currentLocation', value)
  return api
}
function setSeparatorStyle(value: Ui5BreadcrumbsSeparatorStyle) {
  separatorStyleValue.value = value
  emit('update:separatorStyle', value)
  return api
}

api = {
  getId: () => controlId.value,
  getDomRef: () => visibleValue.value ? root.value : null,
  getMetadata: () => ui5BreadcrumbsMetadata,
  isA: name => ui5BreadcrumbsMetadata.isA(name),
  toString: () => `Element sap.m.Breadcrumbs#${controlId.value}`,
  getVisible: () => visibleValue.value,
  setVisible,
  getLinks: () => [...linksValue.value],
  setLinks,
  addLink,
  insertLink,
  removeLink,
  removeAllLinks,
  indexOfLink: value => linksValue.value.indexOf(value),
  getCurrentLocationText: () => currentLocationTextValue.value,
  setCurrentLocationText,
  getCurrentLocation: () => currentLocationValue.value,
  setCurrentLocation,
  getSeparatorStyle: () => separatorStyleValue.value,
  setSeparatorStyle,
}

defineExpose(withUi5ControlBase(api, ui5BreadcrumbsMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!visibleValue"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <nav v-else :id="controlId" ref="root" class="sapMBreadcrumbs" :class="{ sapMBreadcrumbsCurrentLocation: currentLocationValue?.text || currentLocationTextValue }" :aria-label="ariaLabel || messages.label">
    <ol>
      <li v-for="(link, index) in linksValue" :key="link.id || `${index}-${link.text}`" class="sapMBreadcrumbsItem">
        <Ui5Link
          :id="link.id"
          :text="link.text"
          :href="link.href"
          :target="link.target"
          :enabled="link.enabled"
          :tooltip="link.tooltip"
          class="sapMBreadcrumbsLink"
        />
        <span class="sapMBreadcrumbsSeparator" aria-hidden="true">{{ separatorText }}</span>
      </li>
      <li v-if="currentLocationValue?.text || currentLocationTextValue" class="sapMBreadcrumbsItem sapMBreadcrumbsCurrentLocationItem">
        <Ui5Link
          v-if="currentLocationValue?.text"
          :id="currentLocationValue.id"
          :text="currentLocationValue.text"
          :href="currentLocationValue.href"
          :target="currentLocationValue.target"
          :enabled="currentLocationValue.enabled"
          :tooltip="currentLocationValue.tooltip"
          class="sapMBreadcrumbsLink sapMBreadcrumbsCurrentLocation"
          aria-current="page"
          :aria-label="currentLabel"
        />
        <span v-else class="sapMText sapUiSelectable sapMTextNoWrap sapMTextMaxWidth sapMBreadcrumbsCurrentLocation sapMBreadcrumbsLink" aria-current="page" tabindex="0" :aria-label="currentLabel">{{ currentLocationTextValue }}</span>
      </li>
    </ol>
  </nav>
</template>

<style>
.sapMBreadcrumbs {
  white-space: nowrap;
  outline: none;
  margin: 0 0 0.5rem;
}

.sapMBreadcrumbs > ol {
  display: flex;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sapMBreadcrumbs .sapMBreadcrumbsItem {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  margin: 0;
  padding: 0.125rem;
  vertical-align: middle;
  white-space: nowrap;
}

.sapMBreadcrumbs .sapMBreadcrumbsItem:last-child:nth-child(1) {
  min-width: 1%;
  flex: 1 1 auto;
}

.sapMBreadcrumbs .sapMText.sapMBreadcrumbsCurrentLocation {
  color: var(--sapTextColor);
}

.sapMBreadcrumbs .sapMBreadcrumbsCurrentLocation:focus {
  outline: 1px dotted var(--sapContent_FocusColor);
  outline-offset: -1px;
}

.sapMBreadcrumbs .sapMBreadcrumbsSeparator {
  padding: 0 0.25rem;
  color: var(--sapTextColor);
  font-size: var(--sapFontSize);
  vertical-align: middle;
}

.sapMBreadcrumbs .sapMBreadcrumbsLink {
  padding-top: 0.25rem;
  padding-bottom: 0.25rem;
}

.sapMTB .sapMBreadcrumbs {
  flex-grow: 1;
}
</style>
