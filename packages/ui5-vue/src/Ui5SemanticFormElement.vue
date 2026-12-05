<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5SemanticFormElementProps } from './ui5Form'
import { computed, h } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5FormElement from './Ui5FormElement.vue'

const props = withDefaults(defineProps<Ui5SemanticFormElementProps>(), {
  visible: true,
  delimiter: '/',
})
const slots = defineSlots<{
  label?: () => VNode[]
  default?: (scope: { labelId: string | undefined, editable: boolean }) => VNode[]
  display?: (scope: { text: string, labelId: string | undefined }) => VNode[]
}>()

const separator = computed(() => ` ${props.delimiter} `)
const label = computed(() => props.label ?? props.fieldLabels?.join(separator.value))
const displayText = computed(() => props.values?.map(value => String(value ?? '')).join(separator.value) ?? '')

function Fields({ scope }: { scope: { labelId: string | undefined, editable: boolean } }) {
  if (!scope.editable && (props.values || slots.display))
    return slots.display?.({ text: displayText.value, labelId: scope.labelId }) ?? h('span', displayText.value)

  return ui5SlotChildren(slots.default?.(scope)).map((field, index) => [
    index === 0 ? null : h('span', { 'aria-hidden': 'true' }, props.delimiter),
    field,
  ]).flat()
}
</script>

<template>
  <Ui5FormElement :id="id" :visible="visible" :label="label" :label-for="labelFor" :layout-data="layoutData" :label-layout-data="labelLayoutData">
    <template v-if="$slots.label" #label>
      <slot name="label" />
    </template>
    <template #default="scope">
      <Fields :scope="scope" />
    </template>
  </Ui5FormElement>
</template>
