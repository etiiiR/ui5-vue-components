<script setup lang="ts">
import type { ODataListBinding } from '@ui5-vue/odata/model'
import Ui5MacroTable from '@ui5-vue/components/Ui5MacroTable.vue'
import Ui5MessageStrip from '@ui5-vue/components/Ui5MessageStrip.vue'
import Ui5MetadataForm from '@ui5-vue/components/Ui5MetadataForm.vue'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { computed, shallowRef, watch } from 'vue'

const props = withDefaults(defineProps<{ renderer?: 'grid' | 'responsive' | 'form' }>(), { renderer: 'grid' })
const model = createODataV4Model({
  serviceUrl: '/__sap_odata/v4/planning/',
})
const path = '/Kategorien'
const metadata = computed(() => ({
  version: 4,
  model,
  path,
  term: props.renderer === 'form' ? 'Identification' : 'LineItem',
} as const))
const formBinding = shallowRef<ODataListBinding>()
const context = computed(() => formBinding.value?.getAllCurrentContexts()[0])
const error = shallowRef('')

watch(() => props.renderer, (renderer, _, onCleanup) => {
  error.value = ''
  formBinding.value = undefined
  if (renderer === 'form') {
    const binding = model.bindList(path, { pageSize: 1 })
    formBinding.value = binding
    onCleanup(() => binding.destroy())
    void binding.requestContexts(0, 1).catch((cause) => {
      if (formBinding.value === binding)
        error.value = String(cause)
    })
  }
}, { immediate: true })
</script>

<template>
  <Ui5MacroTable
    v-if="renderer !== 'form'"
    :renderer="renderer"
    :model="model"
    :metadata="metadata"
    row-key="KategorieId"
    title="Kategorien"
    :page-size="5"
  />
  <Ui5MessageStrip v-else-if="error" :text="error" type="Error" show-icon />
  <Ui5MetadataForm v-else-if="context" :metadata="metadata" :context="context" legend="Kategorien" display />
</template>
