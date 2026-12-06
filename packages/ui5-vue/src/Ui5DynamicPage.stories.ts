import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import products from '../../../src/data/products.json'
import Ui5Breadcrumbs from './Ui5Breadcrumbs.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5DynamicPage from './Ui5DynamicPage.vue'
import Ui5GenericTag from './Ui5GenericTag.vue'
import Ui5ObjectNumber from './Ui5ObjectNumber.vue'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5ResponsiveTable from './Ui5ResponsiveTable.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

const meta = {
  title: 'sap.f/DynamicPage/Examples',
  id: 'layout-dynamicpage',
  component: Ui5DynamicPage,
  render: args => ({
    components: { Ui5ObjectNumber, Ui5Breadcrumbs, Ui5GenericTag, Ui5OverflowToolbar, Ui5ToolbarSpacer, Ui5Button, Ui5DynamicPage, Ui5ObjectStatus, Ui5ResponsiveTable, Ui5Title },
    setup() {
      const showFooter = ref(Boolean(args.showFooter))
      const headerExpanded = ref(Boolean(args.headerExpanded ?? true))
      const tableRows = [...products].sort((a, b) => a.Name.localeCompare(b.Name)).map(product => ({
        id: product.ProductId,
        Product: product.Name,
        Supplier: product.SupplierName,
        Dimensions: `${product.Width} x ${product.Depth} x ${product.Height} ${product.DimUnit}`,
        Price: product.Price.toFixed(2),
        Currency: product.CurrencyCode,
      }))
      return { args, headerExpanded, showFooter, tableRows }
    },
    template: `<div style="height:40rem"><Ui5DynamicPage v-bind="args" v-model:headerExpanded="headerExpanded" :showFooter="showFooter">
      <template #breadcrumbs><Ui5Breadcrumbs :links="[{text:'Home',href:'#'},{text:'Page 1',href:'#'},{text:'Page 2',href:'#'},{text:'Page 3',href:'#'},{text:'Page 4',href:'#'},{text:'Page 5',href:'#'}]" /></template>
      <template #title><Ui5Title text="Header Title" level="H1" titleStyle="H2" /></template>
      <template #titleMainContent><Ui5GenericTag text="SR" status="Error" design="StatusIconHidden" :value="{number:'2',unit:'M',state:'Error'}" /></template>
      <template #titleContent>This is a subheading</template>
      <template #titleActions><Ui5OverflowToolbar toolbar-style="Clear" class="sapFDynamicPageTitleActionsBar" design="Transparent"><Ui5Button text="Edit" type="Emphasized"/><Ui5Button text="Delete"/><Ui5Button text="Copy" type="Transparent"/><Ui5Button text="Toggle Footer" type="Transparent" @press="showFooter = !showFooter"/></Ui5OverflowToolbar></template>
      <template #header><div style="display:flex;gap:2rem;color:var(--sapContent_LabelColor)"><div>Location: Warehouse A<br/>Hallway: 23L<br/>Rack: 34</div><div>Availability:<br/><Ui5ObjectStatus text="In Stock" state="Success"/></div></div></template>
      <Ui5ResponsiveTable
        contextualWidth="Inherit"
        :sticky="['HeaderToolbar', 'ColumnHeaders']"
        :ariaLabelledBy="['products-title']"
        :rows="tableRows"
        :columns="[
          { key: 'Product', header: 'Product' },
          { key: 'Supplier', header: 'Supplier', minScreenWidth: 'Tablet', demandPopin: true },
          { key: 'Dimensions', header: 'Dimensions', minScreenWidth: 'Desktop', demandPopin: true, hAlign: 'End' },
          { key: 'Price', header: 'Price', hAlign: 'End' },
        ]"
      >
        <template #headerToolbar>
          <div class="sapMIBar sapMTB sapMTBInactive sapMTBNewFlex sapMTBStandard sapMOTB sapMListHdr sapMListHdrTBar sapMTBHeader-CTX sapMTB-Transparent-CTX" role="toolbar">
            <Ui5Title id="products-title" text="Products" titleStyle="H4" />
          </div>
        </template>
        <template #cell="{ column, value, row }">
          <div v-if="column.key === 'Product'" class="sapMObjectIdentifier">
            <div class="sapMObjectIdentifierTopRow"><div class="sapMObjectIdentifierTitle"><span class="sapMText sapUiSelectable sapMTextMaxWidth" dir="auto">{{ value }}</span></div></div>
            <div class="sapMObjectIdentifierText"><span class="sapMText sapUiSelectable sapMTextMaxWidth" dir="auto">{{ row.id }}</span></div>
          </div>
          <Ui5ObjectNumber v-else-if="column.key === 'Price'" :number="value" :unit="row.Currency" />
          <span v-else class="sapMText sapUiSelectable sapMTextMaxWidth" dir="auto">{{ value }}</span>
        </template>
      </Ui5ResponsiveTable>
      <template #footer><Ui5OverflowToolbar><Ui5ToolbarSpacer /><Ui5Button text="Save" type="Emphasized" /></Ui5OverflowToolbar></template>
    </Ui5DynamicPage></div>`,
  }),
  args: { showFooter: false },
} satisfies Meta<typeof Ui5DynamicPage>

export default meta
type Story = StoryObj<typeof meta>

export const Expanded: Story = {}
export const Collapsed: Story = { args: { headerExpanded: false } }

/** Exercises snapping, pinning and content stacking with a genuinely scrollable page. */
export const Scrolling: Story = {
  render: args => ({
    components: { Ui5DynamicPage, Ui5Title },
    setup: () => ({ args }),
    template: `<div style="height:30rem"><Ui5DynamicPage v-bind="args">
      <template #title><Ui5Title text="Scrolling page" /></template>
      <template #header><div style="height:5rem">Header filters</div></template>
      <div style="position:sticky;top:0;z-index:10;background:var(--sapGroup_ContentBackground)">Sticky content heading</div>
      <p v-for="row in 50" :key="row" style="height:2rem">Content row {{ row }}</p>
    </Ui5DynamicPage></div>`,
  }),
}
export const PinnedScrolling: Story = { ...Scrolling, args: { headerPinned: true } }
export const PreservedScrolling: Story = { ...Scrolling, args: { preserveHeaderStateOnScroll: true } }

/** Minimal composition used for the SAPUI5 1.153 pixel comparison. */
export const Minimal: Story = {
  render: args => ({
    components: { Ui5DynamicPage, Ui5Title },
    setup: () => ({ args }),
    template: `<div style="height:30rem"><Ui5DynamicPage v-bind="args">
      <template #title><Ui5Title text="Header Title" /></template>
      <template #header><span class="sapMText">Header content</span></template>
      <span class="sapMText">Page content</span>
    </Ui5DynamicPage></div>`,
  }),
}

/** Minimal composition with a floating footer bar. */
export const MinimalFooter: Story = {
  args: { showFooter: true },
  render: args => ({
    components: { Ui5OverflowToolbar, Ui5ToolbarSpacer, Ui5Button, Ui5DynamicPage, Ui5Title },
    setup: () => ({ args }),
    template: `<div style="height:30rem"><Ui5DynamicPage v-bind="args">
      <template #title><Ui5Title text="Header Title" /></template>
      <template #header><span class="sapMText">Header content</span></template>
      <span class="sapMText">Page content</span>
      <template #footer><Ui5OverflowToolbar><Ui5ToolbarSpacer /><Ui5Button text="Save" type="Emphasized" /></Ui5OverflowToolbar></template>
    </Ui5DynamicPage></div>`,
  }),
}
