<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import Ui5Input from '@ui5-vue/components/Ui5Input.vue'
import Ui5Label from '@ui5-vue/components/Ui5Label.vue'
import Ui5MetadataForm from '@ui5-vue/components/Ui5MetadataForm.vue'

const fields: ODataControlDescriptor[] = [{ key: 'Name', path: 'Name', label: 'Product' }]
</script>

<template>
  <Ui5MetadataForm :fields="fields" legend="Product details">
    <template #field="{ id, field }">
      <Ui5Label :label-for="id" :text="field.label" />
      <Ui5Input :id="id" value="Desk lamp" />
    </template>
  </Ui5MetadataForm>
</template>
