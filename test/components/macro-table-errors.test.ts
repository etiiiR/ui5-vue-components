import { createODataV4Model } from '@ui5-vue/odata'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5MacroTable from '../../packages/ui5-vue/src/Ui5MacroTable.vue'
import metadataXml from '../fixtures/cap-planning-v4.metadata.xml?raw'

describe('macro table read errors', () => {
  it('shows the service message and code without the class name, and reloads with Retry', async () => {
    let failRead = true
    const listRequests: string[] = []
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      fetch: async (resource) => {
        const url = new URL(String(resource))
        if (url.pathname.endsWith('/$metadata'))
          return new Response(metadataXml)
        listRequests.push(url.search)
        if (failRead) {
          return Response.json(
            { error: { code: '/IWCOR/CX_OD_INTERNAL_ERROR/0050569259751EE4', message: 'Im Rahmen der Datenservices ist ein unbekannter interner Serverfehler aufgetreten' } },
            { status: 500, statusText: 'Internal Server Error' },
          )
        }
        return Response.json({ '@odata.count': 1, 'value': [{ KategorieId: 'K1', Bezeichnung: 'Werbung', Tiefe: 0 }] })
      },
    })
    const wrapper = mount(Ui5MacroTable, {
      attachTo: document.body,
      props: { renderer: 'responsive', model, metadata: { version: 4, model, path: '/Kategorien' }, path: '/Kategorien', rowKey: 'KategorieId', title: 'Kategorien' },
    })
    try {
      await flushPromises()
      await flushPromises()
      const strip = wrapper.find('.sapMMsgStrip')
      expect(strip.exists()).toBe(true)
      expect(strip.text()).toContain('Im Rahmen der Datenservices ist ein unbekannter interner Serverfehler aufgetreten (/IWCOR/CX_OD_INTERNAL_ERROR/0050569259751EE4)')
      expect(strip.text()).not.toContain('ODataRequestError')
      const retry = wrapper.find('.ui5-macro-table-retry')
      expect(retry.exists()).toBe(true)
      const requestsBeforeRetry = listRequests.length

      failRead = false
      await retry.trigger('click')
      await flushPromises()
      await flushPromises()

      expect(listRequests.length).toBeGreaterThan(requestsBeforeRetry)
      expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false)
      expect(wrapper.text()).toContain('Werbung')
    }
    finally {
      wrapper.unmount()
    }
  })
})
