import type { Ui5MdcGeomapDelegate } from '../../packages/ui5-vue/src/ui5MdcGeomap'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5MdcGeomap from '../../packages/ui5-vue/src/Ui5MdcGeomap.vue'

const delegate: Ui5MdcGeomapDelegate = {
  fetchProperties: async () => [
    { key: 'id', path: 'ID', label: 'Identifier', role: 'id' },
    { key: 'name', path: 'Name', label: 'City', role: 'label' },
    { key: 'lat', path: 'Coordinates/Lat', label: 'Latitude', role: 'latitude' },
    { key: 'lon', path: 'Coordinates/Lon', label: 'Longitude', role: 'longitude' },
  ],
  fetchRows: async () => [
    { ID: 1, Name: 'Zurich', Coordinates: { Lat: '47.3769', Lon: 8.5417 } },
    { ID: 2, Name: 'New York', Coordinates: { Lat: 40.7128, Lon: -74.006 } },
    { ID: 3, Name: 'Invalid', Coordinates: { Lat: null, Lon: 8 } },
  ],
}

describe('metadata-driven geomap', () => {
  it('maps coordinates, preserves a list for offscreen locations and reports selection', async () => {
    const wrapper = mount(Ui5MdcGeomap, { props: { header: 'Distribution', centerLat: 47, centerLng: 8, zoom: 7, delegate } })
    try {
      await flushPromises()
      expect(wrapper.vm.getLocations().map(item => item.id)).toEqual(['1', '2'])
      expect(wrapper.findAll('.mdc-geomap__marker').map(marker => marker.attributes('aria-label'))).toEqual(['Zurich'])
      expect(wrapper.find('ul').text()).toContain('New York')
      await wrapper.get('ul li:nth-child(2) button').trigger('click')
      expect(wrapper.get('ul li:nth-child(2) button').attributes('aria-pressed')).toBe('true')
      expect(wrapper.emitted('itemSelect')?.[0]?.[0]).toMatchObject({ selected: true, location: { id: '2', row: { Name: 'New York' } } })
      await wrapper.get('[aria-label="Zoom in"]').trigger('click')
      expect(wrapper.emitted('zoomChange')).toEqual([[8]])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('only maps the configured metadata fields and handles missing coordinates', async () => {
    const wrapper = mount(Ui5MdcGeomap, { props: { header: 'Distribution', delegate, items: [{ propertyKey: 'lat' }] } })
    try {
      await flushPromises()
      expect(wrapper.get('[role="status"]').text()).toBe('No locations found.')
      await wrapper.setProps({ items: [{ propertyKey: 'lat' }, { propertyKey: 'lon' }, { propertyKey: 'name' }] })
      expect(wrapper.find('ul').text()).toContain('Zurich')
      expect(wrapper.vm.getLocations()[0]?.id).toBe('47.3769,8.5417')
    }
    finally {
      wrapper.unmount()
    }
  })
})
