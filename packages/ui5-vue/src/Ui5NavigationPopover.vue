<script setup lang="ts">
import type { Ui5ControlEvent } from './ui5ControlBase'
import type { Ui5LinkPressEvent } from './ui5Link'
import type { Ui5LinkData, Ui5NavigationPopoverDirectLinkInfo, Ui5NavigationPopoverNavigateEvent, Ui5NavigationPopoverProps, Ui5NavigationPopoverPublicApi } from './ui5NavigationPopover'
import { computed, getCurrentInstance, ref, shallowRef, useId, useSlots, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5PhoneDevice } from './ui5Device'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5Link from './Ui5Link.vue'
import { ui5NavigationPopoverDirectLink, ui5NavigationPopoverHasContent, ui5NavigationPopoverMainLink, ui5NavigationPopoverMessage } from './ui5NavigationPopover'
import { ui5NavigationPopoverMetadata } from './ui5NavigationPopoverMetadata'
import { useUi5P13nMessages } from './ui5P13nMessages'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'
import Ui5Text from './Ui5Text.vue'

/**
 * sap.ui.comp.navpopover.NavigationPopover (SAPUI5 1.153, deprecated since 1.121) and the NavigationContainer it shows
 * for the NavigationPopoverHandler: a sap.m.ResponsivePopover with the main navigation link (title and subtitle), the
 * extra content, a separator, the available actions as links with an optional description and the personalization
 * link. Use the NavigationPopoverHandler instead of using it manually.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5NavigationPopoverProps>(), {
  id: undefined,
  open: false,
  source: null,
  mainNavigationId: null,
  availableActionsPersonalizationText: undefined,
  mainNavigation: null,
  availableActions: () => [],
  enableAvailableActionsPersonalization: false,
  _container: false,
})
const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:mainNavigationId': [value: string | null]
  'navigate': [event: Ui5NavigationPopoverNavigateEvent]
  'availableActionsPersonalizationPress': []
  'availableActionsPersonalizationChange': [changes: Array<{ key: string, visible: boolean }>]
  'targetsObtained': []
  'beforeOpen': [event: Ui5ControlEvent]
  'afterOpen': [event: Ui5ControlEvent]
  'beforeClose': [event: Ui5ControlEvent]
  'afterClose': [event: Ui5ControlEvent]
}>()
const slots = useSlots()
const generatedId = useId()
const id = computed(() => props.id || `ui5-navigation-popover-${generatedId}`)
const phone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const popover = ref<InstanceType<typeof Ui5ResponsivePopover> | null>(null)
const open = ref(props.open)
const source = ref(props.source)
const mainNavigationId = ref(props.mainNavigationId)
const personalizationText = ref(props.availableActionsPersonalizationText)
const mainNavigation = shallowRef<Ui5LinkData | null>(props.mainNavigation)
const availableActions = shallowRef<Ui5LinkData[]>([...props.availableActions])
// The links are mutable objects: the version re-renders the popover after the links changed.
const version = ref(0)
watch(() => props.open, value => open.value = value)
watch(() => props.source, value => source.value = value)
watch(() => props.mainNavigationId, value => mainNavigationId.value = value)
watch(() => props.availableActionsPersonalizationText, value => personalizationText.value = value)
watch(() => props.mainNavigation, (value) => {
  mainNavigation.value = value
  version.value++
})
watch(() => props.availableActions, (value) => {
  availableActions.value = [...value]
  version.value++
})

const hasExtraContent = computed(() => Boolean(slots.extraContent))
const mainLink = computed(() => {
  void version.value
  return ui5NavigationPopoverMainLink(mainNavigationId.value, mainNavigation.value)
})
const actions = computed(() => {
  void version.value
  return availableActions.value.map(action => ({ data: action, json: action.getJson() }))
})
const visibleActions = computed(() => actions.value.filter(action => action.json.visible))
const personalizationVisible = computed(() => props.enableAvailableActionsPersonalization && (props._container ? true : Boolean(personalizationText.value)))
const personalizationLabel = computed(() => props._container ? ui5NavigationPopoverMessage('POPOVER_DEFINE_LINKS') : personalizationText.value ?? '')
/**
 * The separator and the actions area follow the visibility of the links. The NavigationPopover only updates them when a
 * link visibility changes (they stay visible otherwise); the NavigationContainer starts with a hidden separator.
 */
const anyActionHidden = computed(() => actions.value.some(action => !action.json.visible))
const separatorVisible = computed(() => props._container || anyActionHidden.value ? visibleActions.value.length > 0 || personalizationVisible.value : true)
const actionAreaVisible = computed(() => props._container || anyActionHidden.value ? visibleActions.value.length > 0 : true)
/** The NavigationContainer shows a default extra content when there is no extra content and no navigation. */
const defaultExtraContentVisible = computed(() => props._container && !hasExtraContent.value && !ui5NavigationPopoverHasContent(mainLink.value, actions.value.length, false))
const titleVisible = computed(() => Boolean(mainLink.value.title))
const linkText = computed(() => mainLink.value.title ?? '')
const ariaLabelledBy = computed(() => [`${id.value}-title-link`])

const personalizationOpen = ref(false)
const personalization = ref(new Map<string, boolean>())
const actionChoices = computed(() => actions.value.flatMap(({ json }) => json.key == null ? [] : [{ ...json, key: json.key }]))
const messages = useUi5P13nMessages()

function openPersonalization() {
  emit('availableActionsPersonalizationPress')
  if (!props._container || !actionChoices.value.length)
    return
  personalization.value = new Map(actionChoices.value.map(action => [action.key, action.visible]))
  personalizationOpen.value = true
}

function savePersonalization() {
  const changes: Array<{ key: string, visible: boolean }> = []
  for (const { data, json } of actions.value) {
    if (json.key == null)
      continue
    const visible = personalization.value.get(json.key)
    if (visible !== undefined && visible !== json.visible) {
      changes.push({ key: json.key, visible })
      data.setVisible(visible).setVisibleChangedByUser(true)
    }
  }
  if (changes.length) {
    version.value++
    emit('availableActionsPersonalizationChange', changes)
  }
  personalizationOpen.value = false
}

function onLinkPress(event: Ui5LinkPressEvent, link: { text: string | null, href: string | null | undefined, internalHref: string | null | undefined }) {
  void event
  emit('navigate', { text: link.text, href: link.href ?? null, internalHref: link.internalHref ?? null })
}
function onOpenState(value: boolean) {
  open.value = value
  emit('update:open', value)
}
function resolveSource(opener?: string | HTMLElement) {
  const target = opener ?? source.value
  return typeof target === 'string' ? document.getElementById(target) : target
}
function show(opener?: string | HTMLElement) {
  const element = resolveSource(opener)
  if (!element) {
    console.error('NavigationPopover: no source assigned')
    return api
  }
  return openBy(element)
}
function openBy(opener: string | HTMLElement) {
  if (popover.value)
    popover.value.openBy(opener)
  else
    onOpenState(true)
  return api
}
function close() {
  popover.value?.close()
  return api
}
function getDirectLink(): Ui5NavigationPopoverDirectLinkInfo | null {
  const direct = ui5NavigationPopoverDirectLink(mainLink.value, actions.value.length, hasExtraContent.value)
  if (!direct)
    return null
  const json = direct.kind === 'main'
    ? { text: mainLink.value.title ?? '', href: mainLink.value.href ?? '', internalHref: mainLink.value.internalHref ?? null }
    : { text: actions.value[direct.index]!.json.text ?? '', href: actions.value[direct.index]!.json.href ?? '', internalHref: actions.value[direct.index]!.json.internalHref }
  return { getText: () => json.text, getHref: () => json.href, data: key => key === 'internalHref' ? json.internalHref : undefined }
}
function refresh() {
  version.value++
}

let api!: Ui5NavigationPopoverPublicApi
api = {
  getId: () => id.value,
  getMetadata: () => ui5NavigationPopoverMetadata,
  isA: name => ui5NavigationPopoverMetadata.isA(name),
  isOpen: () => open.value,
  show,
  close,
  openBy,
  getDirectLink,
  hasContent: () => ui5NavigationPopoverHasContent(mainLink.value, actions.value.length, hasExtraContent.value),
  getMainNavigationId: () => mainNavigationId.value,
  setMainNavigationId: (value) => {
    mainNavigationId.value = value
    emit('update:mainNavigationId', value)
    return api
  },
  getAvailableActionsPersonalizationText: () => personalizationText.value,
  setAvailableActionsPersonalizationText: (value) => {
    personalizationText.value = value
    return api
  },
  getMainNavigation: () => mainNavigation.value,
  setMainNavigation: (value) => {
    mainNavigation.value = value
    refresh()
    return api
  },
  getAvailableActions: () => [...availableActions.value],
  addAvailableAction: (value) => {
    availableActions.value = [...availableActions.value, value]
    return api
  },
  insertAvailableAction: (value, index) => {
    const next = [...availableActions.value]
    next.splice(Math.max(0, Math.min(index, next.length)), 0, value)
    availableActions.value = next
    return api
  },
  removeAvailableAction: (value) => {
    const index = typeof value === 'number' ? value : availableActions.value.indexOf(value)
    if (index < 0 || index >= availableActions.value.length)
      return null
    const next = [...availableActions.value]
    const [removed] = next.splice(index, 1)
    availableActions.value = next
    return removed ?? null
  },
  removeAllAvailableActions: () => {
    const removed = availableActions.value
    availableActions.value = []
    return removed
  },
  indexOfAvailableAction: value => availableActions.value.indexOf(value),
  getSource: () => source.value,
  setSource: (value) => {
    source.value = value
    return api
  },
}
defineExpose(withUi5ControlBase(api, ui5NavigationPopoverMetadata, { instance: getCurrentInstance() }))

const flexBox = 'sapMFlexBox sapMVBox sapMFlexBoxJustifyStart sapMFlexBoxAlignItemsStretch sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch sapMFlexBoxBGTransparent'
const flexItem = 'sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem'
const flexItemStyle = 'order: 0; flex: 0 1 auto; min-height: auto; min-width: auto;'
</script>

<template>
  <Ui5ResponsivePopover
    v-bind="$attrs"
    :id="`${id}-popover`"
    ref="popover"
    :open="open"
    :open-by="source"
    class="navigationPopover"
    content-width="380px"
    :horizontal-scrolling="false"
    :show-header="phone"
    placement="Auto"
    :aria-labelled-by="ariaLabelledBy"
    @update:open="onOpenState"
    @before-open="emit('beforeOpen', $event)"
    @after-open="emit('afterOpen', $event)"
    @before-close="emit('beforeClose', $event)"
    @after-close="emit('afterClose', $event)"
  >
    <div :id="_container ? `${id}-container` : `${id}-content`" class="sapMFlexBoxFit" :class="[flexBox, { navigationPopover: _container }]">
      <!-- The main navigation link area -->
      <div v-if="titleVisible" :id="`${id}-header`" class="navigationPopoverTitleH1 navigationPopoverHeader sapMFlexItem" :class="[flexBox]">
        <div :class="flexItem" :style="flexItemStyle">
          <div v-if="_container" :id="`${id}-title`" class="sapMTitle sapMTitleStyleAuto sapMTitleNoWrap sapMTitleMaxWidth sapFontHeader5Size" role="heading" aria-level="2">
            <span :id="`${id}-title-inner`" class="sapUiSelectable">
              <Ui5Link :id="`${id}-title-link`" :text="linkText" :href="mainLink.href" :target="mainLink.target" :enabled="Boolean(mainLink.href)" wrapping @press="onLinkPress($event, { text: mainLink.title ?? null, href: mainLink.href, internalHref: mainLink.internalHref })" />
            </span>
          </div>
          <Ui5Link v-else :id="`${id}-title-link`" class="sapFontHeader5Size" :text="linkText" :href="mainLink.href" :target="mainLink.target" :enabled="Boolean(mainLink.href)" wrapping @press="onLinkPress($event, { text: mainLink.title ?? null, href: mainLink.href, internalHref: mainLink.internalHref })" />
        </div>
        <div v-if="mainLink.subtitle" :class="flexItem" :style="flexItemStyle">
          <Ui5Text :id="`${id}-subtitle`" :text="mainLink.subtitle" />
        </div>
      </div>
      <span v-else :id="`sap-ui-invisible-${id}-header`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
      <!-- The extra content -->
      <div v-if="hasExtraContent" class="sapMFlexItem" :class="[flexItem]" :style="flexItemStyle">
        <slot name="extraContent" />
      </div>
      <div v-else-if="_container" class="sapUiHiddenPlaceholder" :class="[flexItem]" :style="flexItemStyle">
        <span :id="`sap-ui-invisible-${id}-defaultExtraContent`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
      </div>
      <div v-if="defaultExtraContentVisible" :class="[flexItem]" :style="flexItemStyle">
        <div :id="`${id}-defaultExtraContent`" class="sapUiForm sapUiFormM navigationPopoverDefaultExtraContent">
          <span class="sapMTitle sapMTitleStyleAuto sapMTitleNoWrap sapMTitleMaxWidth">{{ ui5NavigationPopoverMessage('POPOVER_MSG_NO_CONTENT') }}</span>
        </div>
      </div>
      <!-- The separator and the available actions -->
      <div v-if="separatorVisible" :id="`${id}-separator`" class="navigationPopoverSeparator sapMFlexItem" :class="[flexBox]" />
      <span v-else :id="`sap-ui-invisible-${id}-separator`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
      <div v-if="actionAreaVisible" :id="`${id}-actions`" class="navigationPopoverAvailableLinks sapMFlexItem" :class="[flexBox]">
        <template v-for="(action, index) in actions" :key="index">
          <div v-if="action.json.visible" class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" :class="[flexBox, action.json.description ? 'navigationPopoverAvailableLinkGroup' : 'navigationPopoverAvailableLinkWithoutGroup']" :style="flexItemStyle">
            <div :class="flexItem" :style="flexItemStyle">
              <Ui5Link :id="`${id}-action-${index}`" :text="action.json.text ?? ''" :href="action.json.href" :target="action.json.target" wrapping @press="onLinkPress($event, { text: action.json.text, href: action.json.href, internalHref: action.json.internalHref })" />
            </div>
            <div :class="flexItem" :style="flexItemStyle">
              <Ui5Text :id="`${id}-action-${index}-description`" :text="action.json.description ?? ''" />
            </div>
          </div>
          <span v-else :id="`sap-ui-invisible-${id}-action-${index}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
        </template>
      </div>
      <span v-else :id="`sap-ui-invisible-${id}-actions`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
      <!-- The personalization link -->
      <div v-if="personalizationVisible" :id="`${id}-personalization`" class="sapMFlexBox sapMHBox sapMFlexBoxJustifyEnd sapMFlexBoxAlignItemsStretch sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch sapMFlexBoxBGTransparent navigationPopoverPersonalizationButton sapMFlexItem">
        <div :class="flexItem" :style="flexItemStyle">
          <Ui5Button :id="`${id}-personalizationButton`" type="Transparent" :text="personalizationLabel" @press="openPersonalization" />
        </div>
      </div>
      <span v-else :id="`sap-ui-invisible-${id}-personalization`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
    </div>
  </Ui5ResponsivePopover>
  <Ui5Dialog v-if="_container" v-model:open="personalizationOpen" :title="personalizationLabel" content-width="28rem" content-height="35rem" :stretch="phone">
    <ul class="sapMListUl">
      <li v-for="action in actionChoices" :key="action.key" class="sapMLIB">
        <Ui5CheckBox :text="action.text ?? action.key" :selected="personalization.get(action.key)" @update:selected="personalization.set(action.key, $event)" />
      </li>
    </ul>
    <template #buttons>
      <Ui5Button :text="messages.ok" type="Emphasized" @press="savePersonalization" />
      <Ui5Button :text="messages.cancel" @press="personalizationOpen = false" />
    </template>
  </Ui5Dialog>
</template>
