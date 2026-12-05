<script setup lang="ts">
import { shallowRef, useId } from 'vue'
import { Ui5Button, Ui5Form, Ui5FormContainer, Ui5FormElement, Ui5Input, Ui5Text } from '../../packages/ui5-vue/src/index'

const editable = shallowRef(true)
const name = shallowRef('Lina Keller')
const street = shallowRef('Bahnhofstrasse')
const houseNumber = shallowRef('12')
const city = shallowRef('Zurich')
const id = useId()
</script>

<template>
  <Ui5Button :text="editable ? 'Show display mode' : 'Edit supplier'" @press="editable = !editable" />

  <Ui5Form title="Supplier address" :editable="editable" :layout="{ type: 'ColumnLayout', columnsM: 2, columnsL: 2 }">
    <Ui5FormContainer title="Supplier">
      <Ui5FormElement label="Name" :label-for="`${id}-name-inner`">
        <Ui5Input v-if="editable" :id="`${id}-name`" v-model:value="name" required />
        <Ui5Text v-else :text="name" />
      </Ui5FormElement>
    </Ui5FormContainer>
    <Ui5FormContainer title="Delivery address">
      <Ui5FormElement label="Street" :label-for="`${id}-street-inner`">
        <template v-if="editable">
          <Ui5Input :id="`${id}-street`" v-model:value="street" />
          <Ui5Input v-model:value="houseNumber" aria-label="House number" />
        </template>
        <Ui5Text v-else :text="`${street} ${houseNumber}`" />
      </Ui5FormElement>
      <Ui5FormElement label="City" :label-for="`${id}-city-inner`">
        <Ui5Input v-if="editable" :id="`${id}-city`" v-model:value="city" />
        <Ui5Text v-else :text="city" />
      </Ui5FormElement>
    </Ui5FormContainer>
  </Ui5Form>
</template>
