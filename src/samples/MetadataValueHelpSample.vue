<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import Ui5MdcField from '@ui5-vue/components/Ui5MdcField.vue'
import Ui5MdcValueHelp from '@ui5-vue/components/Ui5MdcValueHelp.vue'
import { ref } from 'vue'

const value = ref<unknown>()
const open = ref(false)
const field: ODataControlDescriptor = {
  key: 'Supplier',
  path: 'Supplier',
  label: 'Supplier',
  valueList: { CollectionPath: 'Suppliers' },
}
const options = ['Orion', 'Praxis', 'Vega'].map(name => ({ key: name, label: name, value: name }))
</script>

<template>
  <Ui5MdcField v-model="value" :field="field" @value-help-request="open = true" />
  <Ui5MdcValueHelp v-model:open="open" :field="field" title="Select supplier" :options="options" @select="value = $event[0]" />
</template>
