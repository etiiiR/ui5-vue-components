<script setup lang="ts">
import Ui5Button from './Ui5Button.vue'

/**
 * sap.uxap.ObjectPageHeaderActionButton: a Button for the actions of the classic ObjectPageHeader. hideText (default)
 * renders it icon-only, hideIcon text-only (sapUxAPObjectPageHeaderActionButtonHideIcon); importance orders the actions
 * that move into the header overflow first.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  text?: string
  icon?: string
  hideText?: boolean
  hideIcon?: boolean
  importance?: 'Low' | 'Medium' | 'High'
}>(), { text: '', icon: '', hideText: true, hideIcon: false, importance: 'High' })
</script>

<template>
  <Ui5Button
    v-bind="$attrs"
    :text="hideText ? '' : props.text"
    :icon="hideIcon ? '' : props.icon"
    :class="{ sapUxAPObjectPageHeaderActionButtonHideIcon: hideIcon }"
  />
</template>
