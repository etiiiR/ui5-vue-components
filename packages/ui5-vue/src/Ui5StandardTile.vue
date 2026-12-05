<script setup lang="ts">
import type { Ui5ValueState } from './ui5InputBase'
import type { Ui5StandardTileType } from './ui5Tile'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, useId } from 'vue'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5StandardTileMessages } from './ui5StandardTileMessages'
import { getUi5ValueStateMessage } from './ui5ValueStateMessages'

/**
 * sap.m.StandardTile (deprecated since SAPUI5 1.50, use GenericTile): the SAPUI5 1.153 renderer DOM with icon, number,
 * number unit, title and info (colored by infoState); `removable` shows the remove button in edit mode of a
 * TileContainer. Press fires `press`.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  title?: string
  info?: string
  infoState?: Ui5ValueState
  icon?: string
  /** Declared by SAPUI5 1.153 but not used by its renderer either. */
  activeIcon?: string
  iconDensityAware?: boolean
  number?: string
  numberUnit?: string
  type?: Ui5StandardTileType
  removable?: boolean
  tabindex?: number
}>(), { id: undefined, title: '', info: '', infoState: 'None', icon: '', activeIcon: '', iconDensityAware: true, number: '', numberUnit: '', type: 'None', removable: true, tabindex: 0 })
const emit = defineEmits<{ press: [], remove: [] }>()
const messages = useUi5Messages(ui5StandardTileMessages)
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-standard-tile-${generatedId}`)
/** StandardTile#getIcon: a Create tile without an icon shows the "add" icon. */
const iconUri = computed(() => !props.icon && props.type === 'Create' ? 'sap-icon://add' : props.icon)
const glyph = computed(() => iconUri.value.startsWith('sap-icon://') ? sapIconRegistry[iconUri.value.slice('sap-icon://'.length)] : undefined)
/** The number class steps down with the number length (Num < 5, NumM < 8, else NumS). */
const numberClass = computed(() => props.number.length < 5 ? 'sapMStdTileNum' : props.number.length < 8 ? 'sapMStdTileNumM' : 'sapMStdTileNumS')
const infoText = computed(() => getUi5ValueStateMessage(props.infoState))
</script>

<template>
  <div :id="controlId" v-bind="$attrs" :tabindex="tabindex" class="sapMTile sapMPointer" @click="emit('press')" @keydown.enter.space.prevent="emit('press')">
    <div :id="`${controlId}-remove`" :title="messages.remove" class="sapMTCRemove" @click.stop="emit('remove')" />
    <div class="sapMTileContent">
      <div class="sapMStdTileTopRow">
        <div v-if="iconUri" class="sapMStdTileIconDiv" :class="{ sapMStdIconMonitor: type === 'Monitor', sapMStdIconCreate: type === 'Create' }">
          <span :id="`${controlId}-img`" role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="glyph?.content" style="font-family: SAP-icons; width: 2rem; height: 2rem; line-height: 2rem; font-size: 2rem;" />
        </div>
        <div v-if="number" class="sapMStdTileNumDiv">
          <div :id="`${controlId}-number`" :class="numberClass">
            {{ number }}
          </div>
          <div v-if="numberUnit" :id="`${controlId}-numberUnit`" class="sapMStdTileNumUnit">
            {{ numberUnit }}
          </div>
        </div>
      </div>
      <div class="sapMStdTileBottomRow" :class="{ sapMStdTileMonitorType: type === 'Monitor' }">
        <div :id="`${controlId}-title`" class="sapMStdTileTitle">
          {{ title }}
        </div>
        <div v-if="info" :id="`${controlId}-info`" :aria-describedby="infoText ? `${controlId}-sapSRH` : undefined" class="sapMStdTileInfo" :class="`sapMStdTileInfo${infoState}`">
          {{ info }}
        </div>
        <span v-if="infoText" :id="`${controlId}-sapSRH`" aria-hidden="false" class="sapUiInvisibleText">{{ infoText }}</span>
      </div>
    </div>
  </div>
</template>
