import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5MdcGeomapProperty } from './index'
import { h, shallowRef } from 'vue'
import { swissOutline } from '../../../src/samples/swissOutline'
import { createODataV4Model, Ui5MdcGeomap } from './index'

const meta = { title: 'sap.ui.mdc/Geomap', component: Ui5MdcGeomap } satisfies Meta<typeof Ui5MdcGeomap>
export default meta
type Story = StoryObj<typeof meta>

const metadata: Ui5MdcGeomapProperty[] = [
  { key: 'ID', label: 'Identifier', path: 'ID', role: 'id' },
  { key: 'City', label: 'City', path: 'City', role: 'label' },
  { key: 'Lat', label: 'Latitude', path: 'Latitude', role: 'latitude' },
  { key: 'Lng', label: 'Longitude', path: 'Longitude', role: 'longitude' },
]
const shipments = [
  { ID: 'BRN', City: 'Bern', Latitude: 46.948, Longitude: 7.4474 },
  { ID: 'BSL', City: 'Basel', Latitude: 47.5596, Longitude: 7.5886 },
  { ID: 'GVA', City: 'Geneva', Latitude: 46.2044, Longitude: 6.1432 },
  { ID: 'ZRH', City: 'Zurich', Latitude: 47.3769, Longitude: 8.5417 },
]
export const DistributionLocations: Story = {
  args: { header: 'Distribution hubs', delegate: { fetchProperties: () => [], fetchRows: () => [] } },
  render: () => ({
    setup() {
      const selection = shallowRef('')
      const model = createODataV4Model({
        serviceUrl: 'https://storybook.example.test/location/',
        groupId: '$direct',
        fetch: async () => Response.json({ value: shipments }),
      })
      const delegate = {
        fetchProperties: () => metadata,
        fetchRows: async ({ signal }: { signal: AbortSignal }) =>
          (await model.read<{ value: typeof shipments }>('/DistributionCenters', undefined, { signal })).value,
      }
      return () => [
        h(Ui5MdcGeomap, {
          header: 'Distribution hubs',
          centerLat: 46.8,
          centerLng: 8.25,
          zoom: 7,
          delegate,
          outlines: [swissOutline],
          attribution: 'Boundary from Natural Earth',
          onItemSelect: ({ location, selected }) => selection.value = selected ? `Selected: ${location.label} (${location.id})` : '',
        }),
        h('p', { role: 'status' }, selection.value),
      ]
    },
  }),
}
