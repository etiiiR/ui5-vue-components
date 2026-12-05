<script setup lang="ts">
import { computed, useId } from 'vue'

/** sap.m.CustomTile (deprecated since SAPUI5 1.50, use GenericTile): a tile around arbitrary `content` (default slot). */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ id?: string, removable?: boolean, tabindex?: number }>(), { id: undefined, removable: true, tabindex: 0 })
const emit = defineEmits<{ press: [], remove: [] }>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-custom-tile-${generatedId}`)
</script>

<template>
  <div :id="controlId" v-bind="$attrs" :tabindex="tabindex" class="sapMCustomTile" @click="emit('press')" @keydown.enter.space.prevent="emit('press')">
    <div :id="`${controlId}-remove`" class="sapMTCRemove" @click.stop="emit('remove')" />
    <div class="sapMCustomTileContent">
      <slot />
    </div>
  </div>
</template>
