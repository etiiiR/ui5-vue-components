<script setup lang="ts">
import type { Ui5IconTabSeparatorProps, Ui5IconTabSeparatorPublicApi } from './ui5IconTabSeparator'
import { computed, getCurrentInstance, ref, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5IconTabSeparatorMetadata } from './ui5IconTabSeparatorMetadata'

const props = withDefaults(defineProps<Ui5IconTabSeparatorProps>(), {
  id: undefined,
  visible: true,
  icon: '',
  iconDensityAware: true,
})
const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:icon': [value: string]
  'update:iconDensityAware': [value: boolean]
}>()

const generatedId = useId()
const controlId = computed(() => props.id || `ui5-icon-tab-separator-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const values = ref({ visible: props.visible, icon: props.icon, iconDensityAware: props.iconDensityAware })
watch(() => ({ ...props }), value => values.value = { visible: value.visible, icon: value.icon, iconDensityAware: value.iconDensityAware })
const iconInfo = computed(() => values.value.icon.startsWith('sap-icon://') ? sapIconRegistry[values.value.icon.slice('sap-icon://'.length).split('/').at(-1) ?? ''] : undefined)
const iconUrl = computed(() => values.value.icon && !values.value.icon.startsWith('sap-icon://') ? values.value.icon : undefined)
let api!: Ui5IconTabSeparatorPublicApi

function setProperty(name: 'visible' | 'icon' | 'iconDensityAware', value: boolean | string | null) {
  const normalized = name === 'icon' ? value ?? '' : Boolean(value)
  Object.assign(values.value, { [name]: normalized })
  emit(`update:${name}` as never, normalized as never)
  return api
}

api = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getVisible: () => values.value.visible,
  setVisible: value => setProperty('visible', value),
  getIcon: () => values.value.icon,
  setIcon: value => setProperty('icon', value),
  getIconDensityAware: () => values.value.iconDensityAware,
  setIconDensityAware: value => setProperty('iconDensityAware', value),
  getProperty: name => values.value[name],
  setProperty,
  getMetadata: () => ui5IconTabSeparatorMetadata,
  isA: name => ui5IconTabSeparatorMetadata.isA(name),
  toString: () => `Element sap.m.IconTabSeparator#${controlId.value}`,
}
defineExpose(withUi5ControlBase(api, ui5IconTabSeparatorMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!values.visible"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div v-else :id="controlId" ref="root" class="sapMITBItem sapMITBSep" :role="values.icon ? 'img' : 'separator'" :aria-label="values.icon ? 'Next step' : undefined">
    <span v-if="!values.icon" class="sapMITBSepLine" />
    <span v-if="iconInfo" class="sapMITBSepIcon sapUiIcon" :data-sap-ui-icon-content="iconInfo.content" aria-hidden="true" />
    <img v-else-if="iconUrl" class="sapMITBSepIcon" :src="iconUrl" alt="" aria-hidden="true" :data-sap-ui-icon-density-aware="values.iconDensityAware">
  </div>
</template>

<style>
.sapMITBSep {
  width: 1.5rem;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sapMITBSepIcon {
  font-family: 'SAP-icons';
  font-size: var(--_sap_m_IconTabBar_Separator_Font_Size, 1rem);
  height: var(--_sap_m_IconTabBar_SeparatorIconHeight, 3rem);
  line-height: var(--__sap_m_IconTabBar_SeparatorIconLineHeight, 3rem);
  padding: 0 0.25rem;
  color: var(--_sap_m_IconTabBar_Separator_Icon, var(--sapContent_NonInteractiveIconColor));
  text-shadow: var(--_sap_m_IconTabBar_TextShadow, var(--sapContent_TextShadow));
}

.sapMITBSepIcon.sapUiIcon::before {
  content: attr(data-sap-ui-icon-content);
}

.sapUiSizeCompact .sapMITBSepIcon,
.sapUiSizeCompact .sapMITBSepLine {
  height: 2rem;
  line-height: 2rem;
}

.sapMITBSepLine {
  height: var(--_sap_m_IconTabBar_SeparatorHeight, 3rem);
  margin: var(--_sap_m_IconTabBar_SeparatorMargin, 0 0.25rem);
  width: 0;
  border: 1px solid var(--sapList_BorderColor);
}
</style>
