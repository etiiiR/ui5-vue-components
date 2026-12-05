<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseActionNode, Ui5ListItemBaseEvent, Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'
import type { Ui5StandardListItemInfoState, Ui5StandardListItemProperty, Ui5StandardListItemProps, Ui5StandardListItemPublicApi } from './ui5StandardListItem'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { cloneVNode, computed, defineComponent, Fragment, getCurrentInstance, h, inject, isVNode, onBeforeUnmount, reactive, ref, shallowRef, useId, useSlots, watch } from 'vue'
import Ui5ListItemSelectionControl from './internal/Ui5ListItemSelectionControl.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getUi5DeviceSystem } from './ui5DocumentEnvironment'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5ListBaseItemActionPressKey, ui5ListBaseListItemContextKey } from './ui5ListBaseActionContext'
import Ui5ListItemActions from './Ui5ListItemActions.vue'
import { createUi5ListItemBasePropertyApi, getListItemBaseMessage } from './ui5ListItemBaseApi'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'
import { getUi5StandaloneMessage } from './ui5StandaloneMessages'
import { ui5StandardListItemMetadata } from './ui5StandardListItemMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5StandardListItemProps>(), {
  visible: true,
  type: 'Inactive',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  title: null,
  description: null,
  icon: null,
  iconInset: true,
  iconDensityAware: true,
  activeIcon: null,
  info: null,
  infoState: 'None',
  infoIcon: null,
  adaptTitleSize: true,
  titleTextDirection: 'Inherit',
  infoTextDirection: 'Inherit',
  wrapping: false,
  infoStateInverted: false,
  wrapCharLimit: 0,
})
const emit = defineEmits<{
  'press': [event: Ui5ListItemBaseEvent<Ui5StandardListItemPublicApi>]
  'tap': [event: Ui5ListItemBaseEvent<Ui5StandardListItemPublicApi>]
  'detailTap': [event: Ui5ListItemBaseEvent<Ui5StandardListItemPublicApi>]
  'detailPress': [event: Ui5ListItemBaseEvent<Ui5StandardListItemPublicApi>]
  'update:avatar': [value: VNode | null]
  'update:actions': [value: Ui5ListItemBaseActionNode[]]
  'update:title': [value: string | null]
  'update:description': [value: string | null]
  'update:icon': [value: string | null]
  'update:iconInset': [value: boolean]
  'update:iconDensityAware': [value: boolean]
  'update:activeIcon': [value: string | null]
  'update:info': [value: string | null]
  'update:infoState': [value: Ui5StandardListItemProps['infoState']]
  'update:infoIcon': [value: string | null]
  'update:adaptTitleSize': [value: boolean]
  'update:titleTextDirection': [value: Ui5StandardListItemProps['titleTextDirection']]
  'update:infoTextDirection': [value: Ui5StandardListItemProps['infoTextDirection']]
  'update:wrapping': [value: boolean]
  'update:infoStateInverted': [value: boolean]
  'update:wrapCharLimit': [value: number]
  'update:ariaLabelledBy': [value: string[]]
  'update:visible': [value: boolean]
  'update:type': [value: Ui5StandardListItemProps['type']]
  'update:unread': [value: boolean]
  'update:selected': [value: boolean]
  'update:counter': [value: number | null]
  'update:highlight': [value: Ui5StandardListItemProps['highlight']]
  'update:highlightText': [value: string]
  'update:navigated': [value: boolean]
}>()

const generatedId = useId()
const slots = useSlots()
const values = reactive({ ...props })
const root = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
const avatarOverride = shallowRef<VNode | null | undefined>(props.avatar ?? undefined)
const pressed = ref(false)
const activeFeedback = ref(false)
let activeFeedbackTimer: ReturnType<typeof setTimeout> | undefined
const titleExpanded = ref(false)
const descriptionExpanded = ref(false)
watch(() => ({ ...props }), next => Object.assign(values, next))
watch(() => props.avatar, value => avatarOverride.value = value ?? undefined)
watch(() => [values.title, values.description, values.wrapping, values.wrapCharLimit], () => {
  titleExpanded.value = false
  descriptionExpanded.value = false
})
const id = computed(() => values.id || `ui5-standard-list-item-${generatedId}`)
const wrapCharLimit = computed(() => values.wrapCharLimit || (typeof window !== 'undefined' && window.innerWidth <= 599 ? 100 : 300))
const titleNeedsExpansion = computed(() => Boolean(values.wrapping && values.title && values.title.length > wrapCharLimit.value))
const descriptionNeedsExpansion = computed(() => Boolean(values.wrapping && values.description && values.description.length > wrapCharLimit.value))
const renderedTitle = computed(() => values.title && !titleExpanded.value ? values.title.slice(0, wrapCharLimit.value) : values.title ?? '')
const renderedDescription = computed(() => values.description && !descriptionExpanded.value ? values.description.slice(0, wrapCharLimit.value) : values.description ?? '')
const ui5LocaleLanguage = useUi5LocaleLanguage()
const listItemContext = inject(ui5ListBaseListItemContextKey, null)
const listBaseActionContext = inject(ui5ListBaseItemActionPressKey, null)
const counterLabel = computed(() => getListItemBaseMessage(ui5LocaleLanguage.value, 'LIST_ITEM_COUNTER').replace('{0}', String(values.counter)))
const language = computed(() => ui5LocaleLanguage.value.toLowerCase().split('-')[0] || 'en')
const showMoreText = computed(() => getUi5StandaloneMessage('textShowMore', language.value))
const showLessText = computed(() => getUi5StandaloneMessage('textShowLess', language.value))
const iconSource = computed(() => pressed.value && values.activeIcon ? values.activeIcon : values.icon)
const iconName = computed(() => iconSource.value?.startsWith('sap-icon://') ? iconSource.value.slice('sap-icon://'.length).split('/').at(-1) ?? '' : '')
const iconInfo = computed(() => iconName.value ? sapIconRegistry[iconName.value] : undefined)
const iconUrl = computed(() => iconSource.value && !iconSource.value.startsWith('sap-icon://') ? iconSource.value : undefined)
const iconClass = computed(() => values.iconInset ? 'sapMSLIImgIcon' : 'sapMSLIImgNoInsetIcon')
const renderedAvatar = computed<VNode | null>(() => {
  const avatar = avatarOverride.value
  return avatar && isVNode(avatar)
    ? cloneVNode(avatar, {
        class: ['sapMSLIAvatar', avatar.props?.class],
        displaySize: values.iconInset ? 'XS' : 'S',
      })
    : avatar ?? null
})
let listItemBaseApi!: Ui5ListItemBasePropertyApi<Ui5StandardListItemPublicApi>
const rowClasses = computed(() => {
  const effectiveType = listItemBaseApi.getEffectiveType()
  return [
    ...styleClasses.value,
    'sapMLIB',
    'sapMLIB-CTX',
    'sapMLIBShowSeparator',
    (typeof navigator === 'undefined' || getUi5DeviceSystem(navigator.userAgent) === 'desktop') && 'sapMLIBFocusable',
    activeFeedback.value && 'sapMLIBActive',
    'sapMSLI',
    listItemBaseApi.hasActiveType() && 'sapMLIBActionable',
    listItemBaseApi.hasActiveType() && 'sapMLIBHoverable',
    (listBaseActionContext?.getItemActionCount() ?? -1) === -1 || !effectiveType.startsWith('Detail') ? `sapMLIBType${effectiveType}` : undefined,
    iconUrl.value && 'sapMSLIThumbnail',
    !values.iconInset && 'sapMSLINoIconInset',
    values.title && values.description && 'sapMSLIWithDescription',
    values.title && !values.adaptTitleSize && 'sapMSLINoTitleAdapt',
    values.title && values.wrapping && 'sapMSLIWrapping',
    values.selected && 'sapMLIBSelected',
    values.unread && 'sapMLIBUnread',
  ]
})
const highlightClass = computed(() => values.highlight && values.highlight !== 'None' ? `sapMLIBHighlight${values.highlight}` : undefined)
const VNodeRenderer = defineComponent({
  name: 'Ui5StandardListItemVNodeRenderer',
  props: { node: { type: null as unknown as import('vue').PropType<VNode>, required: true } },
  setup: vnodeProps => () => h(Fragment, null, [vnodeProps.node]),
})

function getProperty(name: Ui5StandardListItemProperty) {
  return values[name] as string | number | boolean | null
}

let publicApi!: Ui5StandardListItemPublicApi
function setProperty(name: Ui5StandardListItemProperty, value: string | number | boolean | null) {
  if (name === 'wrapCharLimit' && Number(value) < 0)
    return publicApi
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}

function setAvatar(avatar: VNode | null) {
  if (avatarOverride.value === avatar)
    return publicApi
  avatarOverride.value = avatar
  emit('update:avatar', avatar)
  return publicApi
}

function setAggregation(name: string, value: unknown) {
  if (name === 'avatar')
    return setAvatar(value as VNode | null)
  if (name === 'actions') {
    const actions = Array.isArray(value) ? value as Ui5ListItemBaseActionNode[] : []
    listItemBaseApi.removeAllActions()
    actions.forEach(action => listItemBaseApi.addAction(action))
    return publicApi
  }
  throw new Error(`Aggregation "${name}" does not exist in sap.m.StandardListItem`)
}

function getContentAnnouncement() {
  const output: string[] = []
  if (values.wrapping) {
    output.push(renderedTitle.value)
    if (titleNeedsExpansion.value)
      output.push(`${titleExpanded.value ? showLessText.value : showMoreText.value} Button`)
    output.push(renderedDescription.value)
    if (descriptionNeedsExpansion.value)
      output.push(`${descriptionExpanded.value ? showLessText.value : showMoreText.value} Button`)
  }
  else {
    if (values.title)
      output.push(values.title)
    if (values.description)
      output.push(values.description)
  }
  if (values.info)
    output.push(values.info)
  if (values.infoState && values.infoState !== 'None' && values.infoState !== values.highlight) {
    const stateLabels: Record<string, Partial<Record<Ui5StandardListItemInfoState, string>>> = {
      de: { None: 'None', Success: 'Erfolg', Warning: 'Warnung', Error: 'Fehler', Information: 'Information' },
      fr: { None: 'None', Success: 'Réussite', Warning: 'Avertiss.', Error: 'Erreur', Information: 'Information' },
    }
    output.push(stateLabels[language.value]?.[values.infoState] ?? values.infoState.replace(/^Indication/, 'Indication '))
  }
  return output.join(' . ').trim()
}

function toggleText(area: 'title' | 'description') {
  if (area === 'title') {
    titleExpanded.value = !titleExpanded.value
    if (titleExpanded.value)
      document.getElementById(`${id.value}-titleButton`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }
  else {
    descriptionExpanded.value = !descriptionExpanded.value
    if (descriptionExpanded.value)
      document.getElementById(`${id.value}-descriptionButton`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }
}

function handleExpandButtonKeydown(event: KeyboardEvent, area: 'title' | 'description') {
  if (event.key === 'Enter') {
    event.preventDefault()
    event.stopPropagation()
    toggleText(area)
  }
  else if (event.key === ' ') {
    event.preventDefault()
    event.stopPropagation()
  }
}

function handleExpandButtonKeyup(event: KeyboardEvent, area: 'title' | 'description') {
  if (event.key === ' ') {
    event.preventDefault()
    event.stopPropagation()
    toggleText(area)
  }
}

// ListItemBaseRenderer#renderMode: selection controls of the parent list mode (Ui5ListItemSelectionControl).
function onSelectionControl(selected: boolean) {
  listItemBaseApi.setSelected(selected)
}

function handleRowClick(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('.sapMSLIExpandCollapse, .sapMLIBImgNav'))
    return
  if (listItemBaseApi.hasActiveType()) {
    activeFeedback.value = true
    root.value?.focus()
    if (activeFeedbackTimer)
      clearTimeout(activeFeedbackTimer)
    activeFeedbackTimer = setTimeout(() => {
      activeFeedback.value = false
      activeFeedbackTimer = undefined
    }, 180)
  }
  publicApi.firePress()
}

onBeforeUnmount(() => {
  if (activeFeedbackTimer)
    clearTimeout(activeFeedbackTimer)
})

function handleNavigationPress() {
  listItemBaseApi.fireTap()
  listItemBaseApi.firePress()
}

listItemBaseApi = createUi5ListItemBasePropertyApi(
  values,
  setProperty,
  () => publicApi,
  () => '',
  value => emit('update:ariaLabelledBy', value),
  {},
  () => slots.actions?.() ?? [],
  (eventName, event) => emit(eventName as never, event as never),
  actions => emit('update:actions', actions),
)

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => publicApi,
)

publicApi = {
  getId: () => id.value,
  getDomRef: () => values.visible ? root.value : null,
  getMetadata: () => ui5StandardListItemMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5StandardListItemMetadata.isA(name),
  toString: () => `Element sap.m.StandardListItem#${id.value}`,
  ...listItemBaseApi,
  ...styleClassApi,
  getProperty,
  setProperty,
  getTitle: () => values.title ?? '',
  setTitle: value => setProperty('title', value),
  getDescription: () => values.description ?? '',
  setDescription: value => setProperty('description', value),
  getIcon: () => values.icon ?? '',
  setIcon: value => setProperty('icon', value),
  getIconInset: () => values.iconInset,
  setIconInset: value => setProperty('iconInset', value),
  getIconDensityAware: () => values.iconDensityAware,
  setIconDensityAware: value => setProperty('iconDensityAware', value),
  getActiveIcon: () => values.activeIcon ?? '',
  setActiveIcon: value => setProperty('activeIcon', value),
  getInfo: () => values.info ?? '',
  setInfo: value => setProperty('info', value),
  getInfoState: () => values.infoState ?? 'None',
  setInfoState: value => setProperty('infoState', value),
  getInfoIcon: () => values.infoIcon ?? '',
  setInfoIcon: value => setProperty('infoIcon', value),
  getAdaptTitleSize: () => values.adaptTitleSize,
  setAdaptTitleSize: value => setProperty('adaptTitleSize', value),
  getTitleTextDirection: () => values.titleTextDirection,
  setTitleTextDirection: value => setProperty('titleTextDirection', value),
  getInfoTextDirection: () => values.infoTextDirection,
  setInfoTextDirection: value => setProperty('infoTextDirection', value),
  getWrapping: () => values.wrapping,
  setWrapping: value => setProperty('wrapping', value),
  getInfoStateInverted: () => values.infoStateInverted,
  setInfoStateInverted: value => setProperty('infoStateInverted', value),
  getWrapCharLimit: () => values.wrapCharLimit,
  setWrapCharLimit: value => setProperty('wrapCharLimit', value),
  getMode: () => '',
  getContentAnnouncement,
  getAvatar: () => avatarOverride.value ?? null,
  setAvatar,
  destroyAvatar: () => setAvatar(null),
  getAggregation: name => name === 'avatar' ? avatarOverride.value ?? null : name === 'actions' ? listItemBaseApi.getActions() : null,
  setAggregation,
}
defineExpose(withUi5ControlBase(publicApi, ui5StandardListItemMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <li
    v-if="!values.visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <li
    v-else
    v-bind="$attrs"
    :id="id"
    ref="root"
    :class="rowClasses"
    :role="listItemContext?.getAriaRole() === 'listbox' ? 'option' : 'listitem'"
    tabindex="-1"
    :aria-labelledby="values.ariaLabelledBy.length ? values.ariaLabelledBy.join(' ') : undefined"
    @click="handleRowClick"
    @pointerdown="pressed = true"
    @pointerup="pressed = false"
    @pointerleave="pressed = false"
    @keydown="pressed = $event.key === 'Enter' || $event.key === ' '"
    @keyup="pressed = false"
  >
    <div v-if="highlightClass" class="sapMLIBHighlight" :class="highlightClass" />
    <slot name="beforeContent">
      <Ui5ListItemSelectionControl :item-id="id" position="leading" :selected="Boolean(values.selected)" :selectable="listItemBaseApi.isSelectable()" @select="onSelectionControl" />
    </slot>
    <div :id="`${id}-content`" class="sapMLIBContent">
      <template v-if="renderedAvatar">
        <VNodeRenderer :node="renderedAvatar" />
      </template>
      <slot v-else-if="slots.avatar" name="avatar" />
      <img
        v-else-if="iconUrl"
        :src="iconUrl"
        alt=""
        :class="values.iconInset ? 'sapMSLIImg' : 'sapMSLIImgNoInset'"
        :data-sap-ui-icon-density-aware="values.iconDensityAware"
      >
      <span
        v-else-if="iconInfo"
        class="sapUiIcon" :class="[iconClass, !iconInfo.suppressMirroring && 'sapUiIconMirrorInRTL']"
        :data-sap-ui-icon-content="iconInfo.content"
        style="font-family: SAP-icons"
        aria-hidden="true"
      />
      <div
        class="sapMSLIDiv"
        :class="{ sapMSLIInfoMiddle: (!values.description && values.adaptTitleSize && values.info) || (!values.title && values.info) }"
      >
        <div :class="values.description && values.title ? 'sapMSLITitle' : 'sapMSLITitleOnly'" :dir="values.titleTextDirection === 'Inherit' ? undefined : values.titleTextDirection.toLowerCase()">
          <slot name="title">
            <template v-if="values.title">
              <template v-if="values.wrapping">
                <span :id="`${id}-titleText`" aria-live="polite">{{ renderedTitle }}</span>
                <span v-if="titleNeedsExpansion" :id="`${id}-titleThreeDots`">{{ titleExpanded ? ' ' : ' ... ' }}</span>
                <span
                  v-if="titleNeedsExpansion"
                  :id="`${id}-titleButton`"
                  class="sapMSLIExpandCollapse"
                  tabindex="0"
                  role="button"
                  aria-live="polite"
                  @click.stop="toggleText('title')"
                  @keydown="handleExpandButtonKeydown($event, 'title')"
                  @keyup="handleExpandButtonKeyup($event, 'title')"
                >{{ titleExpanded ? showLessText : showMoreText }}</span>
              </template>
              <template v-else>
                {{ values.title }}
              </template>
            </template>
          </slot>
          <div v-if="values.info && ((!values.title && !values.description) || (values.title && !values.description && values.wrapping))" class="sapMSLIInfo">
            <Ui5ObjectStatus :id="`${id}-info`" :text="values.info" :state="values.infoState" :icon="values.infoIcon" :icon-density-aware="values.iconDensityAware" :inverted="values.infoStateInverted" :text-direction="values.infoTextDirection" :class="{ sapMSLIInfoTruncate: !values.wrapping }" />
          </div>
        </div>
        <div v-if="values.description && values.title" class="sapMSLIDescription" :class="[{ sapMSLIDescriptionAndInfo: values.info }]">
          <template v-if="values.info">
            <div class="sapMSLIDescriptionText">
              <template v-if="values.wrapping">
                <span :id="`${id}-descriptionText`" aria-live="polite">{{ renderedDescription }}</span>
                <span v-if="descriptionNeedsExpansion" :id="`${id}-descriptionThreeDots`">{{ descriptionExpanded ? ' ' : ' ... ' }}</span>
                <span
                  v-if="descriptionNeedsExpansion"
                  :id="`${id}-descriptionButton`"
                  class="sapMSLIExpandCollapse"
                  tabindex="0"
                  role="button"
                  aria-live="polite"
                  @click.stop="toggleText('description')"
                  @keydown="handleExpandButtonKeydown($event, 'description')"
                  @keyup="handleExpandButtonKeyup($event, 'description')"
                >{{ descriptionExpanded ? showLessText : showMoreText }}</span>
                <span class="sapMSLIInfo">
                  <Ui5ObjectStatus :id="`${id}-info`" :text="values.info" :state="values.infoState" :icon="values.infoIcon" :icon-density-aware="values.iconDensityAware" :inverted="values.infoStateInverted" :text-direction="values.infoTextDirection" :class="{ sapMSLIInfoTruncate: !values.wrapping }" />
                </span>
              </template>
              <template v-else>
                {{ values.description }}
              </template>
            </div>
            <div v-if="!values.wrapping" class="sapMSLIInfo">
              <Ui5ObjectStatus :id="`${id}-info`" :text="values.info" :state="values.infoState" :icon="values.infoIcon" :icon-density-aware="values.iconDensityAware" :inverted="values.infoStateInverted" :text-direction="values.infoTextDirection" :class="{ sapMSLIInfoTruncate: !values.wrapping }" />
            </div>
          </template>
          <template v-else-if="values.wrapping">
            <span :id="`${id}-descriptionText`" aria-live="polite">{{ renderedDescription }}</span>
            <span v-if="descriptionNeedsExpansion" :id="`${id}-descriptionThreeDots`">{{ descriptionExpanded ? ' ' : ' ... ' }}</span>
            <span
              v-if="descriptionNeedsExpansion"
              :id="`${id}-descriptionButton`"
              class="sapMSLIExpandCollapse"
              tabindex="0"
              role="button"
              aria-live="polite"
              @click.stop="toggleText('description')"
              @keydown="handleExpandButtonKeydown($event, 'description')"
              @keyup="handleExpandButtonKeyup($event, 'description')"
            >{{ descriptionExpanded ? showLessText : showMoreText }}</span>
          </template>
          <template v-else>
            {{ values.description }}
          </template>
        </div>
        <div v-if="values.info && values.title && !values.description && !values.wrapping" class="sapMSLIInfo">
          <Ui5ObjectStatus :id="`${id}-info`" :text="values.info" :state="values.infoState" :icon="values.infoIcon" :icon-density-aware="values.iconDensityAware" :inverted="values.infoStateInverted" :text-direction="values.infoTextDirection" :class="{ sapMSLIInfoTruncate: !values.wrapping }" />
        </div>
      </div>
    </div>
    <div v-if="values.counter" :id="`${id}-counter`" class="sapMLIBCounter" :aria-label="counterLabel">
      {{ values.counter }}
    </div>
    <Ui5ListItemActions :id="id" :actions="listItemBaseApi.getActions()" :list-item="publicApi" @navigate-press="handleNavigationPress" />
    <div v-if="values.navigated" class="sapMLIBNavigated" />
    <!-- ListItemBaseRenderer: SingleSelect renders its RadioButton after the type indicators -->
    <Ui5ListItemSelectionControl :item-id="id" position="trailing" :selected="Boolean(values.selected)" :selectable="listItemBaseApi.isSelectable()" @select="onSelectionControl" />
  </li>
</template>
