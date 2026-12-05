<script setup lang="ts">
import type { Ui5ButtonProps } from './ui5Button'
import type { Ui5MenuEvent, Ui5MenuPublicApi } from './ui5Menu'
import type { Ui5MenuButtonEvent, Ui5MenuButtonMenu, Ui5MenuButtonProps, Ui5MenuButtonPublicApi } from './ui5MenuButton'
import type { Ui5MenuItemPublicApi } from './ui5MenuItem'
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, reactive, ref, useAttrs, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5Menu from './Ui5Menu.vue'
import { ui5MenuButtonMessages } from './ui5MenuButtonMessages'
import { ui5MenuButtonMetadata } from './ui5MenuButtonMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5MenuButtonProps>(), {
  id: undefined,
  text: '',
  type: 'Default',
  width: '',
  enabled: true,
  icon: '',
  activeIcon: null,
  iconDensityAware: true,
  textDirection: 'Inherit',
  buttonMode: 'Regular',
  menuPosition: 'BeginBottom',
  useDefaultActionOnly: false,
  tooltip: null,
  visible: true,
  menu: null,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
})

const emit = defineEmits<{
  'defaultAction': [event: Ui5MenuButtonEvent]
  /** The user chose an item of the menu (items given as settings have no `press` of their own). */
  'itemSelected': [event: Ui5MenuEvent<'itemSelected', { item?: Ui5MenuItemPublicApi }>]
  'beforeMenuOpen': [event: Ui5MenuButtonEvent]
  'update:text': [value: string]
  'update:type': [value: NonNullable<Ui5MenuButtonProps['type']>]
  'update:width': [value: string | null]
  'update:enabled': [value: boolean]
  'update:icon': [value: string]
  'update:activeIcon': [value: string | null]
  'update:iconDensityAware': [value: boolean]
  'update:textDirection': [value: NonNullable<Ui5MenuButtonProps['textDirection']>]
  'update:buttonMode': [value: NonNullable<Ui5MenuButtonProps['buttonMode']>]
  'update:menuPosition': [value: NonNullable<Ui5MenuButtonProps['menuPosition']>]
  'update:useDefaultActionOnly': [value: boolean]
  'update:visible': [value: boolean]
  'update:menu': [value: Ui5MenuButtonMenu | null]
  'update:ariaLabelledBy': [value: Ui5ButtonProps['ariaLabelledBy']]
  'update:ariaDescribedBy': [value: Ui5ButtonProps['ariaDescribedBy']]
}>()

const attrs = useAttrs()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-menu-button-${generatedId}`)
const local = reactive({ ...props })
const button = ref<InstanceType<typeof Ui5Button> | null>(null)
const arrowButton = ref<InstanceType<typeof Ui5Button> | null>(null)
const menuControl = ref<InstanceType<typeof Ui5Menu> | null>(null)
const menuOpen = ref(false)
const defaultText = ref(local.text ?? '')
const defaultIcon = ref(local.icon ?? '')
const lastSelectedItem = ref<Ui5MenuItemPublicApi | null>(null)
const isSplit = computed(() => local.buttonMode === 'Split')
let publicApi!: Ui5MenuButtonPublicApi

watch(() => ({ ...props }), (value) => {
  Object.assign(local, value)
})
watch(() => local.text, (value) => {
  if (!lastSelectedItem.value || local.useDefaultActionOnly)
    defaultText.value = value ?? ''
  emit('update:text', value ?? '')
})
watch(() => local.icon, (value) => {
  if (!lastSelectedItem.value || local.useDefaultActionOnly)
    defaultIcon.value = value ?? ''
  emit('update:icon', value ?? '')
})

function makeEvent(type: Ui5MenuButtonEvent['type']): Ui5MenuButtonEvent {
  const parameters = Object.freeze({})
  return {
    type,
    target: publicApi,
    parameters,
    getId: () => type,
    getSource: () => publicApi,
    getParameter: () => undefined,
    getParameters: () => parameters,
  }
}

function isMenuApi(value: Ui5MenuButtonMenu | null | undefined): value is Ui5MenuPublicApi {
  return Boolean(value && 'openBy' in value && typeof value.openBy === 'function')
}

function getMenuApi(): Ui5MenuPublicApi | null {
  return isMenuApi(local.menu) ? local.menu : menuControl.value as unknown as Ui5MenuPublicApi | null
}

const menuDomRefId = computed(() => getMenuApi()?.getDomRefId() ?? `${controlId.value}-menu-rp`)

function openMenu(opener = button.value) {
  if (!local.enabled)
    return
  emit('beforeMenuOpen', makeEvent('beforeMenuOpen'))
  const menu = getMenuApi()
  if (!menu)
    return
  menuOpen.value = true
  if (!menu.getTitle())
    menu.setTitle(local.text ?? '')
  menu.openBy(opener?.getDomRef?.() ?? null)
}

function onButtonPress() {
  if (isSplit.value) {
    emit('defaultAction', makeEvent('defaultAction'))
    return
  }
  if (getMenuApi()?.isOpen()) {
    getMenuApi()?.close()
    menuOpen.value = false
    return
  }
  openMenu()
}

function onArrowPress() {
  if (getMenuApi()?.isOpen()) {
    getMenuApi()?.close()
    menuOpen.value = false
    return
  }
  openMenu(arrowButton.value)
}

function onMenuItemSelected(event: Ui5MenuEvent<'itemSelected', { item?: Ui5MenuItemPublicApi }>) {
  emit('itemSelected', event)
  const item = event.getParameter('item')
  if (!item)
    return
  if (isSplit.value && !local.useDefaultActionOnly) {
    lastSelectedItem.value = item
    if (defaultText.value)
      local.text = item.getText()
    if (defaultIcon.value)
      local.icon = item.getIcon()
  }
}

function onKeydown(event: KeyboardEvent) {
  if (!local.enabled)
    return
  const openByArrow = (event.key === 'ArrowDown' || event.key === 'ArrowUp') && (event.altKey || event.metaKey)
  if (event.key === 'F4' || openByArrow) {
    event.preventDefault()
    event.stopPropagation()
    openMenu()
  }
  else if ((event.key === 'Enter' || event.key === 'Tab') && menuOpen.value) {
    getMenuApi()?.close()
    menuOpen.value = false
  }
}

function fireDefaultAction() {
  emit('defaultAction', makeEvent('defaultAction'))
}

const buttonProps = computed<Ui5ButtonProps>(() => ({
  id: `${controlId.value}-internalBtn`,
  text: local.text ?? '',
  type: local.type,
  width: isSplit.value ? '' : '100%',
  enabled: local.enabled,
  icon: local.icon ?? '',
  activeIcon: local.activeIcon,
  iconDensityAware: local.iconDensityAware,
  textDirection: local.textDirection,
  tooltip: local.tooltip,
  visible: local.visible,
  ariaHasPopup: isSplit.value ? 'None' : 'Menu',
  ariaLabelledBy: local.ariaLabelledBy,
  ariaDescribedBy: local.ariaDescribedBy,
  class: isSplit.value ? 'sapMSBText' : undefined,
}))

const messages = useUi5Messages(ui5MenuButtonMessages)
const arrowProps = computed<Ui5ButtonProps>(() => ({
  id: `${controlId.value}-arrow`,
  type: local.type,
  enabled: local.enabled,
  icon: 'sap-icon://slim-arrow-down',
  tooltip: local.tooltip,
  visible: local.visible,
  ariaHasPopup: 'Menu',
  ariaLabel: local.text ? formatUi5Message(messages.value.arrowLabel, local.text) : messages.value.arrowLabelWithoutText,
  class: 'sapMSBArrow',
}))

const menuSettings = computed(() => !isMenuApi(local.menu) ? local.menu : null)
const style = computed(() => ({ ...attrs.style as Record<string, string>, ...(local.width ? { width: local.width } : {}) }))

function openMenuByKeyboard() {
  openMenu()
  return publicApi
}

function getMenu() {
  return local.menu ?? null
}

function setMenu(value: Ui5MenuButtonMenu | null) {
  local.menu = value
  emit('update:menu', value)
  return publicApi
}

function destroyMenu() {
  return setMenu(null)
}

function getProperty(name: keyof Ui5MenuButtonProps) {
  return local[name]
}

function setProperty<Name extends keyof Ui5MenuButtonProps>(name: Name, value: Ui5MenuButtonProps[Name]) {
  if (name === 'menu')
    return setMenu(value as Ui5MenuButtonMenu | null)
  local[name] = value as never
  switch (name) {
    case 'text':
      emit('update:text', value as string)
      break
    case 'type':
      emit('update:type', value as NonNullable<Ui5MenuButtonProps['type']>)
      break
    case 'width':
      emit('update:width', value as string | null)
      break
    case 'enabled':
      emit('update:enabled', value as boolean)
      break
    case 'visible':
      emit('update:visible', value as boolean)
      break
    case 'icon':
      emit('update:icon', value as string)
      break
    case 'activeIcon':
      emit('update:activeIcon', value as string | null)
      break
    case 'iconDensityAware':
      emit('update:iconDensityAware', value as boolean)
      break
    case 'textDirection':
      emit('update:textDirection', value as NonNullable<Ui5MenuButtonProps['textDirection']>)
      break
    case 'buttonMode':
      emit('update:buttonMode', value as NonNullable<Ui5MenuButtonProps['buttonMode']>)
      break
    case 'menuPosition':
      emit('update:menuPosition', value as NonNullable<Ui5MenuButtonProps['menuPosition']>)
      break
    case 'useDefaultActionOnly':
      emit('update:useDefaultActionOnly', value as boolean)
      break
    case 'ariaLabelledBy':
      emit('update:ariaLabelledBy', value as Ui5ButtonProps['ariaLabelledBy'])
      break
    case 'ariaDescribedBy':
      emit('update:ariaDescribedBy', value as Ui5ButtonProps['ariaDescribedBy'])
      break
  }
  return publicApi
}

function removeAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: Ui5ButtonProps['ariaLabelledBy'] extends (infer T)[] | undefined ? T : never) {
  const values = [...(local[name] ?? [])]
  const index = values.findIndex((entry) => {
    if (entry === value)
      return true
    const id = typeof value === 'string' ? value : value?.getId()
    return id != null && (typeof entry === 'string' ? entry : entry.getId()) === id
  })
  if (index < 0)
    return null
  const [removed] = values.splice(index, 1)
  setProperty(name, values)
  return removed ?? null
}

function removeAllAssociations(name: 'ariaLabelledBy' | 'ariaDescribedBy') {
  const values = [...(local[name] ?? [])]
  setProperty(name, [])
  return values
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => button.value?.getDomRef?.() ?? null,
  getFocusDomRef: () => button.value?.getFocusDomRef?.() ?? null,
  getMetadata: () => ui5MenuButtonMetadata,
  isA: (name: string | string[]) => ui5MenuButtonMetadata.isA(name),
  toString: () => `Element sap.m.MenuButton#${controlId.value}`,
  getProperty,
  setProperty,
  getText: () => local.text ?? '',
  setText: (value: string | null) => setProperty('text', value),
  getType: () => local.type ?? 'Default',
  setType: (value: NonNullable<Ui5MenuButtonProps['type']>) => setProperty('type', value),
  getWidth: () => local.width ?? '',
  setWidth: (value: string | null) => setProperty('width', value),
  getEnabled: () => local.enabled ?? true,
  setEnabled: (value: boolean) => setProperty('enabled', value),
  getVisible: () => local.visible ?? true,
  setVisible: (value: boolean) => setProperty('visible', value),
  getIcon: () => local.icon ?? '',
  setIcon: (value: string | null) => setProperty('icon', value),
  getIconDensityAware: () => local.iconDensityAware ?? true,
  setIconDensityAware: (value: boolean) => setProperty('iconDensityAware', value),
  getActiveIcon: () => local.activeIcon ?? null,
  setActiveIcon: (value: string | null) => setProperty('activeIcon', value),
  getTextDirection: () => local.textDirection ?? 'Inherit',
  setTextDirection: (value: NonNullable<Ui5MenuButtonProps['textDirection']>) => setProperty('textDirection', value),
  getButtonMode: () => local.buttonMode ?? 'Regular',
  setButtonMode: (value: NonNullable<Ui5MenuButtonProps['buttonMode']>) => setProperty('buttonMode', value),
  getMenuPosition: () => local.menuPosition ?? 'BeginBottom',
  setMenuPosition: (value: NonNullable<Ui5MenuButtonProps['menuPosition']>) => setProperty('menuPosition', value),
  getUseDefaultActionOnly: () => local.useDefaultActionOnly ?? false,
  setUseDefaultActionOnly: (value: boolean) => setProperty('useDefaultActionOnly', value),
  getMenu,
  setMenu,
  destroyMenu,
  openMenuByKeyboard,
  getAccessibilityInfo: () => ({ role: 'button' as const, type: 'Menu Button', description: local.text ?? '', focusable: true, enabled: local.enabled ?? true }),
  focus: () => button.value?.focus?.(),
  getTooltip: () => local.tooltip ?? null,
  setTooltip: (value: Ui5ButtonProps['tooltip']) => setProperty('tooltip', value),
  getAriaLabelledBy: () => local.ariaLabelledBy ?? [],
  addAriaLabelledBy: (value: Ui5ButtonProps['ariaLabelledBy'] extends (infer T)[] | undefined ? T : never) => setProperty('ariaLabelledBy', [...(local.ariaLabelledBy ?? []), value]),
  removeAriaLabelledBy: (value: Ui5ButtonProps['ariaLabelledBy'] extends (infer T)[] | undefined ? T : never) => removeAssociation('ariaLabelledBy', value),
  removeAllAriaLabelledBy: () => removeAllAssociations('ariaLabelledBy'),
  getAriaDescribedBy: () => local.ariaDescribedBy ?? [],
  addAriaDescribedBy: (value: Ui5ButtonProps['ariaDescribedBy'] extends (infer T)[] | undefined ? T : never) => setProperty('ariaDescribedBy', [...(local.ariaDescribedBy ?? []), value]),
  removeAriaDescribedBy: (value: Ui5ButtonProps['ariaDescribedBy'] extends (infer T)[] | undefined ? T : never) => removeAssociation('ariaDescribedBy', value),
  removeAllAriaDescribedBy: () => removeAllAssociations('ariaDescribedBy'),
  getIdForLabel: () => `${controlId.value}-internalBtn-content`,
  getToolbarInteractive: () => ({ domRef: button.value?.getDomRef?.(), canOverflow: false }),
  getFormDoNotAdjustWidth: () => false,
} as unknown as Ui5MenuButtonPublicApi

defineExpose(withUi5ControlBase(publicApi, ui5MenuButtonMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    v-show="local.visible"
    v-bind="attrs"
    :id="controlId"
    class="sapMMenuBtn"
    :class="[`sapMMenuBtn${local.buttonMode}`, { sapMMenuBtnDisabled: !local.enabled }]"
    :style="style"
    @keydown="onKeydown"
  >
    <div v-if="isSplit" class="sapMSB" :class="[`sapMSB${local.type}`, { sapMSBHasIcon: Boolean(local.icon) }]" role="group">
      <div class="sapMSBInner" :class="{ sapMSBInnerDisabled: !local.enabled }">
        <Ui5Button
          v-bind="buttonProps"
          ref="button"
          @press="fireDefaultAction"
        />
        <Ui5Button
          v-bind="arrowProps"
          ref="arrowButton"
          :aria-controls="menuOpen ? menuDomRefId : undefined"
          :aria-expanded="String(menuOpen)"
          @press="onArrowPress"
        />
      </div>
    </div>
    <Ui5Button
      v-else
      v-bind="buttonProps"
      ref="button"
      :aria-controls="menuOpen ? menuDomRefId : undefined"
      :aria-expanded="String(menuOpen)"
      @press="onButtonPress"
    />
    <Ui5Menu
      v-if="menuSettings"
      :id="`${controlId}-menu`"
      ref="menuControl"
      :title="menuSettings.title"
      :items="menuSettings.items"
      :open="menuOpen"
      @update:open="menuOpen = $event"
      @item-selected="onMenuItemSelected"
      @open="menuOpen = true"
      @closed="menuOpen = false"
    />
  </div>
</template>

<style>
.sapMMenuBtn {
  display: inline-flex;
  vertical-align: top;
}

.sapMMenuBtn .sapMBtn {
  box-sizing: border-box;
}

.sapMMenuBtnRegular > .sapMBtn {
  width: 100%;
}
</style>
