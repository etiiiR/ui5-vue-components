import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5CardActionEvent, Ui5CardManifest, Ui5Host } from './index'
import { h, shallowRef, watch } from 'vue'
import { Ui5Button, Ui5IntegrationCard } from './index'
import { isUi5IntegrationCardManifest } from './ui5IntegrationCardManifestActions'

const meta = {
  title: 'sap.ui.integration/widgets/Card',
  id: 'sap-ui-integration-integration-card',
  component: Ui5IntegrationCard,
  parameters: {
    docs: {
      description: {
        component: 'The component takes a parsed manifest with sap.app.id and a sap.card definition. Use data.json for inline data, data.request for remote data, and content.data.path to bind a subset. This example uses a local URL for the descriptor and a host fixture for the data request.',
      },
    },
  },
} satisfies Meta<typeof Ui5IntegrationCard>

export default meta
type Story = StoryObj<typeof meta>

const shipmentData = {
  title: 'Open shipments',
  items: [
    { reference: 'SH-006', status: 'Ready for pickup' },
    { reference: 'SH-018', status: 'Awaiting clearance' },
  ],
}
const manifest: Ui5CardManifest = {
  'sap.app': { id: 'example.shipments' },
  'sap.card': {
    type: 'List',
    data: { json: shipmentData },
    header: { title: '{/title}' },
    content: {
      data: { path: '/items' },
      item: {
        title: '{reference}',
        description: '{status}',
        actions: [{ type: 'Custom', parameters: { reference: '{reference}' } }],
      },
    },
  },
}
const requestManifest: Ui5CardManifest = {
  ...manifest,
  'sap.card': { ...manifest['sap.card'], data: { request: { url: '/storybook-fixtures/shipments' } } },
}
const manifestUrl = `data:application/json,${encodeURIComponent(JSON.stringify(requestManifest))}`

export const InlineManifest: Story = {
  args: { manifest, width: '24rem' },
  render: args => ({
    setup() {
      const action = shallowRef('')
      return () => [
        h(Ui5IntegrationCard, {
          ...args,
          onAction: (event: Ui5CardActionEvent) => {
            action.value = `${event.type} action for shipment ${event.parameters.reference}`
          },
        }),
        h('p', { role: 'status' }, action.value),
      ]
    },
  }),
}

export const UrlManifestAndRequestFailure: Story = {
  args: { manifest },
  render: () => ({
    setup() {
      const attempt = shallowRef({ fail: false })
      const descriptor = shallowRef<Ui5CardManifest>()
      const descriptorError = shallowRef('')
      const host = shallowRef<Ui5Host>()
      const pending = shallowRef(false)

      watch(attempt, async ({ fail }, _previous, onCleanup) => {
        const controller = new AbortController()
        onCleanup(() => controller.abort())
        pending.value = true
        descriptor.value = undefined
        descriptorError.value = ''
        host.value = {
          async fetch() {
            await new Promise(resolve => setTimeout(resolve, 600))
            return fail
              ? new Response(null, { status: 503, statusText: 'Service Unavailable' })
              : Response.json(shipmentData)
          },
        }
        try {
          const response = await fetch(manifestUrl, { signal: controller.signal })
          const loaded: unknown = await response.json()
          if (!response.ok || !isUi5IntegrationCardManifest(loaded))
            throw new Error('The card manifest could not be loaded.')
          if (!controller.signal.aborted)
            descriptor.value = loaded
        }
        catch (error) {
          if (!controller.signal.aborted)
            descriptorError.value = error instanceof Error ? error.message : String(error)
        }
        finally {
          if (!controller.signal.aborted)
            pending.value = false
        }
      }, { immediate: true })

      return () => [
        h(Ui5Button, { text: 'Simulate request failure', onPress: () => attempt.value = { fail: true } }),
        h(Ui5Button, { text: 'Retry request', onPress: () => attempt.value = { fail: false } }),
        pending.value ? h('p', { role: 'status' }, 'Loading manifest…') : null,
        descriptorError.value ? h('p', { role: 'alert' }, descriptorError.value) : null,
        descriptor.value ? h(Ui5IntegrationCard, { key: String(attempt.value.fail), manifest: descriptor.value, host: host.value, width: '24rem' }) : null,
      ]
    },
  }),
}
