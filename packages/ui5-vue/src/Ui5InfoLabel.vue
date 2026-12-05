<script setup lang="ts">
import type { Ui5InfoLabelProps } from './ui5InfoLabel'
import { computed, useId } from 'vue'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5IconInfo } from './ui5IconTexts'
import { ui5InfoLabelColorScheme } from './ui5InfoLabel'
import { getUi5TntMessage } from './ui5TntMessages'

/**
 * sap.tnt.InfoLabel (SAPUI5 1.153 InfoLabelRenderer): a colored label with optional icon. renderMode Narrow and
 * displayOnly change the padding / background, colorScheme 1..10 picks the backgroundColor<n> palette; the
 * sapUiPseudoInvisibleText adds "Info label" (or "Empty info label") for screen readers.
 */
const props = withDefaults(defineProps<Ui5InfoLabelProps>(), {
  text: '',
  renderMode: 'Loose',
  colorScheme: 7,
  width: undefined,
  displayOnly: false,
  textDirection: 'Inherit',
  icon: '',
  tooltip: undefined,
})
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-info-label-${generatedId}`)
const colorScheme = computed(() => ui5InfoLabelColorScheme(props.colorScheme))
const iconInfo = computed(() => props.icon.startsWith('sap-icon://') ? sapIconRegistry[props.icon.slice('sap-icon://'.length)] : undefined)
/** RenderManager#icon: the icon tooltip is its semantic text, cleared when the label has text. */
const iconTitle = computed(() => props.text ? '' : getUi5IconInfo(props.icon)?.text || undefined)
const ariaText = computed(() => {
  const label = getUi5TntMessage('INFOLABEL_DEFAULT')
  if (props.text)
    return label
  if (!props.icon)
    return getUi5TntMessage('INFOLABEL_EMPTY')
  if (props.tooltip)
    return `${props.tooltip} ${label}`
  const info = getUi5IconInfo(props.icon)
  return `${info?.text || info?.name || ''} ${label}`
})

defineExpose({ getId: () => id.value, getFormDoNotAdjustWidth: () => true })
</script>

<template>
  <div
    :id="id"
    class="sapTntInfoLabel"
    :class="[{ sapTntInfoLabelRenderModeNarrow: renderMode === 'Narrow', sapTntInfoLabelDisplayOnly: displayOnly, sapTntInfoLabelNoText: text === '', sapTntInfoLabelWithIcon: Boolean(icon) }, `backgroundColor${colorScheme}`]"
    :style="width ? { width } : undefined"
    :title="tooltip || undefined"
  >
    <span class="sapTntInfoLabelInner" :dir="textDirection === 'Inherit' ? undefined : textDirection.toLowerCase()">
      <span v-if="iconInfo" :id="`${id}-icon`" class="sapUiIcon" :class="{ sapUiIconMirrorInRTL: !iconInfo.suppressMirroring }" :data-sap-ui-icon-content="iconInfo.content" :title="iconTitle" role="presentation" aria-hidden="true" style="font-family: SAP-icons" />
      <span class="sapTntInfoLabelText">{{ text }}</span>
    </span>
    <span class="sapUiPseudoInvisibleText">{{ ariaText }}</span>
  </div>
</template>
