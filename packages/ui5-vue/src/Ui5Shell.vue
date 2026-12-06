<script setup lang="ts">
import type { Ui5ShellHomeIcon, Ui5ShellLogoutEvent, Ui5ShellProperty, Ui5ShellProps, Ui5ShellPublicApi } from './ui5Shell'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, ref, shallowReactive, shallowRef, useId, useSlots, watch } from 'vue'
import { syncUi5PropChanges } from './internal/useUi5PropState'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5ShellMessages } from './ui5ShellMessages'
import { ui5ShellMetadata } from './ui5ShellMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ShellProps>(), {
  title: null,
  logo: null,
  showLogout: true,
  headerRightText: null,
  appWidthLimited: true,
  backgroundColor: null,
  backgroundImage: null,
  backgroundRepeat: false,
  backgroundOpacity: 1,
  homeIcon: null,
  titleLevel: 'H1',
  visible: true,
  tooltip: null,
  app: null,
})
const emit = defineEmits<{
  'update:title': [value: string | null]
  'update:logo': [value: string | null]
  'update:showLogout': [value: boolean]
  'update:headerRightText': [value: string | null]
  'update:appWidthLimited': [value: boolean]
  'update:backgroundColor': [value: string | null]
  'update:backgroundImage': [value: string | null]
  'update:backgroundRepeat': [value: boolean]
  'update:backgroundOpacity': [value: number]
  'update:homeIcon': [value: Ui5ShellHomeIcon | null]
  'update:titleLevel': [value: Ui5ShellProps['titleLevel']]
  'update:visible': [value: boolean]
  'update:tooltip': [value: string | null]
  'update:app': [value: Ui5ShellProps['app']]
  'logout': [event: Ui5ShellLogoutEvent]
}>()
const generatedId = useId()
const id = computed(() => props.id || `ui5-shell-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const slots = useSlots()
const messages = useUi5Messages(ui5ShellMessages)
const values = shallowReactive({ ...props })
const appOverride = shallowRef<Ui5ShellProps['app']>(props.app)
syncUi5PropChanges(props, values)
watch(() => props.app, value => appOverride.value = value)
const titleTag = computed(() => values.titleLevel === 'Auto' ? 'h1' : `h${values.titleLevel.slice(1)}`)
const shellClasses = computed(() => ['sapMShell', 'sapMShellGlobalOuterBackground', values.appWidthLimited && 'sapMShellAppWidthLimited'])
const shellStyle = computed(() => ({ backgroundColor: values.backgroundColor || undefined }))
const backgroundStyle = computed(() => ({ backgroundImage: values.backgroundImage ? `url("${values.backgroundImage.replaceAll('"', '%22')}")` : undefined, backgroundRepeat: values.backgroundRepeat ? 'repeat' : 'no-repeat', opacity: values.backgroundOpacity }))
let api!: Ui5ShellPublicApi

function getProperty(name: Ui5ShellProperty) {
  return values[name] as string | boolean | number | Ui5ShellHomeIcon | null
}
function setProperty(name: Ui5ShellProperty, value: string | boolean | number | Ui5ShellHomeIcon | null) {
  if (name === 'backgroundOpacity' && (typeof value !== 'number' || value < 0 || value > 1))
    return api
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return api
}
function setApp(value: Ui5ShellProps['app'] | null) {
  appOverride.value = value ?? null
  emit('update:app', appOverride.value)
  return api
}
function fireLogout() {
  const parameters = Object.freeze({})
  const event: Ui5ShellLogoutEvent = { type: 'logout', target: api, parameters, getId: () => 'logout', getSource: () => api, getParameters: () => parameters }
  emit('logout', event)
  return api
}
function onLogoutKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    fireLogout()
  }
}
api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5ShellMetadata,
  isA: name => ui5ShellMetadata.isA(name),
  getProperty,
  setProperty,
  getTitle: () => values.title ?? '',
  setTitle: value => setProperty('title', value),
  getLogo: () => values.logo ?? '',
  setLogo: value => setProperty('logo', value),
  getShowLogout: () => values.showLogout,
  setShowLogout: value => setProperty('showLogout', value),
  getHeaderRightText: () => values.headerRightText ?? '',
  setHeaderRightText: value => setProperty('headerRightText', value),
  getAppWidthLimited: () => values.appWidthLimited,
  setAppWidthLimited: value => setProperty('appWidthLimited', value),
  getBackgroundColor: () => values.backgroundColor ?? '',
  setBackgroundColor: value => setProperty('backgroundColor', value),
  getBackgroundImage: () => values.backgroundImage ?? '',
  setBackgroundImage: value => setProperty('backgroundImage', value),
  getBackgroundRepeat: () => values.backgroundRepeat,
  setBackgroundRepeat: value => setProperty('backgroundRepeat', value),
  getBackgroundOpacity: () => values.backgroundOpacity,
  setBackgroundOpacity: value => setProperty('backgroundOpacity', value),
  getHomeIcon: () => values.homeIcon ?? null,
  setHomeIcon: value => setProperty('homeIcon', value),
  getTitleLevel: () => values.titleLevel,
  setTitleLevel: value => setProperty('titleLevel', value),
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getApp: () => appOverride.value ?? slots.default?.() ?? null,
  setApp,
  fireLogout,
  focus: () => {
    root.value?.focus()
    return api
  },
}
defineExpose(withUi5ControlBase(api, ui5ShellMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div v-if="values.visible" :id="id" ref="root" v-bind="$attrs" :class="shellClasses" :style="shellStyle" :title="values.tooltip || undefined">
    <div class="sapMShellBG sapUiGlobalBackgroundImage sapUiGlobalBackgroundImageForce" :style="backgroundStyle" />
    <div class="sapMShellBrandingBar" />
    <div class="sapMShellCentralBox">
      <header :id="`${id}-hdr`" class="sapMShellHeader" :class="{ sapMShellBackgroundColorOnlyIfDefault: !values.backgroundImage }">
        <div v-if="!values.backgroundImage" class="sapUiGlobalBackgroundImageOnlyIfDefault" />
        <div v-if="values.logo" class="sapMShellLogo">
          <img class="sapMShellLogoImg" :src="values.logo" :alt="messages.logo">
        </div>
        <component :is="titleTag" v-if="values.title" :id="`${id}-hdrTxt`" class="sapMShellHeaderText">
          {{ values.title }}
        </component>
        <span class="sapMShellHeaderRight">
          <span :id="`${id}-hdrRightTxt`" class="sapMShellHeaderRightText" :style="{ display: values.headerRightText ? undefined : 'none' }">{{ values.headerRightText }}</span>
          <a v-if="values.showLogout" :id="`${id}-logout`" class="sapMShellHeaderLogout" tabindex="0" role="button" @click="fireLogout" @keydown="onLogoutKeydown">{{ messages.logout }}</a>
        </span>
      </header>
      <div :id="`${id}-content`" data-sap-ui-root-content="true" class="sapMShellContent sapMShellGlobalInnerBackground">
        <component :is="appOverride" v-if="appOverride" />
        <slot v-else />
      </div>
    </div>
  </div>
  <span v-else :id="`sap-ui-invisible-${id}`" :data-sap-ui="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>

<style>
.sapMShell {
  width: 100%;
  height: 100%;
  position: relative;
  box-sizing: border-box;
}
.sapMShellBrandingBar {
  position: absolute;
  inset: 0 0 auto;
  width: 100%;
  height: 4px;
  z-index: 2;
  background-color: transparent;
}
.sapMShellBG {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
}
.sapMShellCentralBox {
  position: relative;
  height: 100%;
}
.sapMShellHeader {
  position: relative;
  width: 100%;
  text-align: center;
  box-sizing: border-box;
  padding: 0 16px;
  user-select: none;
}
.sapMShellHeaderText,
.sapMShellLogo,
.sapMShellHeaderRight {
  display: none;
}
.sapMShellHeaderText {
  cursor: default;
  position: relative;
}
.sapMShellLogo {
  position: relative;
  z-index: 1;
}
.sapMShellContent {
  box-sizing: border-box;
  height: 100% !important;
  width: 100%;
  position: relative;
  margin: 0 auto;
}
.sapMShellGlobalOuterBackground {
  background: var(--sapShell_Background);
}
.sapMShellBackgroundColorOnlyIfDefault {
  position: absolute;
  inset: 0;
}
.sapMShellAppWidthLimited {
  --_sap_m_Shell_AppWidthLimit: 1280px;
}
@media (min-height: 3401px) {
  html.sap-desktop .sapMShellLogo {
    position: absolute;
    float: left;
    display: flex;
    height: 40px;
    margin: 0.75em 0.75em 0.75em 0;
  }
  html.sap-desktop .sapMShellLogoImg {
    margin: auto;
    max-width: 6rem;
    max-height: 40px;
  }
  html.sap-desktop .sapMShellHeader {
    display: block;
    position: relative;
    height: 4.25rem;
    color: var(--sapPageHeader_TextColor);
    border-bottom: 1px solid var(--sapShell_BorderColor);
  }
  html.sap-desktop .sapMShellHeaderText {
    display: inline-block;
    margin-top: 1.25rem;
    font-size: 1.75em;
    font-weight: 300;
  }
  html.sap-desktop .sapMShellHeaderRight {
    display: inline-block;
    float: right;
    font-size: 0.875em;
    margin-top: 30px;
  }
  html.sap-desktop .sapMShellHeaderRightText {
    padding: 0.75em 0.57em;
  }
  html.sap-desktop .sapMShellHeaderLogout {
    cursor: pointer;
    padding: 0.75em 0.57em;
  }
  html.sap-desktop .sapMShellContent {
    position: absolute;
    top: 68px;
    bottom: 0;
    height: auto !important;
  }
}
@media (min-width: 1280px) {
  html.sap-desktop .sapMShellAppWidthLimited .sapMShellCentralBox {
    width: 1280px;
    margin-left: -640px;
    left: 50%;
    background-color: hsl(from var(--sapBackgroundColor) h s calc(l + 5%) / 0.3);
  }
  html.sap-desktop .sapMShellAppWidthLimited .sapMShellHeader {
    padding: 0;
  }
}
@media (min-width: 1480px) {
  html.sap-desktop .sapMShellAppWidthLimited .sapMShellLogo {
    position: absolute;
    height: auto;
    width: 80px;
    text-align: center;
    display: block;
    right: 1280px;
    top: 0;
    margin: 0.75em 0.75em 0.75em 0;
  }
  html.sap-desktop .sapMShellAppWidthLimited .sapMShellLogoImg {
    max-width: 80px;
    max-height: 80px;
  }
}
@media (min-width: 1680px) {
  html.sap-desktop .sapMShellAppWidthLimited .sapMShellLogo {
    width: 160px;
    margin: 2rem;
  }
  html.sap-desktop .sapMShellAppWidthLimited .sapMShellLogoImg {
    max-width: 160px;
    max-height: 160px;
  }
}
html.sap-desktop .sapMShellHeaderText {
  font-size: var(--sapFontHeader2Size);
  color: var(--sapShell_TextColor);
}
</style>
