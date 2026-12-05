<script setup lang="ts">
import type { Ui5ActionTileProps, Ui5ActionTilePublicApi } from './ui5ActionTile'
import { ref, useId } from 'vue'
import { ui5ActionTileMetadata } from './ui5ActionTileMetadata'
import Ui5GenericTile from './Ui5GenericTile.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ActionTileProps>(), { mode: 'ActionMode', frameType: 'TwoByOne', visible: true, pressEnabled: true, iconLoaded: true })
const id = props.id || `ui5-action-tile-${useId()}`
const tile = ref<Ui5ActionTilePublicApi | null>(null)
const api = Object.fromEntries(ui5ActionTileMetadata.getAllPublicMethods().map(name => [name, (...args: unknown[]) => {
  const method = (tile.value as unknown as Record<string, unknown> | null)?.[name]
  return typeof method === 'function' ? method(...args) : undefined
}])) as unknown as Ui5ActionTilePublicApi
defineExpose(api)
</script>

<template>
  <Ui5GenericTile
    v-bind="{ ...$attrs, ...props }" :id="id" ref="tile" _action-tile
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps || {}" />
    </template>
  </Ui5GenericTile>
</template>
