<script setup lang="ts">
import type { Ui5QuickViewAvatar, Ui5QuickViewGroup, Ui5QuickViewGroupElement, Ui5QuickViewPageNavigateEvent, Ui5QuickViewPageProps, Ui5QuickViewPagePublicApi } from './ui5QuickViewPage'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, reactive, ref, toRaw, useId, watch } from 'vue'
import { applyUi5PropChanges } from './internal/useUi5PropState'
import Ui5Avatar from './Ui5Avatar.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5Label from './Ui5Label.vue'
import Ui5Link from './Ui5Link.vue'
import { ui5QuickViewPageMetadata } from './ui5QuickViewPageMetadata'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5QuickViewPageProps>(), {
  pageId: '',
  header: '',
  title: '',
  titleUrl: '',
  crossAppNavCallback: null,
  description: '',
  icon: '',
  fallbackIcon: null,
  groups: () => [],
  avatar: null,
})
const emit = defineEmits<{
  'update:pageId': [value: string]
  'update:header': [value: string]
  'update:title': [value: string]
  'update:titleUrl': [value: string]
  'update:crossAppNavCallback': [value: (() => unknown) | null]
  'update:description': [value: string]
  'update:icon': [value: string]
  'update:fallbackIcon': [value: string | null]
  'update:groups': [value: Ui5QuickViewGroup[]]
  'update:avatar': [value: Ui5QuickViewAvatar | null]
  'navigate': [event: Ui5QuickViewPageNavigateEvent]
  'titlePress': [event: MouseEvent]
}>()
const id = props.id || `ui5-quick-view-page-${useId()}`
const values = reactive({ ...props, groups: [...props.groups] })
const root = ref<HTMLElement | null>(null)
watch(() => ({ ...props }), (next, previous) => applyUi5PropChanges(next, previous, values, { ...next, groups: [...next.groups] }))
const avatarData = computed<Ui5QuickViewAvatar>(() => values.avatar ?? { src: values.icon || undefined, fallbackIcon: values.fallbackIcon || undefined })
const visibleGroups = computed(() => values.groups.filter(group => group.visible !== false))
const hasAvatar = computed(() => Boolean(avatarData.value.src || avatarData.value.initials || avatarData.value.fallbackIcon))
// ResponsiveGrid media classes follow the container width (Device.media SAP_STANDARD_EXTENDED ranges).
const containerWidth = ref(0)
const gridMediaClass = computed(() => {
  const width = containerWidth.value
  return `sapUiRespGridMedia-Std-${width < 600 ? 'Phone' : width < 1024 ? 'Tablet' : width < 1440 ? 'Desktop' : 'LargeDesktop'}`
})
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  containerWidth.value = root.value?.getBoundingClientRect().width ?? 0
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    resizeObserver = new ResizeObserver(entries => containerWidth.value = entries[0]?.contentRect.width ?? containerWidth.value)
    resizeObserver.observe(root.value)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())
// ResponsiveGridLayout container classes: two containers per row on L/XL, one per row on M/S.
function containerClasses(index: number) {
  const count = visibleGroups.value.length
  const lastRowStart = count - (count % 2 === 0 ? 2 : 1)
  return [
    index % 2 === 0 && 'sapUiRespGridBreakXL sapUiRespGridBreakL',
    'sapUiRespGridSpanL6 sapUiRespGridSpanM12 sapUiRespGridSpanS12 sapUiRespGridSpanXL6',
    (index % 2 === 1 || index === count - 1) && 'sapUiFormResGridLastContXL sapUiFormResGridLastContL',
    'sapUiFormResGridLastContM',
    index >= lastRowStart && 'sapUiFormResGridLastRowXL sapUiFormResGridLastRowL',
    index === count - 1 && 'sapUiFormResGridLastRowM',
    index < 2 && 'sapUiFormResGridFirstRowXL sapUiFormResGridFirstRowL',
    index === 0 && 'sapUiFormResGridFirstRowM',
  ]
}
let api!: Ui5QuickViewPagePublicApi
function setProperty<K extends keyof Ui5QuickViewPageProps>(name: K, value: Ui5QuickViewPageProps[K]) {
  if (name === 'groups')
    values.groups = [...(value as Ui5QuickViewGroup[])]
  else
    Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return api
}
function updateGroups() {
  emit('update:groups', [...values.groups])
}
function addGroup(value: Ui5QuickViewGroup) {
  values.groups.push(value)
  updateGroups()
  return api
}
function insertGroup(value: Ui5QuickViewGroup, index: number) {
  values.groups.splice(Math.max(0, Math.min(values.groups.length, index)), 0, value)
  updateGroups()
  return api
}
function removeGroup(value: Ui5QuickViewGroup | number) {
  const index = typeof value === 'number' ? value : values.groups.findIndex(group => toRaw(group) === toRaw(value))
  const removed = index >= 0 && index < values.groups.length ? toRaw(values.groups.splice(index, 1)[0] ?? null) : null
  updateGroups()
  return removed
}
function removeAllGroups() {
  const removed = values.groups.splice(0).map(group => toRaw(group))
  updateGroups()
  return removed
}
function makeHref(element: Ui5QuickViewGroupElement) {
  switch (element.type ?? 'text') {
    case 'phone':
    case 'mobile': return `tel:${element.value ?? ''}`
    case 'email': return `mailto:${element.value ?? ''}${element.emailSubject ? `?subject=${encodeURIComponent(element.emailSubject)}` : ''}`
    case 'link': return element.url || '#'
    default: return undefined
  }
}
function navigate(element: Ui5QuickViewGroupElement) {
  emit('navigate', { pageLinkId: element.pageLinkId || element.value || '', source: element })
}
api = {
  getId: () => id,
  getDomRef: () => root.value,
  getMetadata: () => ui5QuickViewPageMetadata,
  isA: name => ui5QuickViewPageMetadata.isA(name),
  getPageId: () => values.pageId,
  setPageId: value => setProperty('pageId', value),
  getHeader: () => values.header,
  setHeader: value => setProperty('header', value),
  getTitle: () => values.title,
  setTitle: value => setProperty('title', value),
  getTitleUrl: () => values.titleUrl,
  setTitleUrl: value => setProperty('titleUrl', value),
  getCrossAppNavCallback: () => values.crossAppNavCallback,
  setCrossAppNavCallback: value => setProperty('crossAppNavCallback', value),
  getDescription: () => values.description,
  setDescription: value => setProperty('description', value),
  getIcon: () => values.icon,
  setIcon: value => setProperty('icon', value),
  getFallbackIcon: () => values.fallbackIcon,
  setFallbackIcon: value => setProperty('fallbackIcon', value),
  getGroups: () => values.groups.map(group => toRaw(group)),
  addGroup,
  insertGroup,
  removeGroup,
  removeAllGroups,
  indexOfGroup: value => values.groups.findIndex(group => toRaw(group) === toRaw(value)),
  getAvatar: () => values.avatar,
  setAvatar: value => setProperty('avatar', value),
  getProperty: name => values[name],
  setProperty: (name, value) => setProperty(name, value as never),
}
defineExpose(withUi5ControlBase(api, ui5QuickViewPageMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div :id="id" ref="root" class="sapMQuickViewPage" :data-page-id="values.pageId || undefined">
    <!-- QuickViewPage#_getPageHeaderContent: HorizontalLayout(avatar, VerticalLayout(title Link/Title H3, description Text maxLines 2)) -->
    <div v-if="hasAvatar || values.title || values.description" class="sapUiHLayout sapUiHLayoutNoWrap">
      <div v-if="hasAvatar" class="sapUiHLayoutChildWrapper">
        <slot name="avatar" :avatar="avatarData">
          <Ui5Avatar class="sapMQuickViewThumbnail" :src="avatarData.src" :initials="avatarData.initials" :fallback-icon="avatarData.fallbackIcon" :tooltip="avatarData.tooltip" display-size="S" />
        </slot>
      </div>
      <div v-if="values.title || values.description" class="sapUiHLayoutChildWrapper">
        <div class="sapUiVlt sapuiVlt">
          <div v-if="values.title" class="sapUiVltCell sapuiVltCell">
            <Ui5Link v-if="values.titleUrl || values.crossAppNavCallback" :text="values.title" :href="values.titleUrl || undefined" :target="values.titleUrl ? '_blank' : undefined" @click="emit('titlePress', $event)" />
            <Ui5Title v-else :text="values.title" level="H3" />
          </div>
          <div v-if="values.description" class="sapUiVltCell sapuiVltCell">
            <Ui5Text :text="values.description" :max-lines="2" />
          </div>
        </div>
      </div>
    </div>
    <!-- QuickViewPage#_createForm: a non-editable SimpleForm (ResponsiveGridLayout, maxContainerCols 1), one container per group. -->
    <div class="sapUiSimpleForm">
      <div role="region" class="sapUiForm sapUiFormLblColon sapUiFormM">
        <div class="sapUiFormResGrid sapUiFormBackgrTranslucent">
          <div class="sapUiRespGrid sapUiRespGridHSpace0 sapUiRespGridVSpace0 sapUiFormResGridMain sapUiRespGridOverflowHidden" :class="gridMediaClass">
            <div v-for="(group, groupIndex) in visibleGroups" :key="group.id || groupIndex" :class="containerClasses(groupIndex)">
              <div role="form" class="sapUiRGLContainer" :class="{ sapUiFormContainerTitle: group.heading }">
                <Ui5Title v-if="group.heading" class="sapUiFormTitle" :text="group.heading" level="H4" title-style="H6" />
                <div class="sapUiRGLContainerCont">
                  <div class="sapUiRespGrid sapUiRespGridHSpace0 sapUiRespGridVSpace0 sapUiFormResGridCont sapUiRespGridOverflowHidden" :class="gridMediaClass">
                    <slot name="group" :group="group" :index="groupIndex">
                      <template v-for="(element, elementIndex) in (group.elements || []).filter(item => item.visible !== false)" :key="element.id || elementIndex">
                        <div class="sapUiRespGridBreak sapUiRespGridSpanXL4 sapUiRespGridSpanL4 sapUiRespGridSpanM2 sapUiRespGridSpanS12 sapUiFormElementLbl">
                          <Ui5Label class="sapUiFormLabel-CTX" :text="element.label" wrapping display-only />
                        </div>
                        <div class="sapUiRespGridSpanXL8 sapUiRespGridSpanL8 sapUiRespGridSpanM10 sapUiRespGridSpanS12">
                          <slot name="groupElement" :element="element" :group="group" :navigate="navigate">
                            <Ui5Link v-if="element.type === 'pageLink'" :text="element.value || element.pageLinkId" href="#" @press="navigate(element)" />
                            <Ui5Link v-else-if="makeHref(element)" :text="element.value" :href="makeHref(element)" :wrapping="element.type === 'email'" :target="element.type === 'link' ? (element.target || '_blank') : undefined" />
                            <Ui5Text v-else :text="element.value || ''" width="100%" />
                          </slot>
                        </div>
                      </template>
                    </slot>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
/* QuickViewPage renders only SAPUI5 layout/form markup; its look comes from the sap.m and sap.ui.layout themes. */
.sapMQuickViewPage {
  min-width: 0;
}
</style>
