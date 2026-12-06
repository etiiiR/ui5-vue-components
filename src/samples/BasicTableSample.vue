<script setup lang="ts">
import Ui5Button from '@ui5-vue/components/Ui5Button.vue'
import Ui5CheckBox from '@ui5-vue/components/Ui5CheckBox.vue'
import Ui5ColumnAIAction from '@ui5-vue/components/Ui5ColumnAIAction.vue'
import Ui5ComboBox from '@ui5-vue/components/Ui5ComboBox.vue'
import Ui5Currency from '@ui5-vue/components/Ui5Currency.vue'
import Ui5DatePicker from '@ui5-vue/components/Ui5DatePicker.vue'
import Ui5GridTable from '@ui5-vue/components/Ui5GridTable.vue'
import { sapIconRegistry } from '@ui5-vue/components/ui5IconRegistry'
import Ui5Input from '@ui5-vue/components/Ui5Input.vue'
import Ui5MultiInput from '@ui5-vue/components/Ui5MultiInput.vue'
import Ui5ObjectStatus from '@ui5-vue/components/Ui5ObjectStatus.vue'
import Ui5TableColumn from '@ui5-vue/components/Ui5TableColumn.vue'
import { computed, h, reactive, ref } from 'vue'
import productRows from '~/data/products.json'

interface Product {
  ProductId: string
  Category: string
  MainCategory: string
  TaxTarifCode: string
  SupplierName: string
  WeightMeasure: number
  WeightUnit: string
  Description: string
  Name: string
  ProductPicUrl: string
  Status: string
  Quantity: number
  UoM: string
  CurrencyCode: string
  Price: number
  Width: number
  Depth: number
  Height: number
  DimUnit: string
  DeliveryDate: number
  DeliveryDateStr: string
  Heavy: boolean
  Available: boolean
  AdditionalCategory: string
  AdditionalCategoriesSelection: { Key: string, Name: string }[]
}

const viewModel = reactive({
  ProductCollection: productRows.map((product, index): Product => {
    const deliveryDate = Date.now() - (index % 10) * 4 * 24 * 60 * 60 * 1000
    return {
      ...product,
      DeliveryDate: deliveryDate,
      DeliveryDateStr: new Date(deliveryDate).toISOString().slice(0, 10),
      Heavy: product.WeightMeasure > 1000,
      Available: product.Status === 'Available',
      AdditionalCategory: '',
      AdditionalCategoriesSelection: [],
    }
  }),
})

const suppliers = computed(() =>
  [
    ...new Set(
      viewModel.ProductCollection.map(product => product.SupplierName),
    ),
  ].sort(),
)
const supplierItems = computed(() => suppliers.value.map(supplier => ({ key: supplier, text: supplier })))
const categories = computed(() =>
  [
    ...new Set(viewModel.ProductCollection.map(product => product.Category)),
  ].sort(),
)
const categorySuggestions = computed(() => categories.value.map(category => ({ key: '', text: category })))
const toast = ref('')
const tableRef = ref<unknown>(null)
const tableExtension = h('div', { class: 'sapMIBar sapMTBInactive sapMTB sapMTBNewFlex sapMTBClear sapMTB-Auto-CTX sapMOTB' }, [
  h('h2', { id: 'basic-products-title', class: 'sapMTitle sapMTitleStyleAuto sapMTitleNoWrap sapMTitleMaxWidth sapMTitleAlignAuto' }, [
    h('span', { class: 'sapMTitleText' }, 'Products'),
  ]),
])
let toastTimeout: ReturnType<typeof setTimeout> | undefined

defineExpose({ tableRef })

function showToast(message: string) {
  toast.value = message
  clearTimeout(toastTimeout)
  toastTimeout = setTimeout(() => (toast.value = ''), 3000)
}

function updateDeliveryDate(product: Product, value: string) {
  const timestamp = value ? new Date(`${value}T00:00:00`).getTime() : 0
  if (value && Number.isNaN(timestamp))
    return
  product.DeliveryDateStr = value
  product.DeliveryDate = timestamp
}
function updateAdditionalCategories(product: Product, tokens: { key?: string, text: string }[]) {
  product.AdditionalCategoriesSelection = tokens.map(token => ({
    Key: token.key ?? '',
    Name: token.text,
  }))
}
function additionalCategoryTokens(product: Product) {
  return product.AdditionalCategoriesSelection.map(token => ({ key: token.Key, text: token.Name }))
}
function statusIcon(available: boolean) {
  return available ? sapIconRegistry.accept : sapIconRegistry.decline
}
</script>

<template>
  <main class="ui5-table-basic-page sapUiContentPadding">
    <Ui5GridTable
      id="basic-products-table"
      ref="tableRef" rows-path="/ProductCollection" :model="viewModel"
      :extension="tableExtension"
      row-key="ProductId" selection-mode="MultiToggle" :visible-row-count="10" :aria-labelled-by="['basic-products-title']"
      @paste="showToast(`Pasted Data: ${JSON.stringify($event.data)}`)"
    >
      <!-- The table's default cell renderer matches sap.m.Text wrapping="false" from the SAP Basic sample. -->
      <Ui5TableColumn property="Name" label="Product Name" width="11rem">
        <template #header>
          <Ui5ColumnAIAction @press="showToast('Generate AI action for Product Name')" />
          <span class="sapMLabel sapMLabelMaxWidth">Product Name</span>
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="ProductId" label="Product Id" width="11rem">
        <template #default="{ row }">
          <Ui5Input v-model="row.ProductId" aria-label="Product Id" class="w-full" />
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="Quantity" label="Quantity" width="6rem" h-align="End">
        <template #default="{ row }">
          <span class="sapMLabel">{{ row.Quantity }}</span>
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="Status" label="Status" width="9rem">
        <template #default="{ row }">
          <Ui5ObjectStatus :text="row.Status" :state="row.Available ? 'Success' : 'Error'" />
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="Price" label="Price" width="9rem">
        <template #default="{ row }">
          <Ui5Currency :value="row.Price" :currency="row.CurrencyCode" />
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="SupplierName" label="Supplier" width="12rem">
        <template #default="{ row }">
          <Ui5ComboBox v-model="row.SupplierName" :items="supplierItems" aria-label="Supplier" class="w-full" />
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="ProductPicUrl" label="Image" width="9rem">
        <template #default="{ row }">
          <a class="sapMLnk" :href="row.ProductPicUrl" target="_blank" rel="noreferrer">Show
            Image</a>
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="ProductId" label="Details" width="9rem">
        <template #default="{ row }">
          <Ui5Button
            text="Show Details"
            type="Transparent"
            @press="showToast(`Details for product with id ${row.ProductId}`)"
          />
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="Heavy" label="Heavy Weight" width="7rem">
        <template #default="{ row }">
          <Ui5CheckBox v-model="row.Heavy" aria-label="Heavy Weight" />
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="Category" label="Main Category" width="12rem">
        <template #default="{ row }">
          <Ui5Select v-model="row.Category" :items="categories" aria-label="Main Category" class="w-full" />
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="AdditionalCategoriesSelection" label="Additional Categories" width="12rem">
        <template #default="{ row }">
          <Ui5MultiInput
            v-model:value="row.AdditionalCategory"
            :tokens="additionalCategoryTokens(row)"
            aria-label="Additional Categories"
            :suggestion-items="categorySuggestions"
            :show-value-help="false"
            class="w-full"
            @update:tokens="updateAdditionalCategories(row, $event)"
          />
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="Available" label="Status" width="6rem" h-align="Center">
        <template #default="{ row }">
          <span
            class="sapUiIcon ui5-table-basic-status-icon" :class="{
              sapUiIconMirrorInRTL: !statusIcon(row.Available)
                .suppressMirroring,
            }" :data-sap-ui-icon-content="statusIcon(row.Available).content"
            :aria-label="row.Available ? 'Available' : 'Unavailable'" role="img"
          />
        </template>
      </Ui5TableColumn>
      <Ui5TableColumn property="DeliveryDateStr" label="Delivery Date" width="11rem" h-align="Center">
        <template #default="{ row }">
          <Ui5DatePicker
            v-model="row.DeliveryDateStr" aria-label="Delivery Date" class="w-full"
            @change="updateDeliveryDate(row, $event)"
          />
        </template>
      </Ui5TableColumn>
    </Ui5GridTable>
    <div v-if="toast" class="sapMMessageToast sapUiSelectable sapContrast sapContrastPlus" role="status">
      {{ toast }}
    </div>
  </main>
</template>

<style>
.ui5-table-basic-page {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 1rem;
  background: var(--sapBackgroundColor, #fff);
}

.ui5-table-basic-page .sapMMessageToast {
  position: fixed;
  z-index: 1000;
  inset-inline-start: 50%;
  bottom: 4rem;
  transform: translateX(-50%);
}

.ui5-table-basic-status-icon {
  display: inline-block;
  width: 1rem;
  height: 1rem;
  font-size: 1rem;
  line-height: 1;
  font-family: var(--sapContent_IconFontFamily, 'SAP-icons');
  vertical-align: middle;
}
</style>
