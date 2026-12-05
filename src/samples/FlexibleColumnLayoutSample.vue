<script setup lang="ts">
import type { Ui5FlexibleColumnLayoutType } from '@ui5-vue/components/ui5FlexibleColumnLayout'
import Ui5Button from '@ui5-vue/components/Ui5Button.vue'
import Ui5FlexibleColumnLayout from '@ui5-vue/components/Ui5FlexibleColumnLayout.vue'
import Ui5Page from '@ui5-vue/components/Ui5Page.vue'
import { shallowRef, useTemplateRef } from 'vue'

const props = withDefaults(defineProps<{ initialLayout?: Ui5FlexibleColumnLayoutType }>(), { initialLayout: 'ThreeColumnsMidExpanded' })
const layout = shallowRef<Ui5FlexibleColumnLayoutType>(props.initialLayout)
const columns = useTemplateRef('columns')
const begin = [{ id: 'orders', title: 'Orders' }]
const mid = [{ id: 'order', title: 'Order 101' }, { id: 'address', title: 'Shipping address' }]
const end = [{ id: 'item', title: 'Order item' }]

function openOrder() {
  layout.value = 'TwoColumnsMidExpanded'
  columns.value?.backToTopMidColumn()
}

function openItem() {
  layout.value = 'ThreeColumnsMidExpanded'
}
</script>

<template>
  <div style="height: 32rem">
    <Ui5FlexibleColumnLayout
      ref="columns"
      v-model:layout="layout"
      :begin-column-pages="begin"
      :mid-column-pages="mid"
      :end-column-pages="end"
      :landmark-info="{ firstColumnLabel: 'Orders', middleColumnLabel: 'Order details', lastColumnLabel: 'Order item' }"
      background-design="Solid"
      restore-focus-on-back-navigation
    >
      <template #begin="{ page }">
        <Ui5Page :title="page?.title" class="sapUiContentPadding">
          <Ui5Button text="Open order 101" @press="openOrder" />
        </Ui5Page>
      </template>
      <template #mid="{ page }">
        <Ui5Page :title="page?.title" class="sapUiContentPadding">
          <Ui5Button v-if="page?.id === 'address'" text="Back to order" @press="columns?.backMidColumn()" />
          <template v-else>
            <Ui5Button text="Open order item" @press="openItem" />
            <Ui5Button text="Shipping address" @press="columns?.toMidColumnPage('address')" />
            <Ui5Button text="Back to orders" @press="layout = 'OneColumn'" />
          </template>
        </Ui5Page>
      </template>
      <template #end="{ page }">
        <Ui5Page :title="page?.title" class="sapUiContentPadding">
          <Ui5Button text="Back to order" @press="layout = 'TwoColumnsMidExpanded'" />
        </Ui5Page>
      </template>
    </Ui5FlexibleColumnLayout>
  </div>
</template>
