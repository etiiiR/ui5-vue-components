import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ODataModelSample from '../../samples/ODataModelSample.vue'
import sampleSource from '../../samples/ODataModelSample.vue?raw'

const meta = {
  title: 'Samples/OData/Live SAP Services',
  id: 'sap-ui-model-odata-live-sap-services',
  component: ODataModelSample,
  parameters: {
    sapBackend: 'cap',
    layout: 'fullscreen',
    docs: {
      source: { code: sampleSource },
      description: {
        component: 'Create, edit and delete categories through the Vue 3 OData V2 and V4 models. The backend is the SAP CAP project in cap/, which stands in for the RAP planning service (PlanningService V4): same entities and property names, ETag concurrency (If-Match), $batch, validations with target-bound messages, and the RAP-style metadata — UI.LineItem, Common.Label, value help, and Capabilities sort/filter restrictions (V4) or sap:sortable / sap:filterable (V2). Column sort and filter entries follow that metadata and run on the server. Storybook starts CAP automatically on port 4004 (CAP_PORT to change it); run `pnpm cap:install` once first. Data lives in memory and resets when CAP restarts. Set SAP_BACKEND=live to use a configured SAP service instead: Storybook then proxies requests on its server so credentials never enter the browser bundle, and reads ODATA_BASE_URL, ODATA_V4_PATH, ODATA_USERNAME, ODATA_PASSWORD, ODATA_CLIENT, and ODATA_LANGUAGE from the local environment (UI5VUE_ODATA_ENV_DIR selects the .env directory). The V2 binding exists only in CAP.',
      },
    },
  },
  argTypes: {
    protocol: { control: false },
  },
} satisfies Meta<typeof ODataModelSample>

export default meta
type Story = StoryObj<typeof meta>

export const ODataV4: Story = {
  name: 'OData V4 · Planning categories (CRUD)',
  args: { protocol: '4.0' },
}

export const ODataV2: Story = {
  name: 'OData V2 · Planning categories (CRUD)',
  args: { protocol: '2.0' },
}
