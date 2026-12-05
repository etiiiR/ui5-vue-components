<script setup lang="ts">
import type { Ui5NotificationListBaseCloseEvent } from './ui5NotificationListBase'
import type { Ui5NotificationListItemProps, Ui5NotificationListItemPublicApi } from './ui5NotificationListItem'
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue'
import Ui5Avatar from './Ui5Avatar.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Link from './Ui5Link.vue'
import { createUi5NotificationListBaseApi } from './ui5NotificationListBase'
import { ui5NotificationListItemMetadata } from './ui5NotificationListItemMetadata'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import { ui5StandaloneMessages } from './ui5StandaloneMessages'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5NotificationListItemProps>(), {
  visible: true,
  type: 'Active',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  priority: 'None',
  title: '',
  datetime: '',
  showButtons: true,
  showCloseButton: true,
  authorName: '',
  description: '',
  authorInitials: null,
  truncate: true,
  hideShowMoreButton: false,
  authorAvatarColor: 'Accent6',
})
const emit = defineEmits<{
  'close': [event: Ui5NotificationListBaseCloseEvent]
  'update:priority': [value: NonNullable<Ui5NotificationListItemProps['priority']>]
  'update:title': [value: string]
  'update:datetime': [value: string]
  'update:showButtons': [value: boolean]
  'update:showCloseButton': [value: boolean]
  'update:authorName': [value: string]
  'update:authorPicture': [value: string | undefined]
  'update:description': [value: string]
  'update:authorInitials': [value: string | null]
  'update:truncate': [value: boolean]
  'update:hideShowMoreButton': [value: boolean]
  'update:authorAvatarColor': [value: NonNullable<Ui5NotificationListItemProps['authorAvatarColor']>]
  'update:visible': [value: boolean]
  'update:type': [value: NonNullable<Ui5NotificationListItemProps['type']>]
  'update:unread': [value: boolean]
  'update:selected': [value: boolean]
  'update:counter': [value: number | null]
  'update:highlight': [value: NonNullable<Ui5NotificationListItemProps['highlight']>]
  'update:highlightText': [value: string]
  'update:navigated': [value: boolean]
  'update:ariaLabelledBy': [value: string[]]
}>()

const slots = defineSlots<{ buttons?: () => unknown, processingMessage?: () => unknown }>()

const generatedId = useId()
const values = reactive({ ...props })
const root = ref<HTMLLIElement | null>(null)
let api!: Ui5NotificationListItemPublicApi
watch(() => ({ ...props }), value => Object.assign(values, value))
const controlId = computed(() => props.id || `ui5-notification-list-item-${generatedId}`)
const isPriority = computed(() => values.priority !== 'None')
/** NotificationListBase#_getPriorityIcon: always message-error; the priority class colors it. */
const priorityGlyph = sapIconRegistry['message-error']
// NotificationListItemRenderer builds the list with a leading space for every id.
const labelIds = computed(() => [values.title ? ` ${controlId.value}-title` : '', values.description ? ` ${controlId.value}-descr` : '', ` ${controlId.value}-invisibleFooterText`].join(''))
const textClass = computed(() => values.truncate ? 'sapMNLIItemTextLineClamp' : undefined)
const messages = useUi5Messages(ui5StandaloneMessages)
/** NotificationListItem#_getFooterInvisibleText; NOTIFICATION_LIST_ITEM_PRIORITY gets the untranslated Priority value. */
const footerText = computed(() => [
  values.unread ? messages.value.notificationItemUnread : messages.value.notificationItemRead,
  ...(values.authorName ? [messages.value.notificationItemCreatedBy, values.authorName] : []),
  ...(values.datetime ? [formatUi5Message(messages.value.notificationDueIn, values.datetime)] : []),
  ...(values.priority !== 'None' ? [formatUi5Message(messages.value.notificationPriority, values.priority)] : []),
].join(' '))
/** NotificationListBase#_onResize: Device media range set NLIRangeSet [600px] -> sapMNLIB-LayoutS / -LayoutM. */
const layoutClass = ref<'sapMNLIB-LayoutS' | 'sapMNLIB-LayoutM' | ''>('')
/** NotificationListItem#_updateShowMoreButtonVisibility: the link shows only when the title or description is taller than 44px. */
const canTruncate = ref(false)
const titleRef = ref<HTMLElement | null>(null)
const descriptionRef = ref<HTMLElement | null>(null)
const hasActionButtons = computed(() => values.showButtons && !!slots.buttons)
function measure() {
  if (!root.value)
    return
  layoutClass.value = root.value.offsetWidth < 600 ? 'sapMNLIB-LayoutS' : 'sapMNLIB-LayoutM'
  if (!values.hideShowMoreButton)
    canTruncate.value = (titleRef.value?.scrollHeight ?? 0) > 44 || (descriptionRef.value?.scrollHeight ?? 0) > 44
}
/** NotificationListBase#_getOverflowToolbar: OverflowToolbar with style Clear (the UI5 style property is set through the Toolbar API, not v-bind). */
const toolbarRef = ref<{ setStyle?: (value: 'Clear') => unknown } | null>(null)
watch(toolbarRef, toolbar => toolbar?.setStyle?.('Clear'))
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(root.value)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())
watch(() => [values.title, values.description, values.hideShowMoreButton], () => void nextTick(measure))
function setProperty(name: keyof Ui5NotificationListItemProps, value: unknown) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return api
}
const baseApi = createUi5NotificationListBaseApi(
  controlId.value,
  values,
  ui5NotificationListItemMetadata,
  (name, value) => setProperty(name as keyof Ui5NotificationListItemProps, value),
  event => emit('close', event),
)
api = {
  ...baseApi,
  getMetadata: () => ui5NotificationListItemMetadata,
  getDescription: () => values.description,
  setDescription: value => setProperty('description', value),
  getAuthorInitials: () => values.authorInitials ?? null,
  setAuthorInitials: value => setProperty('authorInitials', value),
  getTruncate: () => values.truncate,
  setTruncate: value => setProperty('truncate', value),
  getHideShowMoreButton: () => values.hideShowMoreButton,
  setHideShowMoreButton: value => setProperty('hideShowMoreButton', value),
  getAuthorAvatarColor: () => values.authorAvatarColor,
  setAuthorAvatarColor: value => setProperty('authorAvatarColor', value),
  getAccessibilityInfo: () => ({ type: 'Notification', description: `${values.title} ${values.description}`.trim(), focusable: true }),
} as Ui5NotificationListItemPublicApi

/** The Show More link toggles truncate. */
function toggleTruncate() {
  setProperty('truncate', !values.truncate)
}
function focus() {
  root.value?.focus()
  return api
}
defineExpose(withUi5ControlBase({ ...api, focus, getDomRef: () => root.value }, ui5NotificationListItemMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <li
    v-bind="$attrs"
    :id="controlId"
    ref="root"
    class="sapMLIBFocusable sapMLIB sapMNLIB sapMNLI"
    :class="[{ sapMNLIUnread: values.unread, sapMNLINoAvatar: !values.authorInitials && !values.authorPicture }, layoutClass]"
    :style="{ display: values.visible ? undefined : 'none' }"
    tabindex="-1"
    role="listitem"
    :aria-labelledby="labelIds"
    @click="values.type === 'Active' || values.type === 'Navigation' ? baseApi.firePress() : undefined"
    @keydown.enter.stop="values.type === 'Active' || values.type === 'Navigation' ? baseApi.firePress() : undefined"
  >
    <slot name="processingMessage" />
    <div class="sapMNLIMain">
      <div class="sapMNLIItem sapMNLIItemAC">
        <div v-if="hasActionButtons" class="sapMNLIItem sapMNLIActions" @click.stop>
          <Ui5OverflowToolbar :id="`${controlId}-overflowToolbar`" ref="toolbarRef">
            <slot name="buttons" />
          </Ui5OverflowToolbar>
        </div>
        <div v-if="values.showCloseButton" class="sapMNLIItem sapMNLICloseBtn" @click.stop>
          <Ui5Button :id="`${controlId}-closeButtonX`" icon="sap-icon://decline" type="Transparent" :tooltip="messages.notificationItemClose" @press="baseApi.close()" />
        </div>
      </div>
      <div class="sapMNLIContent">
        <div class="sapMNLITitle">
          <div v-if="isPriority" class="sapMNLIBPriority" :class="`sapMNLIBPriority${values.priority}`">
            <span class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="priorityGlyph?.content" role="presentation" aria-hidden="true" style="font-family: SAP-icons" />
          </div>
          <div :id="`${controlId}-title`" ref="titleRef" class="sapMNLITitleText" :class="textClass">
            {{ values.title }}
          </div>
        </div>
        <div :id="`${controlId}-descr`" ref="descriptionRef" class="sapMNLIDescription" :class="[{ sapMNLIDescriptionNoText: !values.description }, textClass]">
          {{ values.description }}
        </div>
        <div class="sapMNLIFooter">
          <div class="sapMNLIFooterItem">
            {{ values.authorName }}
          </div>
          <div v-if="values.authorName && values.datetime" class="sapMNLIFooterItem sapMNLIFooterBullet">
            ·
          </div>
          <div class="sapMNLIFooterItem">
            {{ values.datetime }}
          </div>
          <div v-if="!values.hideShowMoreButton" class="sapMNLIShowMore" @click.stop>
            <Ui5Link v-if="canTruncate" :id="`${controlId}-showMoreButton`" accessible-role="Button" :text="values.truncate ? messages.notificationItemShowMore : messages.notificationItemShowLess" @press="toggleTruncate" />
            <span v-else :id="`sap-ui-invisible-${controlId}-showMoreButton`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
          </div>
          <span :id="`${controlId}-invisibleFooterText`" class="sapUiInvisibleText" aria-hidden="true">{{ footerText }}</span>
        </div>
      </div>
      <div class="sapMNLIImage">
        <Ui5Avatar v-if="values.authorInitials || values.authorPicture" :src="values.authorPicture" :initials="values.authorInitials ?? undefined" display-size="XS" :background-color="values.authorAvatarColor" />
      </div>
    </div>
  </li>
</template>
