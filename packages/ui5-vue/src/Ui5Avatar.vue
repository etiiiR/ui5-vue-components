<script setup lang="ts">
import type { Ui5AvatarPressEvent, Ui5AvatarProps, Ui5AvatarPublicApi, Ui5AvatarShape, Ui5AvatarSize } from './ui5Avatar'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, nextTick, onMounted, onUpdated, ref, useAttrs, useId, watch } from 'vue'
import { getUi5AvatarMessage } from './ui5AvatarMessages'
import { ui5AvatarPlaceholderMessages } from './ui5AvatarPlaceholderMessages'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5ImageAccessibilityMessage } from './ui5ImageAccessibilityMessages'
import Ui5LightBox from './Ui5LightBox.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5AvatarProps>(), {
  src: null,
  initials: null,
  displayShape: 'Circle',
  displaySize: 'S',
  customDisplaySize: '3rem',
  customFontSize: '1.125rem',
  imageFitType: 'Cover',
  fallbackIcon: null,
  backgroundColor: 'Accent6',
  showBorder: false,
  badgeIcon: '',
  badgeTooltip: null,
  badgeValueState: undefined,
  badgeIconColor: undefined,
  detailBox: null,
  decorative: false,
  ariaHasPopup: 'None',
  enabled: true,
  active: false,
  tooltip: null,
  ariaLabel: null,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
})

const emit = defineEmits<{ 'press': [event?: Ui5AvatarPressEvent], 'update:src': [value: string | null], 'update:initials': [value: string | null], 'update:displayShape': [value: Ui5AvatarShape], 'update:displaySize': [value: Ui5AvatarSize], 'update:enabled': [value: boolean] }>()
const instance = getCurrentInstance()
const attrs = useAttrs()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-avatar-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const initialsHolder = ref<HTMLElement | null>(null)
const imageLoadError = ref(false)
const wideInitials = ref(false)
const lightBoxOpen = ref(false)
const accentColors = ['Accent1', 'Accent2', 'Accent3', 'Accent4', 'Accent5', 'Accent6', 'Accent7', 'Accent8', 'Accent9', 'Accent10']
let pickedRandomColor: string | null = null
let spacePressed = false
let interruptSpace = false

const placeholderMessages = useUi5Messages(ui5AvatarPlaceholderMessages)
const AVATAR_ICON_NONE = 'sap-icon://avatar-icon-none'
const badgeTooltips: Record<string, 'AVATAR_TOOLTIP_ZOOMIN' | 'AVATAR_TOOLTIP_CAMERA' | 'AVATAR_TOOLTIP_EDIT'> = {
  'sap-icon://zoom-in': 'AVATAR_TOOLTIP_ZOOMIN',
  'sap-icon://camera': 'AVATAR_TOOLTIP_CAMERA',
  'sap-icon://edit': 'AVATAR_TOOLTIP_EDIT',
}

function isIconUri(value: string | null | undefined): value is string {
  return !!value && value.startsWith('sap-icon://')
}
function iconInfo(uri: string | null | undefined) {
  if (!isIconUri(uri))
    return undefined
  return sapIconRegistry[uri.slice('sap-icon://'.length).split('/').at(-1) ?? '']
}

const hasDetailBox = computed(() => !!props.detailBox)
const srcIsIcon = computed(() => isIconUri(props.src))
// Avatar._areInitialsValid: 1-3 Latin letters including Latin-1 accented letters.

const initialsValid = computed(() => /^[a-z\u00C0-\u00D6\u00D8-\u00DC]{1,3}$/i.test(props.initials ?? ''))
// Avatar._setActualDisplayType / _getImageFallbackType / _setUseDefaultIcon
const actualDisplayType = computed(() => props.src ? (srcIsIcon.value ? 'Icon' : 'Image') : props.initials && initialsValid.value ? 'Initials' : 'Icon')
const imageFallbackType = computed(() => props.initials && initialsValid.value ? 'Initials' : 'Icon')
const useDefaultIcon = computed(() => {
  if (!props.src)
    return !initialsValid.value
  if (srcIsIcon.value)
    return !iconInfo(props.src)
  return imageLoadError.value
})
const defaultIconPath = computed(() => isIconUri(props.fallbackIcon) ? props.fallbackIcon : props.displayShape === 'Square' ? 'sap-icon://product' : 'sap-icon://person-placeholder')
const iconSrc = computed(() => srcIsIcon.value && !useDefaultIcon.value ? props.src! : defaultIconPath.value)
const iconGlyph = computed(() => iconInfo(iconSrc.value))
const renderIcon = computed(() => actualDisplayType.value === 'Icon' || imageFallbackType.value === 'Icon')
const renderInitials = computed(() => !renderIcon.value && (actualDisplayType.value === 'Initials' || imageFallbackType.value === 'Initials'))
// After an image load error SAP swaps sapFAvatarImage for the fallback type class (_cleanCSS);
// three initials wider than the avatar switch to the icon (_wideInitialsIcon).
const typeClass = computed(() => {
  if (actualDisplayType.value === 'Image' && imageLoadError.value)
    return imageFallbackType.value
  if (actualDisplayType.value === 'Initials' && wideInitials.value)
    return 'Icon'
  return actualDisplayType.value
})

const pressListener = computed(() => Boolean(instance?.vnode.props?.onPress))
// A detail box attaches LightBox#open as a press listener unless the source is an icon.
const hasPressListeners = computed(() => pressListener.value || (hasDetailBox.value && !srcIsIcon.value))
const role = computed(() => {
  const hasSrc = (!useDefaultIcon.value && hasDetailBox.value) || !hasDetailBox.value
  if (hasPressListeners.value && hasSrc)
    return 'button'
  return props.decorative ? 'presentation' : 'img'
})

const badgeIconSource = computed(() => {
  if (hasDetailBox.value && !srcIsIcon.value)
    return 'sap-icon://zoom-in'
  return props.badgeIcon && iconInfo(props.badgeIcon) ? props.badgeIcon : undefined
})
const defaultTooltip = computed(() => getUi5AvatarMessage('AVATAR_TOOLTIP'))
const badgeTooltipText = computed(() => {
  if (props.badgeTooltip)
    return props.badgeTooltip
  const key = props.badgeIcon ? badgeTooltips[props.badgeIcon] : undefined
  return key ? getUi5AvatarMessage(key) : defaultTooltip.value
})
const badge = computed(() => {
  const hasSrc = (!useDefaultIcon.value && hasDetailBox.value) || !hasDetailBox.value
  const hideBadge = hasDetailBox.value && srcIsIcon.value && !props.badgeIcon
  if (!hasSrc || hideBadge)
    return null
  if (props.badgeIcon === AVATAR_ICON_NONE)
    return { glyph: undefined, tooltip: badgeTooltipText.value }
  if (!badgeIconSource.value)
    return null
  return { glyph: iconInfo(badgeIconSource.value), tooltip: badgeTooltipText.value }
})

const actualBackgroundColor = computed(() => {
  if (props.backgroundColor !== 'Random') {
    pickedRandomColor = null
    return props.backgroundColor
  }
  pickedRandomColor ??= accentColors[Math.floor(Math.random() * accentColors.length)]!
  return pickedRandomColor
})
const ariaLabelText = computed(() => {
  if (props.decorative && !hasPressListeners.value)
    return ''
  if (props.tooltip)
    return props.tooltip
  const custom = badgeTooltipText.value
  const badgeText = custom && custom !== defaultTooltip.value ? `${defaultTooltip.value} ${custom}` : defaultTooltip.value
  return props.initials ? `${badgeText} ${props.initials}` : badgeText
})
const invisibleTextId = computed(() => `${controlId.value}-InvisibleText`)
const labelledBy = computed(() => props.ariaLabelledBy.length ? [...props.ariaLabelledBy, ...(props.initials ? [invisibleTextId.value] : [])].join(' ') : undefined)
const describedBy = computed(() => props.ariaDescribedBy.join(' ') || undefined)
const ariaHasPopupValue = computed(() => props.ariaHasPopup === 'None' ? undefined : props.ariaHasPopup.toLowerCase() as 'dialog' | 'grid' | 'listbox' | 'menu' | 'tree')
const isActive = computed(() => props.active && props.enabled && role.value === 'button')
const classes = computed(() => [
  `sapFAvatarColor${actualBackgroundColor.value}`,
  `sapFAvatar${props.displaySize}`,
  `sapFAvatar${typeClass.value}`,
  `sapFAvatar${props.displayShape}`,
  {
    sapMAvatarPressed: isActive.value,
    sapMPointer: props.enabled && role.value === 'button',
    sapFAvatarFocusable: props.enabled && role.value === 'button',
    sapMAvatarDisabled: !props.enabled,
    sapFAvatarBorder: props.showBorder,
  },
  props.badgeValueState && props.badgeValueState !== 'None' ? `sapFAvatar${props.badgeValueState}` : undefined,
  props.badgeIconColor ? `sapFAvatarBadgeColor${props.badgeIconColor}` : undefined,
])
const imageUrl = computed(() => `url('${(props.src ?? '').replaceAll('\\', '\\\\').replaceAll('\'', '\\\'')}')`)
const customStyles = computed(() => props.displaySize === 'Custom' ? { width: props.customDisplaySize, height: props.customDisplaySize, fontSize: props.customFontSize } : undefined)

// Avatar._loadImage: preload the image and fall back on error.
let loadingSrc: string | null = null
watch(() => props.src, (src) => {
  imageLoadError.value = false
  loadingSrc = src
  if (!src || isIconUri(src) || typeof window === 'undefined' || typeof window.Image !== 'function')
    return
  const image = new window.Image()
  image.onerror = () => {
    if (loadingSrc === src)
      imageLoadError.value = true
  }
  image.src = src
}, { immediate: true })

// Avatar._checkInitialsHolderWidth
function checkInitialsHolderWidth() {
  const holder = initialsHolder.value
  if (wideInitials.value || !root.value || !holder || (props.initials ?? '').length !== 3)
    return
  if (holder.offsetWidth >= root.value.offsetWidth)
    wideInitials.value = true
}
onMounted(() => {
  checkInitialsHolderWidth()
  if (typeof document !== 'undefined')
    document.fonts?.ready.then(checkInitialsHolderWidth).catch(() => undefined)
})
onUpdated(checkInitialsHolderWidth)
watch(() => [props.initials, props.displaySize, props.customDisplaySize, props.customFontSize], () => {
  wideInitials.value = false
  void nextTick(checkInitialsHolderWidth)
})

const api: Ui5AvatarPublicApi = {} as Ui5AvatarPublicApi

function handlePress(event?: MouseEvent | KeyboardEvent) {
  if (!props.enabled || (useDefaultIcon.value && hasDetailBox.value))
    return
  if (pressListener.value)
    emit('press', event ? { originalEvent: event } : undefined)
  if (hasDetailBox.value && !srcIsIcon.value)
    lightBoxOpen.value = true
}
function onClick(event: MouseEvent) {
  if (hasDetailBox.value)
    event.stopPropagation()
  handlePress(event)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Shift' || event.key === 'Escape')
    interruptSpace = spacePressed
  if (event.key === ' ') {
    spacePressed = true
    event.preventDefault()
  }
  if (event.key === 'Enter')
    handlePress(event)
}
function onKeyup(event: KeyboardEvent) {
  if (event.key !== ' ')
    return
  if (!interruptSpace)
    handlePress(event)
  interruptSpace = false
  spacePressed = false
  event.stopPropagation()
}
function update(key: 'src' | 'initials' | 'displayShape' | 'displaySize' | 'enabled', value: unknown) {
  if (key === 'src')
    emit('update:src', value as string | null)
  else if (key === 'initials')
    emit('update:initials', value as string | null)
  else if (key === 'displayShape')
    emit('update:displayShape', value as Ui5AvatarShape)
  else if (key === 'displaySize')
    emit('update:displaySize', value as Ui5AvatarSize)
  else emit('update:enabled', value as boolean)
}

Object.assign(api, {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  focus: () => root.value?.focus(),
  getSrc: () => props.src ?? null,
  setSrc: (value: string | null) => {
    update('src', value)
    return api
  },
  getInitials: () => props.initials ?? null,
  setInitials: (value: string | null) => {
    update('initials', value)
    return api
  },
  getDisplayShape: () => props.displayShape,
  setDisplayShape: (value: Ui5AvatarShape) => {
    update('displayShape', value)
    return api
  },
  getDisplaySize: () => props.displaySize,
  setDisplaySize: (value: Ui5AvatarSize) => {
    update('displaySize', value)
    return api
  },
  getEnabled: () => props.enabled,
  setEnabled: (value: boolean) => {
    update('enabled', value)
    return api
  },
  firePress: (event?: MouseEvent | KeyboardEvent) => {
    if (pressListener.value)
      emit('press', event ? { originalEvent: event } : undefined)
    return api
  },
  getAccessibilityInfo: () => {
    if (props.decorative && !hasPressListeners.value)
      return {}
    return {
      role: role.value,
      type: getUi5ImageAccessibilityMessage(role.value === 'button' ? 'ACC_CTR_TYPE_BUTTON' : 'ACC_CTR_TYPE_IMAGE'),
      description: ariaLabelText.value,
      focusable: role.value === 'button',
      enabled: props.enabled,
    }
  },
  getFormDoNotAdjustWidth: () => true as const,
})
defineExpose(api)
</script>

<template>
  <span
    :id="controlId"
    ref="root"
    v-bind="attrs"
    class="sapFAvatar"
    :class="classes"
    :style="customStyles"
    :role="enabled ? role : undefined"
    :tabindex="enabled && role === 'button' ? 0 : undefined"
    :aria-hidden="enabled && role === 'presentation' ? 'true' : undefined"
    :disabled="enabled ? undefined : 'disabled'"
    :title="ariaLabelText && tooltip ? tooltip : undefined"
    :aria-label="ariaLabelText || undefined"
    :aria-labelledby="labelledBy"
    :aria-describedby="describedBy"
    :aria-haspopup="ariaHasPopupValue"
    @click="onClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
  >
    <span
      v-if="renderIcon || (renderInitials && (initials ?? '').length === 3)"
      :id="`${controlId}-icon`" role="presentation" aria-hidden="true" :aria-label="placeholderMessages.imagePlaceholder"
      :data-sap-ui-icon-content="iconGlyph?.content" class="sapUiIcon sapFAvatarTypeIcon"
      :class="{ sapUiIconMirrorInRTL: !iconGlyph?.suppressMirroring, sapFAvatarHiddenIcon: !renderIcon && !wideInitials }"
      style="font-family: SAP-icons;"
    />
    <span v-if="renderInitials" ref="initialsHolder" class="sapFAvatarInitialsHolder" :style="wideInitials ? { display: 'none' } : undefined">{{ initials }}</span>
    <span
      v-if="actualDisplayType === 'Image'" class="sapFAvatarImageHolder" :class="`sapFAvatarImage${imageFitType}`"
      :style="{ backgroundImage: imageUrl }"
    />
    <div v-if="badge" class="sapFAvatarBadgeIconActiveArea" :style="customDisplaySize ? { fontSize: customDisplaySize } : undefined">
      <span class="sapFAvatarBadgeIcon">
        <span
          :id="`${controlId}-badge`" role="presentation" aria-hidden="true" :aria-label="badge.tooltip || undefined"
          :data-sap-ui-icon-content="badge.glyph?.content" class="sapUiIcon" :class="{ sapUiIconMirrorInRTL: badge.glyph && !badge.glyph.suppressMirroring }"
          style="font-family: SAP-icons;"
        ><span v-if="badge.tooltip" :title="badge.tooltip" aria-hidden="true" class="sapUiIconTitle" /></span>
      </span>
    </div>
    <Ui5LightBox v-if="detailBox" v-bind="detailBox" v-model:open="lightBoxOpen" />
    <Teleport v-if="labelledBy && initials" to="body">
      <span :id="invisibleTextId" class="sapUiInvisibleText" aria-hidden="true">{{ initials }}</span>
    </Teleport>
  </span>
</template>
