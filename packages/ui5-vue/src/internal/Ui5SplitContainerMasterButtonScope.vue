<script setup lang="ts">
import type { Ui5SplitContainerMasterButton } from '../ui5SplitContainerMasterButton'
import { provide } from 'vue'
import { ui5SplitContainerMasterButtonKey } from '../ui5SplitContainerMasterButton'

/** Scopes the SplitContainer master button to the detail NavContainer (null for the master NavContainer). */
const props = defineProps<{ value: Ui5SplitContainerMasterButton | null }>()
provide(ui5SplitContainerMasterButtonKey, props.value)
</script>

<template>
  <slot />
</template>
