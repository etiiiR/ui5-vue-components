<script setup lang="ts">
import type { ODataControlDescriptor, Ui5MdcFieldCondition, Ui5MdcPagedValueHelpDelegate, Ui5TokenizerToken } from '../../packages/ui5-vue/src/index'
import { computed, onBeforeUnmount, shallowRef } from 'vue'
import { createODataV4Model, createODataV4PropertyType, Ui5MdcField, Ui5MdcFilterField, Ui5MdcMultiValueField, Ui5MdcValueHelp } from '../../packages/ui5-vue/src/index'

defineProps<{ example: 'validation' | 'filter' | 'valueHelp' }>()

const quantity: ODataControlDescriptor = { key: 'Quantity', path: 'Quantity', label: 'Quantity', edmType: 'Edm.Int32', required: true }
const model = createODataV4Model({
  serviceUrl: 'https://storybook.example.test/odata/',
  groupId: '$direct',
  csrfToken: 'storybook-token',
  fetch: async (_resource, init) => init?.method === 'PATCH'
    ? new Response(null, { status: 204 })
    : Response.json({ error: { message: 'This fixture accepts only quantity updates.' } }, { status: 405 }),
})
const order = model.createContext('/Orders(1)', { ID: 1, Quantity: 12 })
const quantityBinding = model.bindProperty('Quantity', order, {
  groupId: '$direct',
  mode: 'TwoWay',
  type: createODataV4PropertyType(quantity.edmType, undefined, { nullable: false, minimum: 1, maximum: 100 }),
})
onBeforeUnmount(() => quantityBinding.destroy())

const region: ODataControlDescriptor = { key: 'Region', path: 'Region', label: 'Delivery region', edmType: 'Edm.String' }
const condition = shallowRef<Ui5MdcFieldCondition>()
const displayCondition = computed(() => condition.value?.values[0] ? JSON.stringify(condition.value) : 'No active region condition.')

interface RegionOption { code: string, name: string }
const regions: RegionOption[] = [
  { code: 'CH', name: 'Switzerland' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
]
const delegate: Ui5MdcPagedValueHelpDelegate<RegionOption> = {
  async fetchPage({ query, signal }) {
    await Promise.resolve()
    signal.throwIfAborted()
    const search = query.trim().toLowerCase()
    if (search === 'error')
      throw new Error('The region lookup is temporarily unavailable. Search again to retry.')
    return {
      options: regions.filter(({ code, name }) => code.toLowerCase().includes(search) || name.toLowerCase().includes(search))
        .map(value => ({ key: value.code, label: value.name, description: value.code, value })),
    }
  },
}
const open = shallowRef(false)
const tokens = shallowRef<Ui5TokenizerToken[]>([{ key: 'CH', text: 'Switzerland' }])
const selectedKeys = computed(() => tokens.value.flatMap(token => token.key ? [token.key] : []))
function selectRegions(values: RegionOption[]) {
  tokens.value = values.map(({ code, name }) => ({ key: code, text: name }))
}
</script>

<template>
  <section class="field-recipes">
    <template v-if="example === 'validation'">
      <Ui5MdcField :field="quantity" :binding="quantityBinding" />
      <p>Enter a whole quantity between 1 and 100 and press Enter.</p>
      <p role="status">
        Saved quantity: {{ quantityBinding.value.value }}
      </p>
    </template>
    <template v-else-if="example === 'filter'">
      <Ui5MdcFilterField v-model="condition" :field="region" operator="Contains" />
      <output>{{ displayCondition }}</output>
    </template>
    <template v-else>
      <Ui5MdcMultiValueField v-model="tokens" :field="region" value-help @value-help-request="open = true" />
      <p>Search for a region and confirm the selection. Search for “error” to simulate a failed lookup.</p>
      <Ui5MdcValueHelp
        v-model:open="open"
        title="Select delivery regions"
        :field="region"
        :delegate="delegate"
        :selected-keys="selectedKeys"
        multiple
        @select="selectRegions"
      />
    </template>
  </section>
</template>

<style scoped>
.field-recipes {
  max-width: 33rem;
}
</style>
