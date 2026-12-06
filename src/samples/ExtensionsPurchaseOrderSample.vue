<script setup lang="ts">
import type { Ui5ChangeReviewResult, Ui5ReviewChange, Ui5ReviewDecisions } from '../../packages/ui5-vue/src/ui5ChangeReview'
import type { Ui5PaletteCommand } from '../../packages/ui5-vue/src/ui5CommandPalette'
import type { Ui5DataTableColumn } from '../../packages/ui5-vue/src/ui5DataTable'
import { ref } from 'vue'
import Ui5ChangeReview from '../../packages/ui5-vue/src/Ui5ChangeReview.vue'
import Ui5CommandPalette from '../../packages/ui5-vue/src/Ui5CommandPalette.vue'
import Ui5DataTable from '../../packages/ui5-vue/src/Ui5DataTable.vue'
import Ui5Dialog from '../../packages/ui5-vue/src/Ui5Dialog.vue'

const orders = ref([
  { order: '45000142', supplier: 'Alpine Packaging', service: 'Standard' },
  { order: '45000158', supplier: 'Central Freight', service: 'Standard' },
  { order: '45000162', supplier: 'Northern Paper', service: 'Express' },
])
const columns: Ui5DataTableColumn[] = [
  { property: 'order', label: 'Purchase order', width: '12rem' },
  { property: 'supplier', label: 'Supplier' },
  { property: 'service', label: 'Shipping service' },
]
const commands = [
  { id: 'expedite', label: 'Review shipping upgrade', description: 'Change standard deliveries to express', group: 'Purchase orders', keywords: ['bulk', 'edit', 'shipping'] },
] satisfies Ui5PaletteCommand[]
const changes = ref<Ui5ReviewChange[]>([])
const decisions = ref<Ui5ReviewDecisions>({})
const reviewOpen = ref(false)
const notice = ref('')

function execute(command: Ui5PaletteCommand) {
  if (command.id !== 'expedite')
    return
  changes.value = orders.value.filter(order => order.service === 'Standard').map(order => ({
    id: order.order,
    label: 'Shipping service',
    group: `PO ${order.order}`,
    before: order.service,
    after: 'Express',
  }))
  decisions.value = {}
  reviewOpen.value = changes.value.length > 0
  notice.value = reviewOpen.value ? '' : 'All purchase orders already use express shipping.'
}

function apply(result: Ui5ChangeReviewResult) {
  const accepted = new Set(result.accepted.map(change => change.id))
  orders.value = orders.value.map(order => accepted.has(order.order) ? { ...order, service: 'Express' } : order)
  notice.value = `${accepted.size} purchase orders updated.`
  reviewOpen.value = false
}
</script>

<template>
  <section class="purchase-order-sample">
    <header>
      <h2>Purchase orders</h2>
      <Ui5CommandPalette :commands="commands" @execute="execute" />
    </header>
    <Ui5DataTable :rows="orders" :column-definitions="columns" :page-size="3" :page-sizes="[3]" :show-filter-row="false" selection-mode="None" />
    <p v-if="notice" role="status">
      {{ notice }}
    </p>
    <Ui5Dialog v-model:open="reviewOpen" title="Shipping update" content-width="52rem" :horizontal-scrolling="false">
      <Ui5ChangeReview v-model:decisions="decisions" :changes="changes" @apply="apply" @cancel="reviewOpen = false" />
    </Ui5Dialog>
  </section>
</template>

<style scoped>
.purchase-order-sample {
  padding: 1rem;
}
.purchase-order-sample header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-block-end: 0.75rem;
}
.purchase-order-sample h2 {
  margin: 0;
}
</style>
