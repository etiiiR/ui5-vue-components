import type { Ui5CardInterface, Ui5CardManifest, Ui5Host } from '../../packages/ui5-vue/src/ui5IntegrationCard'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createUi5CardDataService, dispatchUi5CardAction, getUi5HostDestination, resolveUi5CardBinding, resolveUi5CardPlaceholders, ui5CardBlockingMessage, Ui5CardRequestError } from '../../packages/ui5-vue/src/ui5IntegrationCard'

import Ui5IntegrationCard from '../../packages/ui5-vue/src/Ui5IntegrationCard.vue'

const card: Ui5CardInterface = { getParameters: () => ({}), getManifest: () => null, refreshData: () => undefined }
const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), { status: 200, ...init })

describe('sap.ui.integration card runtime', () => {
  it('resolves destinations through the host and rejects like Host#getDestination', async () => {
    await expect(getUi5HostDestination({}, 'api', card)).rejects.toThrow('no \'resolveDestination\' callback function configured in the host')
    await expect(getUi5HostDestination({ resolveDestination: () => null }, 'api', card)).rejects.toThrow('could not be resolved by the host')
    await expect(getUi5HostDestination({ resolveDestination: async name => `https://${name}.example` }, 'api', card)).resolves.toBe('https://api.example')
  })
  it('replaces parameter and destination placeholders', async () => {
    const url = await resolveUi5CardPlaceholders('{{destinations.northwind}}/Orders?top={{parameters.top}}', { parameters: { top: 5 }, destination: async name => `https://${name}/odata` })
    expect(url).toBe('https://northwind/odata/Orders?top=5')
  })
  it('loads json, applies the path and keeps request semantics (GET query, headers, host hooks)', async () => {
    const fetchSpy = vi.fn(async (_resource: string, _options: unknown) => json({ value: [{ id: 1 }, { id: 2 }] }))
    const host: Ui5Host = {
      resolveDestination: name => `https://${name}.test`,
      modifyRequestHeaders: headers => ({ ...headers, 'X-Host': '1' }),
      fetch: (resource, options) => fetchSpy(resource, options),
    }
    const service = createUi5CardDataService({ card, host, parameters: { top: 3 }, destinations: { orders: { name: 'orders' } } })
    const data = await service.load({ request: { url: '{{destinations.orders}}/items', parameters: { $top: '{{parameters.top}}' }, headers: { 'X-Test': 'a' } }, path: '/value' })
    expect(data).toEqual([{ id: 1 }, { id: 2 }])
    const [resource, options] = fetchSpy.mock.calls[0] as [string, { method: string, headers: Record<string, string> }]
    expect(resource).toBe('https://orders.test/items?%24top=3')
    expect(options.method).toBe('GET')
    expect(options.headers).toMatchObject({ 'X-Test': 'a', 'X-Host': '1' })
  })
  it('falls back to the destination defaultUrl, else fails', async () => {
    const fetchImplementation = vi.fn(async () => json({}))
    const withDefault = createUi5CardDataService({ card, fetchImplementation, destinations: { d: { name: 'd', defaultUrl: 'https://default' } } })
    await withDefault.request({ url: '{{destinations.d}}/x' })
    expect(fetchImplementation).toHaveBeenCalledWith('https://default/x', expect.anything())
    const without = createUi5CardDataService({ card, fetchImplementation, destinations: { d: { name: 'd' } } })
    await expect(without.request({ url: '{{destinations.d}}/x' })).rejects.toThrow('no \'resolveDestination\'')
  })
  it('sends a POST body and the CSRF token, refetching after a 403', async () => {
    const calls: Array<{ headers: Record<string, string>, body?: string }> = []
    const fetchImplementation = vi.fn(async (_r: string, options: { headers?: Record<string, string>, body?: string }) => {
      calls.push({ headers: options.headers ?? {}, body: options.body })
      return calls.length === 1 ? new Response('forbidden', { status: 403, statusText: 'Forbidden' }) : json({ ok: true })
    })
    const getCsrfToken = vi.fn(async () => 'token-1')
    const csrfTokenExpired = vi.fn()
    const service = createUi5CardDataService({ card, host: { getCsrfToken, csrfTokenExpired }, fetchImplementation })
    const request = { url: '/save', method: 'post', parameters: { name: 'x' }, csrf: { name: 'X-CSRF-Token' } }
    await expect(service.request(request)).rejects.toMatchObject({ status: 403 })
    expect(csrfTokenExpired).toHaveBeenCalled()
    expect(calls[0]!.headers['X-CSRF-Token']).toBe('token-1')
    expect(calls[0]!.body).toBe('{"name":"x"}')
    await service.request(request)
    expect(getCsrfToken).toHaveBeenCalledTimes(2)
  })
  it('loads static json and extension data', async () => {
    const extension = { fetchData: async (a: number) => ({ items: [a] }) }
    const service = createUi5CardDataService({ card, extension })
    expect(await service.load({ json: { a: { b: 7 } }, path: '/a/b' })).toBe(7)
    expect(await service.load({ extension: { method: 'fetchData', args: [4] }, path: '/items' })).toEqual([4])
    await expect(service.load({ extension: { method: 'missing' } })).rejects.toThrow('Extension method \'missing\' was not found')
  })
  it('turns request failures into blocking messages the extension may override', () => {
    const error = new Ui5CardRequestError('Request failed: 404 Not Found', 404, 'Not Found')
    expect(ui5CardBlockingMessage(error)).toMatchObject({ type: 'Error', title: '404 Not Found', httpResponse: { status: 404 } })
    expect(ui5CardBlockingMessage(error, { overrideBlockingMessage: message => ({ ...message, type: 'NoData' }) })?.type).toBe('NoData')
    expect(ui5CardBlockingMessage(error, { overrideBlockingMessage: () => null })).toBeNull()
  })
  it('resolves the binding syntax', () => {
    const models = { data: { name: 'Ada', list: [{ t: 'x' }] }, parameters: { limit: { value: 3 } } }
    expect(resolveUi5CardBinding('{/name}', models)).toBe('Ada')
    expect(resolveUi5CardBinding('Hi {/name}, limit {parameters>/limit/value}', models)).toBe('Hi Ada, limit 3')
    expect(resolveUi5CardBinding('{parameters>/limit/value}', models)).toBe(3)
    expect(resolveUi5CardBinding({ title: '{/list/0/t}', n: [1, '{/name}'] }, models)).toEqual({ title: 'x', n: [1, 'Ada'] })
    expect(resolveUi5CardBinding('{{destinations.orders}}?size={{parameters.size}}&name={/name}', models)).toBe('{{destinations.orders}}?size={{parameters.size}}&name=Ada')
    expect(resolveUi5CardBinding('{/missing}', models)).toBeUndefined()
  })
  it('dispatches actions to the extension, then the host, unless prevented', () => {
    const order: string[] = []
    const event = { card, actionConfig: {}, parameters: {}, type: 'Custom' as const }
    dispatchUi5CardAction(event, { extension: { onAction: () => order.push('extension') }, host: { onAction: () => order.push('host') } })
    expect(order).toEqual(['extension', 'host'])
    order.length = 0
    const handled = dispatchUi5CardAction(event, { extension: { onAction: e => e.preventDefault() }, host: { onAction: () => order.push('host') } })
    expect(handled).toBe(false)
    expect(order).toEqual([])
  })
})

describe('integration Card widget', () => {
  it('resolves header and item bindings and refreshes data through the host', async () => {
    const manifest: Ui5CardManifest = {
      'sap.app': { id: 'test.orders' },
      'sap.card': {
        type: 'List',
        data: { request: { url: '/orders' } },
        header: { title: '{/title}' },
        content: { data: { path: '/items' }, item: { title: '{name}' } },
      },
    }
    const fetch = vi.fn()
      .mockResolvedValueOnce(json({ title: 'Orders', items: [{ name: 'First order' }] }))
      .mockResolvedValueOnce(json({ title: 'Orders', items: [{ name: 'Updated order' }] }))
    const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { fetch } } })
    await flushPromises()
    expect(wrapper.text()).toContain('Orders')
    expect(wrapper.text()).toContain('First order')
    ;(wrapper.vm as unknown as Ui5CardInterface).refreshData()
    await flushPromises()
    expect(wrapper.text()).toContain('Updated order')
    expect(fetch).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('uses mock data without a network request and stops requests while inactive', async () => {
    const manifest: Ui5CardManifest = {
      'sap.app': { id: 'test.preview' },
      'sap.card': { type: 'List', data: { request: { url: '/orders' }, mockData: [{ name: 'Preview' }] }, content: { item: { title: '{name}' } } },
    }
    const fetch = vi.fn()
    const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { fetch }, previewMode: 'MockData' } })
    await flushPromises()
    expect(wrapper.text()).toContain('Preview')
    await wrapper.setProps({ dataMode: 'Inactive', previewMode: 'Off' })
    ;(wrapper.vm as unknown as Ui5CardInterface).refreshData()
    await flushPromises()
    expect(fetch).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})

it('resolves declarative expressions and named formatter bindings', () => {
  const models = { data: { price: 12, name: 'Order' }, parameters: { limit: { value: 10 } } }
  const expression = `{= \${/price} > \${parameters>/limit/value} ? \${name} + ' ready' : 'Wait' }`
  expect(resolveUi5CardBinding(expression, models)).toBe('Order ready')
  expect(resolveUi5CardBinding({ path: '/price', formatter: 'currency' }, models, { currency: (amount: number) => `CHF ${amount}` })).toBe('CHF 12')
  expect(resolveUi5CardBinding('{= window.alert(1) }', models)).toBeUndefined()
  expect(resolveUi5CardBinding('{/constructor}', models)).toBeUndefined()
})

it('submits Adaptive Card values through the extension and host action pipeline', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive' },
    'sap.card': {
      type: 'AdaptiveCard',
      content: {
        body: [{ type: 'Input.Text', id: 'name', label: 'Name' }],
        actions: [{ type: 'Action.Submit', title: 'Send', data: { origin: 'card' } }],
      },
    },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  await wrapper.get('input').setValue('Ada')
  await wrapper.get('button').trigger('click')
  expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'Submit', parameters: { origin: 'card' }, formData: { name: 'Ada' } }))
  wrapper.unmount()
})

it('submits bound manifest parameters as form data and honors host cancellation', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.submit' },
    'sap.card': {
      type: 'AdaptiveCard',
      configuration: { actionHandlers: { submit: { url: '/answers', method: 'POST', parameters: { fullName: '{form>/name}' } } } },
      content: {
        body: [{ type: 'Input.Text', id: 'name' }],
        actions: [{ type: 'Action.Submit', title: 'Submit' }],
      },
    },
  }
  const fetch = vi.fn(async () => new Response('{}'))
  const onAction = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { fetch, onAction } } })
  await flushPromises()
  await wrapper.get('input').setValue('Ada & Jo')
  await wrapper.get('button').trigger('click')
  expect(fetch).not.toHaveBeenCalled()
  await wrapper.setProps({ host: { fetch } })
  await flushPromises()
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(fetch).toHaveBeenCalledWith('/answers', expect.objectContaining({
    method: 'POST',
    body: 'fullName=Ada+%26+Jo',
    headers: expect.objectContaining({ 'Content-Type': 'application/x-www-form-urlencoded' }),
  }), expect.anything(), expect.anything())
  wrapper.unmount()
})

it('orders analytical measures by feed and renders every finite value', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.chart' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [{ city: 'Bern', actual: 3, target: 4, hidden: 5 }] },
      content: {
        chartType: 'stacked_column',
        measures: [{ name: 'Actual', value: '{actual}' }, { name: 'Target', value: '{target}' }, { name: 'Hidden', value: '{hidden}' }],
        dimensions: [{ name: 'City', value: '{city}' }],
        feeds: [{ type: 'Measure', uid: 'valueAxis', values: ['Target', 'Actual'] }, { type: 'Dimension', uid: 'categoryAxis', values: ['City'] }],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  expect(wrapper.get('dt').text()).toBe('Bern')
  expect(wrapper.findAll('dd').map(row => row.text())).toEqual(['Target 4', 'Actual 3'])
  const shapes = wrapper.findAll('svg rect')
  expect(shapes).toHaveLength(2)
  expect(shapes[0]!.attributes('x')).toBe(shapes[1]!.attributes('x'))
  expect(Number(shapes[1]!.attributes('y')) + Number(shapes[1]!.attributes('height'))).toBeCloseTo(Number(shapes[0]!.attributes('y')))
  wrapper.unmount()
})

it('renders disconnected line segments across missing measures and preserves signed values', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.line' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [{ value: -3 }, { value: -1 }, { value: null }, { value: 2 }] },
      content: { chartType: 'Line', chartProperties: { legend: { visible: false }, plotArea: { dataLabel: { visible: true } } } },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  const chart = wrapper.get('figure[data-chart-type="line"]')
  expect(chart.findAll('circle')).toHaveLength(3)
  expect(chart.findAll('path').map(path => path.attributes('d')!.includes(' L'))).toEqual([true, false])
  expect(chart.findAll('dd').map(value => value.text())).toEqual(['-3', '-1', '2'])
  expect(chart.findAll('svg text').map(value => value.text())).toContain('-3')
  wrapper.unmount()
})

it.each([
  ['bar', 'rect', 'width'],
  ['column', 'rect', 'height'],
  ['StackedBar', 'rect', 'width'],
  ['area', 'path[opacity]', 'd'],
  ['pie', 'circle', 'stroke-dasharray'],
])('renders %s with geometry driven by the measure', async (chartType, selector, attribute) => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.chart-geometry' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [{ value: 2, name: 'Spring' }, { value: 6, name: 'Summer' }] },
      content: { chartType },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  const chart = wrapper.get('figure')
  const shapes = chart.findAll(`svg ${selector}`)
  expect(shapes.length).toBeGreaterThan(0)
  expect(shapes[0]?.attributes(attribute)).toBeTruthy()
  if (shapes.length === 2)
    expect(shapes[0]?.attributes(attribute)).not.toBe(shapes[1]?.attributes(attribute))
  expect(chart.findAll('dd').map(value => value.text())).toEqual(['2', '6'])
  wrapper.unmount()
})

it('uses donut color and size feeds and resolves bindings for the activated slice', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.donut' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [{ name: 'a', label: 'North', extra: 100, share: 3, enabled: true }, { name: 'b', label: 'South', extra: 10, share: 1, enabled: false }] },
      content: {
        chartType: 'Donut',
        actionableArea: 'Chart',
        actions: [{ type: 'Custom', enabled: '{enabled}', parameters: { measure: '{chartEventData>/0/measureNames}', amount: '{chartEventData>/0/value}', name: '{name}' } }],
        dimensions: [{ name: 'Region', value: '{name}', displayValue: '{label}' }],
        measures: [{ name: 'Extra', value: '{extra}' }, { name: 'Share', value: '{share}' }],
        feeds: [{ type: 'Measure', uid: 'size', values: ['Share'] }, { type: 'Dimension', uid: 'color', values: ['Region'] }],
      },
    },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  const chart = wrapper.get('figure[data-chart-type="donut"]')
  expect(chart.findAll('circle').map(slice => slice.attributes('stroke-dasharray'))).toEqual(['75 25', '25 75'])
  expect(chart.findAll('dd').map(value => value.text())).toEqual(['Share 3', 'Share 1'])
  expect(chart.findAll('[role="button"]')).toHaveLength(1)
  const slice = chart.get('[aria-label="North, Share, 3"]')
  await slice.trigger('keydown', { key: 'Enter' })
  expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ parameters: { measure: 'Share', amount: 3, name: 'a' } }))
  wrapper.unmount()
})

it('includes Adaptive Card defaults and blocks invalid required fields', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-validation' },
    'sap.card': {
      type: 'AdaptiveCard',
      content: {
        body: [{ type: 'Input.Text', id: 'name', isRequired: true }, { type: 'Input.Text', id: 'region', value: 'CH' }],
        actions: [{ type: 'Action.Submit', title: 'Send' }],
      },
    },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  await wrapper.get('button').trigger('click')
  expect(onAction).not.toHaveBeenCalled()
  await wrapper.get('input[name="name"]').setValue('Ada')
  await wrapper.get('button').trigger('click')
  expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ formData: { name: 'Ada', region: 'CH' } }))
  wrapper.unmount()
})

it('dispatches a bound manifest header action through the host', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.header-action' },
    'sap.card': {
      type: 'List',
      data: { json: { reference: 'A12' } },
      header: { title: 'Orders', actions: [{ type: 'Custom', parameters: { reference: '{/reference}' } }] },
    },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  await wrapper.get('.sapFCardHeaderMainPart').trigger('click')
  expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'Custom', parameters: { reference: 'A12' } }))
  wrapper.unmount()
})

it('scopes ShowCard input validation and submission to the active card and its parents', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-scopes' },
    'sap.card': {
      type: 'AdaptiveCard',
      content: {
        body: [{ type: 'Input.Text', id: 'parent', value: 'root' }],
        actions: [
          { type: 'Action.Submit', title: 'Send parent' },
          {
            type: 'Action.ShowCard',
            title: 'Details',
            card: {
              body: [{ type: 'Input.Text', id: 'child', isRequired: true, errorMessage: 'Provide a detail' }],
              actions: [{ type: 'Action.Submit', title: 'Send child' }],
            },
          },
          { type: 'Action.ShowCard', title: 'Other', card: { body: [{ type: 'Input.Text', id: 'sibling', isRequired: true }] } },
        ],
      },
    },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  await wrapper.get('button').trigger('click')
  expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ formData: { parent: 'root' } }))
  await wrapper.get('details summary').trigger('click')
  expect(wrapper.get('details').attributes()).toHaveProperty('open')
  const submit = wrapper.get('details button')
  await submit.trigger('click')
  expect(onAction).toHaveBeenCalledTimes(1)
  expect(wrapper.get('[role="alert"]').text()).toBe('Provide a detail')
  await wrapper.get('input[name="child"]').setValue('detail')
  await submit.trigger('click')
  expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ formData: { parent: 'root', child: 'detail' } }))
  wrapper.unmount()
})

it('toggles elements across nested Adaptive containers and resolves element and action fallbacks', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-toggle' },
    'sap.card': {
      type: 'AdaptiveCard',
      content: {
        body: [
          {
            type: 'Container',
            items: [
              { type: 'RichTextBlock', id: 'caption', inlines: ['Order ', { type: 'TextRun', text: 'ready', weight: 'Bolder' }], isVisible: false },
              { type: 'UnknownElement', fallback: { type: 'TextBlock', id: 'replacement', text: 'Fallback text' } },
            ],
          },
        ],
        actions: [
          { type: 'UnknownAction', fallback: { type: 'Action.ToggleVisibility', title: 'Show info', targetElements: ['caption', { elementId: 'replacement', isVisible: false }] } },
          { type: 'Action.ToggleVisibility', title: 'Disabled', targetElements: ['caption'], isEnabled: false },
        ],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { attachTo: document.body, props: { manifest } })
  await flushPromises()
  const caption = wrapper.get('[data-adaptive-element="caption"]')
  const replacement = wrapper.get('[data-adaptive-element="replacement"]')
  expect(caption.isVisible()).toBe(false)
  expect(replacement.text()).toBe('Fallback text')
  const show = wrapper.get('button')
  expect(show.text()).toBe('Show info')
  await show.trigger('click')
  expect(caption.isVisible()).toBe(true)
  expect(caption.text()).toBe('Order ready')
  expect(replacement.isVisible()).toBe(false)
  expect(wrapper.findAll('button')[1]!.attributes()).toHaveProperty('disabled')
  await show.trigger('click')
  expect(caption.isVisible()).toBe(false)
  expect(replacement.isVisible()).toBe(false)
  wrapper.unmount()
})

it('retains ChoiceSet defaults and toggle off values and applies associatedInputs for Execute', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-choices' },
    'sap.card': {
      type: 'AdaptiveCard',
      content: {
        body: [
          { type: 'Input.ChoiceSet', id: 'region', value: 'CH', choices: [{ title: 'Switzerland', value: 'CH' }, { title: 'France', value: 'FR' }] },
          { type: 'Input.ChoiceSet', id: 'tags', value: 'blue,red', choices: [{ title: 'Red', value: 'red' }, { title: 'Blue', value: 'blue' }], isMultiSelect: true, style: 'expanded' },
          { type: 'Input.Toggle', id: 'notify', title: 'Send alerts', valueOff: 'no', valueOn: 'yes' },
        ],
        actions: [
          { type: 'Action.Execute', title: 'Save', verb: 'save', data: { source: 'adaptive' } },
          { type: 'Action.Execute', title: 'Skip input', associatedInputs: 'None', verb: 'skip' },
        ],
      },
    },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  await wrapper.get('button').trigger('click')
  expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'Custom', parameters: { source: 'adaptive', verb: 'save' }, formData: { region: 'CH', tags: 'red,blue', notify: 'no' } }))
  await wrapper.get('select').setValue('FR')
  await wrapper.get('input[value="red"]').setValue(false)
  await wrapper.get('input[name="notify"]').setValue(true)
  await wrapper.get('button').trigger('click')
  expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ formData: { region: 'FR', tags: 'blue', notify: 'yes' } }))
  await wrapper.findAll('button')[1]!.trigger('click')
  expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ parameters: { verb: 'skip' }, formData: {} }))
  wrapper.unmount()
})

it('renders Adaptive Card tables and resolves image paths relative to the manifest', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-content' },
    'sap.card': {
      type: 'AdaptiveCard',
      content: {
        body: [
          { type: 'ImageSet', imageSize: 'small', images: [{ url: 'icons/ready.png', altText: 'Ready' }, { url: 'javascript:alert(1)' }] },
          {
            type: 'Table',
            rows: [
              { cells: [{ items: [{ type: 'TextBlock', text: 'Status' }] }] },
              { cells: [{ items: [{ type: 'TextBlock', text: 'Complete' }] }] },
            ],
          },
        ],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, baseUrl: 'https://example.test/cards/' } })
  await flushPromises()
  expect(wrapper.findAll('img')).toHaveLength(1)
  expect(wrapper.get('img[alt="Ready"]').attributes('src')).toBe('https://example.test/cards/icons/ready.png')
  expect(wrapper.get('th[scope="col"]').text()).toBe('Status')
  expect(wrapper.get('td').text()).toBe('Complete')
  wrapper.unmount()
})

it('opens a child card through manifest actions and resolves named models and child parameters', async () => {
  const child: Ui5CardManifest = {
    'sap.app': { id: 'test.child', title: 'Child details' },
    'sap.card': {
      type: 'Object',
      header: { title: '{order>/name}', subTitle: '{parameters>/number/value}' },
      footer: {
        closeButton: { visible: false },
        actionsStrip: [
          { text: 'Open next', actions: [{ type: 'ShowCard', parameters: { childCardKey: 'next' } }] },
          { text: 'Dismiss details', actions: [{ type: 'HideCard' }] },
        ],
      },
    },
  }
  const nested: Ui5CardManifest = {
    'sap.app': { id: 'test.nested', title: 'Additional information' },
    'sap.card': { type: 'Object' },
  }
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.children' },
    'sap.card': {
      type: 'Object',
      data: { json: { name: 'Order 42', number: '42' } },
      configuration: { childCards: { details: { manifest: './details.json' }, next: { manifest: nested } } },
      footer: {
        showSeparator: true,
        actionsStrip: [{ text: 'Open details', actions: [{ type: 'ShowCard', parameters: { childCardKey: 'details', parameters: { number: '{number}' }, data: { order: '{/}' } } }] }],
      },
    },
  }
  const fetch = vi.fn(async () => json(child))
  const actions = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { attachTo: document.body, props: { manifest, host: { fetch, onAction: actions }, baseUrl: 'https://example.test/cards/main.json' } })
  const button = (name: string, container: ParentNode = document) => Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find(element => element.querySelector('.sapMBtnContent')?.textContent?.trim() === name)
  const dialogs = () => Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]'))
  try {
    await flushPromises()
    expect(wrapper.get('footer').classes()).toContain('ui5-integration-card-footer-separator')
    expect(wrapper.get('footer button').attributes('aria-haspopup')).toBe('dialog')
    await wrapper.get('footer button').trigger('click')
    await flushPromises()
    expect(fetch).toHaveBeenCalledWith('https://example.test/cards/details.json', expect.objectContaining({ signal: expect.any(AbortSignal) }), expect.anything(), expect.anything())
    expect(dialogs()).toHaveLength(1)
    expect(dialogs()[0]!.textContent).toContain('Order 42')
    expect(dialogs()[0]!.textContent).toContain('42')
    expect(button('Close', dialogs()[0])).toBeUndefined()
    button('Open next')!.click()
    await flushPromises()
    expect(dialogs()).toHaveLength(2)
    expect(dialogs()[1]!.textContent).toContain('Additional information')
    button('Close', dialogs()[1])!.click()
    await flushPromises()
    expect(dialogs()).toHaveLength(1)
    button('Dismiss details')!.click()
    await flushPromises()
    expect(dialogs()).toHaveLength(0)
    expect(actions.mock.calls.map(call => call[0].type)).toEqual(['ShowCard', 'ShowCard', 'HideCard', 'HideCard'])
  }
  finally {
    wrapper.unmount()
  }
})

it('keeps inline child bindings owned by the child and honors ShowCard cancellation', async () => {
  const child: Ui5CardManifest = {
    'sap.app': { id: 'test.inline' },
    'sap.card': { type: 'Object', header: { title: '{parameters>/title/value}' } },
  }
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.cancel-child' },
    'sap.card': {
      type: 'Object',
      header: { type: 'Numeric', title: 'Open the details', actions: [{ type: 'ShowCard', parameters: { manifest: child, parameters: { title: 'Owned by child' } } }] },
    },
  }
  const cancel = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
  const wrapper = mount(Ui5IntegrationCard, { attachTo: document.body, props: { manifest, host: { onAction: cancel } } })
  try {
    await flushPromises()
    const header = wrapper.get('.sapFCardHeaderMainPart[role="button"]')
    await header.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(cancel).toHaveBeenCalledOnce()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    await wrapper.setProps({ host: {} })
    await header.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(document.querySelector('[role="dialog"] .sapFCardTitle')?.textContent).toBe('Owned by child')
  }
  finally {
    wrapper.unmount()
  }
})

it('binds List action strip items to their row and item contexts and skips invisible entries', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.list-actions' },
    'sap.card': {
      type: 'List',
      data: { json: [{ name: 'Item one', available: [{ name: 'Review', active: true }, { name: 'Hidden', active: false }] }] },
      content: {
        item: {
          title: '{name}',
          actionsStrip: {
            item: {
              path: 'available',
              template: {
                text: '{name}',
                visible: '{active}',
                actions: [{ type: 'Custom', parameters: { row: '{parent>/name}', action: '{name}' } }],
              },
            },
          },
        },
      },
    },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  expect(wrapper.text()).not.toContain('Hidden')
  const button = wrapper.findAll('button').find(element => element.find('.sapMBtnContent').text() === 'Review')
  expect(button).toBeDefined()
  await button!.trigger('click')
  expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ parameters: { row: 'Item one', action: 'Review' } }))
  wrapper.unmount()
})

it('abandons an obsolete child manifest request when the parent card changes', async () => {
  const original: Ui5CardManifest = {
    'sap.app': { id: 'test.obsolete-child' },
    'sap.card': {
      type: 'Object',
      footer: { actionsStrip: [{ text: 'Open', actions: [{ type: 'ShowCard', parameters: { manifest: 'https://example.test/child.json' } }] }] },
    },
  }
  let finish: ((response: Response) => void) | undefined
  let signal: AbortSignal | undefined | null
  const fetch: NonNullable<Ui5Host['fetch']> = (_resource, options) => {
    signal = options.signal
    return new Promise(resolve => finish = resolve)
  }
  const wrapper = mount(Ui5IntegrationCard, { attachTo: document.body, props: { manifest: original, host: { fetch } } })
  try {
    await flushPromises()
    await wrapper.get('footer button').trigger('click')
    await flushPromises()
    expect(signal?.aborted).toBe(false)
    await wrapper.setProps({ manifest: { 'sap.app': { id: 'test.replacement' }, 'sap.card': { type: 'Object' } } })
    expect(signal?.aborted).toBe(true)
    finish?.(json({ 'sap.app': { id: 'test.old-response' }, 'sap.card': { type: 'Object' } }))
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  }
  finally {
    wrapper.unmount()
  }
})

it('paginates local List data without making another request', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.client-pagination' },
    'sap.card': {
      type: 'List',
      data: { request: { url: '/items' }, path: '/items' },
      content: { item: { title: '{name}' } },
      footer: { paginator: { pageSize: 2 } },
    },
  }
  const fetch = vi.fn(async () => json({ items: ['A', 'B', 'C', 'D', 'E'].map(name => ({ name })) }))
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { fetch } } })
  const items = () => wrapper.findAll('.ui5-integration-card-list li').map(item => item.text())
  const previous = () => wrapper.get('button[id$="-previousButton"]')
  const next = () => wrapper.get('button[id$="-nextButton"]')
  await flushPromises()
  expect(items()).toEqual(['A', 'B'])
  expect(previous().attributes()).toHaveProperty('disabled')
  await next().trigger('click')
  expect(items()).toEqual(['C', 'D'])
  await next().trigger('click')
  expect(items()).toEqual(['E'])
  expect(next().attributes()).toHaveProperty('disabled')
  expect(wrapper.get('footer [role="status"]').text()).toBe('3 / 3')
  await previous().trigger('click')
  expect(items()).toEqual(['C', 'D'])
  expect(fetch).toHaveBeenCalledTimes(1)
  wrapper.unmount()
})

it('binds server pagination offsets and reads the count outside the Table data path', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.server-pagination' },
    'sap.card': {
      type: 'Table',
      data: {
        request: { url: '/orders', parameters: { $skip: '{paginator>/skip}', $top: '{paginator>/size}', page: '{paginator>/pageIndex}', category: '{parameters>/category/value}' } },
        path: '/value',
      },
      content: { row: { columns: [{ title: 'Order', value: '{name}' }] } },
      footer: { paginator: { pageSize: 2, totalCount: '{/@odata.count}' } },
    },
  }
  const requests: URLSearchParams[] = []
  const fetch = vi.fn(async (url: string) => {
    const parameters = new URL(url, 'https://example.test').searchParams
    requests.push(parameters)
    const category = parameters.get('category')
    const offset = Number(parameters.get('$skip'))
    const count = category === 'all' ? 5 : 1
    return json({ '@odata.count': String(count), 'value': Array.from({ length: Math.max(0, Math.min(2, count - offset)) }, (_, i) => ({ name: `${category} ${offset + i + 1}` })) })
  })
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, parameters: { category: 'all' }, host: { fetch } } })
  const cells = () => wrapper.findAll('tbody td').map(cell => cell.text())
  await flushPromises()
  expect(cells()).toEqual(['all 1', 'all 2'])
  await wrapper.get('button[id$="-nextButton"]').trigger('click')
  await flushPromises()
  expect(cells()).toEqual(['all 3', 'all 4'])
  expect(requests.map(params => [params.get('$skip'), params.get('$top'), params.get('page')])).toEqual([['0', '2', '0'], ['2', '2', '1']])
  await wrapper.setProps({ parameters: { category: 'active' } })
  await flushPromises()
  expect(cells()).toEqual(['active 1'])
  expect(wrapper.find('.ui5-integration-card-paginator').exists()).toBe(false)
  expect([requests[2]?.get('$skip'), requests[2]?.get('category')]).toEqual(['0', 'active'])
  wrapper.unmount()
})

it('refetches a valid page when the server count shrinks after refresh', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.shrinking-pagination' },
    'sap.card': {
      type: 'List',
      content: {
        data: { request: { url: '/items', parameters: { skip: '{paginator>/skip}' } }, path: '/items' },
        item: { title: '{name}' },
      },
      footer: { paginator: { pageSize: 1, totalCount: '{/count}' } },
    },
  }
  let count = 2
  const offsets: number[] = []
  const fetch = vi.fn(async (url: string) => {
    const offset = Number(new URL(url, 'https://example.test').searchParams.get('skip'))
    offsets.push(offset)
    return json({ count, items: offset < count ? [{ name: `Item ${offset + 1}` }] : [] })
  })
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { fetch } } })
  await flushPromises()
  await wrapper.get('button[id$="-nextButton"]').trigger('click')
  await flushPromises()
  expect(wrapper.get('.ui5-integration-card-list').text()).toBe('Item 2')
  count = 1
  ;(wrapper.vm as unknown as Ui5CardInterface).refreshData()
  await flushPromises()
  expect(offsets).toEqual([0, 1, 1, 0])
  expect(wrapper.get('.ui5-integration-card-list').text()).toBe('Item 1')
  expect(wrapper.find('.ui5-integration-card-paginator').exists()).toBe(false)
  wrapper.unmount()
})

it('opens chart point details with a bound popover action and suppresses competing tooltips', async () => {
  const chart = {
    chartType: 'column',
    dimensions: [{ name: 'Region', value: '{name}' }],
    measures: [{ name: 'Total', value: '{value}' }],
    tooltips: true,
    popover: {
      active: true,
      actionsStrip: [{ text: 'Review {name}', actions: [{ type: 'Custom', parameters: { total: '{chartEventData>/0/value}', name: '{name}' } }] }],
    },
  }
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.chart-popover' },
    'sap.card': { type: 'Analytical', data: { json: [{ name: 'Bern', value: 18 }] }, content: chart },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { attachTo: document.body, props: { manifest, host: { onAction } } })
  try {
    await flushPromises()
    const point = wrapper.get('svg [role="button"]')
    expect(point.attributes('aria-haspopup')).toBe('dialog')
    expect(wrapper.find('svg title').exists()).toBe(false)
    await point.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    const popover = document.querySelector('.sapMPopover')
    expect(popover?.querySelector('dd')?.textContent).toBe('18')
    expect(point.attributes('aria-expanded')).toBe('true')
    Array.from(popover?.querySelectorAll('button') ?? []).find(button => button.querySelector('.sapMBtnContent')?.textContent === 'Review Bern')?.click()
    await flushPromises()
    expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ parameters: { total: 18, name: 'Bern' } }))
    expect(point.attributes('aria-expanded')).toBe('false')
    const actionable: Ui5CardManifest = { ...manifest, 'sap.card': { ...manifest['sap.card'], content: { ...chart, actionableArea: 'Chart', actions: [{ type: 'Custom', parameters: { priority: true } }] } } }
    await wrapper.setProps({ manifest: actionable })
    await flushPromises()
    const activePoint = wrapper.get('svg [role="button"]')
    expect(activePoint.attributes('aria-haspopup')).toBeUndefined()
    await activePoint.trigger('click')
    expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ parameters: { priority: true } }))
    expect(document.querySelector('.sapMPopover')).toBeNull()
  }
  finally {
    wrapper.unmount()
  }
})

it('discards an in-flight server page after the user goes back', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.page-request-race' },
    'sap.card': {
      type: 'List',
      data: { request: { url: '/items', parameters: { skip: '{paginator>/skip}' } }, path: '/items' },
      content: { item: { title: '{name}' } },
      footer: { paginator: { pageSize: 1, totalCount: '{/count}' } },
    },
  }
  let finish: ((response: Response) => void) | undefined
  let pendingSignal: AbortSignal | null | undefined
  const fetch: NonNullable<Ui5Host['fetch']> = (url, options) => {
    if (new URL(url, 'https://example.test').searchParams.get('skip') === '1') {
      pendingSignal = options.signal
      return new Promise(resolve => finish = resolve)
    }
    return Promise.resolve(json({ count: 2, items: [{ name: 'First page' }] }))
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { fetch } } })
  try {
    await flushPromises()
    await wrapper.get('button[id$="-nextButton"]').trigger('click')
    await flushPromises()
    expect(pendingSignal?.aborted).toBe(false)
    await wrapper.get('button[id$="-previousButton"]').trigger('click')
    await flushPromises()
    expect(pendingSignal?.aborted).toBe(true)
    finish?.(json({ count: 2, items: [{ name: 'Stale page' }] }))
    await flushPromises()
    expect(wrapper.get('.ui5-integration-card-list').text()).toBe('First page')
    expect(wrapper.get('footer [role="status"]').text()).toBe('1 / 2')
  }
  finally {
    wrapper.unmount()
  }
})

it.each(['scatter', 'bubble'])('honors the axis, size, and color feeds for %s charts', async (chartType) => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.xy-chart' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [
        { name: 'North', x: -2, y: 6, size: 4 },
        { name: 'South', x: 3, y: 2, size: 16 },
        { name: 'Missing', x: null, y: 1, size: 30 },
      ] },
      content: {
        chartType: `info/${chartType}`,
        dimensions: [{ name: 'Region', value: '{name}' }],
        measures: [{ name: 'Size', value: '{size}' }, { name: 'Y', value: '{y}' }, { name: 'X', value: '{x}' }],
        feeds: [
          { type: 'Measure', uid: 'valueAxis2', values: ['Y'] },
          { type: 'Measure', uid: 'bubbleWidth', values: ['Size'] },
          { type: 'Measure', uid: 'valueAxis', values: ['X'] },
          { type: 'Dimension', uid: 'color', values: ['Region'] },
        ],
        actionableArea: 'Chart',
        actions: [{ type: 'Custom', parameters: { x: '{chartEventData>/0/x}', y: '{chartEventData>/0/y}' } }],
      },
    },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  const points = wrapper.findAll('svg circle')
  expect(points).toHaveLength(2)
  const [north, south] = points
  expect(Number(north!.attributes('cx'))).toBeLessThan(Number(south!.attributes('cx')))
  expect(Number(north!.attributes('cy'))).toBeLessThan(Number(south!.attributes('cy')))
  expect(Number(north!.attributes('r')) / Number(south!.attributes('r'))).toBe(chartType === 'bubble' ? 0.5 : 1)
  expect(north!.attributes('fill')).not.toBe(south!.attributes('fill'))
  await wrapper.get('svg [role="button"]').trigger('keydown', { key: 'Enter' })
  expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ parameters: { x: -2, y: 6 } }))
  wrapper.unmount()
})

it.each(['waterfall', 'horizontal_waterfall'])('plots signed changes and totals for %s', async (chartType) => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.waterfall-chart' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [
        { name: 'Opening', amount: 12 },
        { name: 'Decrease', amount: -5 },
        { name: 'Subtotal', kind: 'subtotal:2' },
        { name: 'Increase', amount: 3 },
        { name: 'Total', kind: 'total' },
      ] },
      content: {
        chartType,
        dimensions: [{ name: 'Step', value: '{name}' }, { name: 'Kind', value: '{kind}' }],
        measures: [{ name: 'Amount', value: '{amount}' }],
        feeds: [
          { type: 'Dimension', uid: 'categoryAxis', values: ['Step'] },
          { type: 'Dimension', uid: 'waterfallType', values: ['Kind'] },
          { type: 'Measure', uid: 'valueAxis', values: ['Amount'] },
        ],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  const bars = wrapper.findAll('svg rect')
  expect(bars).toHaveLength(5)
  expect(wrapper.findAll('dd').map(value => value.text())).toEqual(['Amount 12', 'Amount -5', 'Amount 7', 'Amount 3', 'Amount 10'])
  expect(wrapper.findAll('dt').map(value => value.text())).toContain('Subtotal')
  const length = chartType === 'waterfall' ? 'height' : 'width'
  expect(Number(bars[1]!.attributes(length)) / Number(bars[0]!.attributes(length))).toBeCloseTo(5 / 12)
  expect(Number(bars[4]!.attributes(length)) / Number(bars[0]!.attributes(length))).toBeCloseTo(10 / 12)
  expect(wrapper.findAll('svg line')).toHaveLength(2)
  wrapper.unmount()
})

it('normalizes a 100% stacked chart while retaining the measure values', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.percent-stacks' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [{ a: 3, b: 1 }, { a: 9, b: 3 }] },
      content: { chartType: '100_stacked_column', measures: [{ name: 'A', value: '{a}' }, { name: 'B', value: '{b}' }] },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  const heights = wrapper.findAll('svg rect').map(bar => Number(bar.attributes('height')))
  expect(heights).toHaveLength(4)
  expect(heights[0]).toBeCloseTo(heights[2]!)
  expect(heights[1]).toBeCloseTo(heights[3]!)
  expect(wrapper.text()).toContain('100%')
  expect(wrapper.findAll('dd').map(value => value.text())).toEqual(['A 3', 'B 1', 'A 9', 'B 3'])
  wrapper.unmount()
})

it('uses separate dual-axis scales and orders measures by their feed roles', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.dual-axis' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [{ counts: 5, revenue: 5000 }, { counts: 2, revenue: 500 }] },
      content: {
        chartType: 'dual_column',
        measures: [{ name: 'Revenue', value: '{revenue}' }, { name: 'Count', value: '{counts}' }],
        feeds: [{ type: 'Measure', uid: 'valueAxis2', values: ['Revenue'] }, { type: 'Measure', uid: 'valueAxis', values: ['Count'] }],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  const bars = wrapper.findAll('svg rect').map(bar => Number(bar.attributes('height')))
  expect(bars).toHaveLength(4)
  expect(bars[0]).toBeCloseTo(bars[1]!)
  expect(bars[2]! / bars[0]!).toBeCloseTo(0.4)
  expect(bars[3]! / bars[1]!).toBeCloseTo(0.1)
  expect(wrapper.findAll('.ui5-card-chart-secondary-scale').map(text => text.text())).toEqual(['0', '5000'])
  expect(wrapper.findAll('dd').map(value => value.text())).toEqual(['Count 5', 'Revenue 5000', 'Count 2', 'Revenue 500'])
  wrapper.unmount()
})

it('renders each configured line or bar shape in a dual combination chart', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.combination-chart' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [{ units: 8, expected: 10, value: 3000 }, { units: 12, expected: 13, value: 4200 }] },
      content: {
        chartType: 'dual_stacked_combination',
        measures: [{ name: 'Units', value: '{units}' }, { name: 'Expected', value: '{expected}' }, { name: 'Value', value: '{value}' }],
        feeds: [{ type: 'Measure', uid: 'valueAxis', values: ['Units', 'Expected'] }, { type: 'Measure', uid: 'valueAxis2', values: ['Value'] }],
        chartProperties: { plotArea: { dataShape: { primaryAxis: ['line', 'bar'], secondaryAxis: ['line'] } } },
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  expect(wrapper.findAll('svg rect')).toHaveLength(2)
  expect(wrapper.findAll('svg circle')).toHaveLength(4)
  expect(wrapper.findAll('svg path')).toHaveLength(2)
  expect(wrapper.findAll('.ui5-card-chart-secondary-scale').map(text => text.text())).toContain('4200')
  wrapper.unmount()
})

it.each(['timeseries_line', 'timeseries_column', 'timeseries_scatter', 'timeseries_bubble', 'time_bubble'])('spaces %s data by elapsed time and binds the original row', async (chartType) => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.time-chart' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [
        { id: 'last', date: '2026-01-11', value: 7, size: 36 },
        { id: 'first', date: '/Date(1767225600000)/', value: 3, size: 4 },
        { id: 'second', date: '2026-01-03', value: 5, size: 16 },
        { id: 'invalid', date: 'not-a-date', value: 10, size: 100 },
      ] },
      content: {
        chartType,
        dimensions: [{ name: 'Date', value: '{date}', dataType: 'date' }],
        measures: chartType.endsWith('bubble') ? [{ name: 'Value', value: '{value}' }, { name: 'Size', value: '{size}' }] : [{ name: 'Value', value: '{value}' }],
        feeds: [
          { type: 'Dimension', uid: 'timeAxis', values: ['Date'] },
          { type: 'Measure', uid: 'valueAxis', values: ['Value'] },
          { type: 'Measure', uid: 'bubbleWidth', values: ['Size'] },
        ],
        actionableArea: 'Chart',
        actions: [{ type: 'Custom', parameters: { id: '{id}', time: '{chartEventData>/0/time}' } }],
      },
    },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  const selector = chartType === 'timeseries_column' ? 'rect' : 'circle'
  const coordinate = selector === 'rect' ? 'x' : 'cx'
  const points = wrapper.findAll(`svg ${selector}`)
  const positions = points.map(point => Number(point.attributes(coordinate))).sort((left, right) => left - right)
  expect(positions).toHaveLength(3)
  expect((positions[1]! - positions[0]!) / (positions[2]! - positions[0]!)).toBeCloseTo(0.2)
  const first = wrapper.findAll('svg [role="button"]').find(point => point.attributes('aria-label')?.includes('2026-01-01'))
  expect(first).toBeDefined()
  await first!.trigger('keydown', { key: 'Enter' })
  expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ parameters: { id: 'first', time: 1767225600000 } }))
  wrapper.unmount()
})

it.each(['bullet', 'vertical_bullet'])('draws the %s forecast behind the actual bar, stacks additional values and marks the target', async (chartType) => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.bullet' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [{ region: 'North', actual: 40, extra: 10, target: 60, forecast: 80 }] },
      content: {
        chartType,
        dimensions: [{ name: 'Region', value: '{region}' }],
        measures: [{ name: 'Actual', value: '{actual}' }, { name: 'Extra', value: '{extra}' }, { name: 'Target', value: '{target}' }, { name: 'Forecast', value: '{forecast}' }],
        feeds: [
          { type: 'Dimension', uid: 'categoryAxis', values: ['Region'] },
          { type: 'Measure', uid: 'actualValues', values: ['Actual'] },
          { type: 'Measure', uid: 'additionalValues', values: ['Extra'] },
          { type: 'Measure', uid: 'targetValues', values: ['Target'] },
          { type: 'Measure', uid: 'forecastValues', values: ['Forecast'] },
        ],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  const [forecast, actual, extra, target] = wrapper.findAll('svg rect')
  const length = chartType === 'bullet' ? 'width' : 'height'
  const thickness = chartType === 'bullet' ? 'height' : 'width'
  expect(forecast!.attributes('fill-opacity')).toBe('0.3')
  expect(Number(actual!.attributes(length)) / Number(forecast!.attributes(length))).toBeCloseTo(0.5)
  expect(Number(extra!.attributes(length)) / Number(actual!.attributes(length))).toBeCloseTo(0.25)
  expect(Number(actual!.attributes(thickness)) / Number(forecast!.attributes(thickness))).toBeCloseTo(0.5)
  expect(target!.attributes(length)).toBe('3')
  const along = chartType === 'bullet' ? 'x' : 'y'
  const end = (bar: typeof actual) => Number(bar!.attributes(along)) + (chartType === 'bullet' ? Number(bar!.attributes(length)) : 0)
  // The additional value starts where the actual value ends.
  expect(Number(extra!.attributes(along))).toBeCloseTo(chartType === 'bullet' ? end(actual) : Number(actual!.attributes(along)) - Number(extra!.attributes(length)))
  expect(wrapper.findAll('dd').map(value => value.text())).toEqual(['Forecast 80', 'Actual 40', 'Extra 10', 'Target 60'])
  wrapper.unmount()
})

it('uses the first measure as the actual value and the second as the target when a bullet has no feeds', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.bullet-defaults' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [{ name: 'A', actual: 5, target: 8 }] },
      content: { chartType: 'bullet', measures: [{ name: 'Actual', value: '{actual}' }, { name: 'Target', value: '{target}' }] },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  const [actual, target] = wrapper.findAll('svg rect')
  expect(target!.attributes('width')).toBe('3')
  expect(Number(target!.attributes('x')) + 1.5 - Number(actual!.attributes('x'))).toBeCloseTo(Number(actual!.attributes('width')) * 8 / 5)
  wrapper.unmount()
})

const timeRows = [
  { date: '2026-01-11', a: 6, b: 2, kind: '' },
  { date: '2026-01-01', a: 2, b: 2, kind: '' },
  { date: '2026-01-03', a: 4, b: 4, kind: '' },
]

it.each(['timeseries_stacked_column', 'timeseries_100_stacked_column', 'timeseries_stacked_combination', 'timeseries_combination', 'dual_timeseries_combination', 'time_bullet', 'timeseries_bullet'])('places %s data on the time axis', async (chartType) => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.time-variants' },
    'sap.card': {
      type: 'Analytical',
      data: { json: timeRows },
      content: {
        chartType,
        dimensions: [{ name: 'Date', value: '{date}' }],
        measures: [{ name: 'A', value: '{a}' }, { name: 'B', value: '{b}' }],
        feeds: [{ type: 'Dimension', uid: 'timeAxis', values: ['Date'] }],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  const firstSeries = wrapper.findAll('svg .ui5-card-chart-mark').filter(mark => mark.attributes('id')?.endsWith('-0'))
  expect(firstSeries).toHaveLength(3)
  const centre = (mark: (typeof firstSeries)[number]) => {
    const circle = mark.find('circle')
    if (circle.exists())
      return Number(circle.attributes('cx'))
    const rect = mark.get('rect')
    return Number(rect.attributes('x')) + Number(rect.attributes('width')) / 2
  }
  const byRow = new Map(firstSeries.map(mark => [Number(/-point-(\d+)-/.exec(mark.attributes('id')!)![1]), centre(mark)]))
  // 1 Jan, 3 Jan and 11 Jan: the second date sits a fifth of the way along.
  expect((byRow.get(2)! - byRow.get(1)!) / (byRow.get(0)! - byRow.get(1)!)).toBeCloseTo(0.2)
  if (chartType === 'timeseries_100_stacked_column')
    expect(wrapper.text()).toContain('100%')
  wrapper.unmount()
})

it('accumulates a timeseries waterfall in time order', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.time-waterfall' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [
        { date: '2026-01-05', change: -3 },
        { date: '2026-01-01', change: 10 },
        { date: '2026-01-09', kind: 'total' },
      ] },
      content: {
        chartType: 'timeseries_waterfall',
        dimensions: [{ name: 'Date', value: '{date}' }, { name: 'Kind', value: '{kind}' }],
        measures: [{ name: 'Change', value: '{change}' }],
        feeds: [{ type: 'Dimension', uid: 'timeAxis', values: ['Date'] }, { type: 'Dimension', uid: 'waterfallType', values: ['Kind'] }],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  expect(wrapper.findAll('dd').map(value => value.text())).toEqual(['Change -3', 'Change 10', 'Change 7'])
  const bar = (row: number) => wrapper.get(`[id$="-point-${row}-0"] rect`)
  // The decrease hangs from the running total of 10, so its top is the top of the opening bar.
  expect(Number(bar(0).attributes('y'))).toBeCloseTo(Number(bar(1).attributes('y')))
  expect(Number(bar(2).attributes('height')) / Number(bar(1).attributes('height'))).toBeCloseTo(0.7)
  wrapper.unmount()
})

it('shades heatmap cells by value on a grid of both category axes', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.heatmap' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [
        { day: 'Mon', shift: 'Early', load: 10 },
        { day: 'Tue', shift: 'Early', load: 30 },
        { day: 'Mon', shift: 'Late', load: 20 },
        { day: 'Tue', shift: 'Late', load: 50 },
      ] },
      content: {
        chartType: 'heatmap',
        dimensions: [{ name: 'Day', value: '{day}' }, { name: 'Shift', value: '{shift}' }],
        measures: [{ name: 'Load', value: '{load}' }],
        feeds: [
          { type: 'Dimension', uid: 'categoryAxis', values: ['Day'] },
          { type: 'Dimension', uid: 'categoryAxis2', values: ['Shift'] },
          { type: 'Measure', uid: 'color', values: ['Load'] },
        ],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  const cells = wrapper.findAll('svg rect')
  expect(cells).toHaveLength(4)
  expect(cells.map(cell => Number(cell.attributes('fill-opacity')))).toEqual([0.2, 0.2 + 0.8 * 0.5, 0.2 + 0.8 * 0.25, 1])
  expect(cells[0]!.attributes('x')).toBe(cells[2]!.attributes('x'))
  expect(cells[0]!.attributes('y')).toBe(cells[1]!.attributes('y'))
  expect(wrapper.findAll('svg text').map(label => label.text())).toEqual(['Mon', 'Tue', 'Early', 'Late'])
  expect(wrapper.findAll('.ui5-card-chart-scale span').map(span => span.text())).toEqual(['10', '', '50'])
  expect(wrapper.findAll('dt').map(term => term.text())).toContain('Tue / Late')
  wrapper.unmount()
})

it('sizes treemap tiles by the size measure and colours them by the top level', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.treemap' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [
        { area: 'EMEA', country: 'DE', revenue: 50 },
        { area: 'EMEA', country: 'FR', revenue: 25 },
        { area: 'APJ', country: 'JP', revenue: 25 },
        { area: 'APJ', country: 'AU', revenue: 0 },
      ] },
      content: {
        chartType: 'treemap',
        dimensions: [{ name: 'Area', value: '{area}' }, { name: 'Country', value: '{country}' }],
        measures: [{ name: 'Revenue', value: '{revenue}' }],
        feeds: [{ type: 'Dimension', uid: 'title', values: ['Area', 'Country'] }, { type: 'Measure', uid: 'size', values: ['Revenue'] }],
        actionableArea: 'Chart',
        actions: [{ type: 'Custom', parameters: { country: '{country}' } }],
      },
    },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  const tiles = wrapper.findAll('svg rect')
  expect(tiles).toHaveLength(3)
  const area = (tile: (typeof tiles)[number]) => (Number(tile.attributes('width')) + 2) * (Number(tile.attributes('height')) + 2)
  expect(area(tiles[0]!) / (400 * 224)).toBeCloseTo(0.5)
  expect(area(tiles[1]!) / area(tiles[2]!)).toBeCloseTo(1)
  expect(tiles[1]!.attributes('fill')).toBe(tiles[0]!.attributes('fill'))
  expect(tiles[2]!.attributes('fill')).not.toBe(tiles[0]!.attributes('fill'))
  expect(wrapper.findAll('.ui5-card-chart-legend li').map(item => item.text())).toEqual(['EMEA', 'APJ'])
  await wrapper.get('[aria-label^="APJ / JP"]').trigger('click')
  expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ parameters: { country: 'JP' } }))
  wrapper.unmount()
})

it('draws one radar polygon per measure with a spoke per category', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.radar' },
    'sap.card': {
      type: 'Analytical',
      data: { json: [
        { skill: 'Speed', a: 10, b: 5 },
        { skill: 'Power', a: 5, b: 10 },
        { skill: 'Range', a: 10, b: 10 },
      ] },
      content: {
        chartType: 'radar',
        dimensions: [{ name: 'Skill', value: '{skill}' }],
        measures: [{ name: 'A', value: '{a}' }, { name: 'B', value: '{b}' }],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  const polygons = wrapper.findAll('svg path[fill-opacity="0.18"]')
  expect(polygons).toHaveLength(2)
  expect(wrapper.findAll('svg line')).toHaveLength(3)
  const vertices = wrapper.findAll('svg circle')
  expect(vertices).toHaveLength(6)
  const distance = (index: number) => Math.hypot(Number(vertices[index]!.attributes('cx')) - 200, Number(vertices[index]!.attributes('cy')) - 112)
  expect(distance(2) / distance(0)).toBeCloseTo(0.5)
  expect(wrapper.findAll('.ui5-card-chart-legend li').map(item => item.text())).toEqual(['A', 'B'])
  wrapper.unmount()
})

it('templates an Adaptive Card from its data section and from inline $data', async () => {
  const fromSection: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-template' },
    'sap.card': {
      type: 'AdaptiveCard',
      content: {
        data: { json: { owner: 'Ada', orders: [{ id: 'A1', open: true }, { id: 'B2', open: false }] } },
        body: [
          // eslint-disable-next-line no-template-curly-in-string -- an Adaptive Card template binding
          { type: 'TextBlock', text: 'Orders of ${owner}' },
          // eslint-disable-next-line no-template-curly-in-string -- an Adaptive Card template binding
          { type: 'TextBlock', $data: '${orders}', $when: '${open}', text: '${id}' },
        ],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest: fromSection } })
  await flushPromises()
  expect(wrapper.findAll('.ui5-adaptive-card-text').map(text => text.text())).toEqual(['Orders of Ada', 'A1'])
  wrapper.unmount()

  const inline: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-inline-data' },
    // eslint-disable-next-line no-template-curly-in-string -- an Adaptive Card template binding
    'sap.card': { type: 'AdaptiveCard', content: { $data: { name: 'Grace' }, body: [{ type: 'TextBlock', text: 'Hi ${name}' }] } },
  }
  const second = mount(Ui5IntegrationCard, { props: { manifest: inline } })
  await flushPromises()
  expect(second.get('.ui5-adaptive-card-text').text()).toBe('Hi Grace')
  second.unmount()
})

it('loads the Adaptive Card descriptor from request.url relative to the card', async () => {
  const fetch = vi.fn(async (resource: string) => json({ body: [{ type: 'TextBlock', text: `Loaded from ${resource}` }] }))
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-request' },
    'sap.card': { type: 'AdaptiveCard', content: { request: { url: './adaptive.json' } } },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, baseUrl: 'https://cards.example/demo/', host: { fetch } } })
  await flushPromises()
  expect(fetch).toHaveBeenCalledWith('https://cards.example/demo/adaptive.json', expect.anything(), expect.anything(), expect.anything())
  expect(wrapper.get('.ui5-adaptive-card-text').text()).toBe('Loaded from https://cards.example/demo/adaptive.json')
  wrapper.unmount()

  const failing = mount(Ui5IntegrationCard, { props: { manifest, host: { fetch: async () => new Response('', { status: 404 }) } } })
  await flushPromises()
  expect(failing.find('[role="alert"]').exists()).toBe(false)
  expect(failing.find('.ui5-adaptive-card-text').exists()).toBe(false)
  failing.unmount()
})

it('renders Adaptive Card text as markdown only when the manifest enables it', async () => {
  const content = { body: [{ type: 'TextBlock', text: '**Due** <b>today</b>', wrap: true }, { type: 'FactSet', facts: [{ title: 'Owner', value: '_Ada_' }] }] }
  const plain = mount(Ui5IntegrationCard, { props: { manifest: { 'sap.app': { id: 'test.md-off' }, 'sap.card': { type: 'AdaptiveCard', content } } } })
  await flushPromises()
  expect(plain.find('strong').exists()).toBe(false)
  expect(plain.get('.ui5-adaptive-card-text').text()).toBe('**Due** <b>today</b>')
  plain.unmount()

  const rich = mount(Ui5IntegrationCard, { props: { manifest: { 'sap.app': { id: 'test.md-on' }, 'sap.card': { type: 'AdaptiveCard', configuration: { enableMarkdown: true }, content } } } })
  await flushPromises()
  expect(rich.get('strong').text()).toBe('Due')
  expect(rich.find('b').exists()).toBe(false)
  expect(rich.get('dd em').text()).toBe('Ada')
  rich.unmount()
})

it('applies Adaptive Card text, container and image options from the host config', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-styles' },
    'sap.card': {
      type: 'AdaptiveCard',
      content: {
        body: [
          { type: 'TextBlock', id: 'title', text: 'Title', size: 'ExtraLarge', weight: 'Lighter', color: 'Attention', horizontalAlignment: 'Center' },
          { type: 'TextBlock', id: 'note', text: 'Note', isSubtle: true, wrap: true, maxLines: 2, fontType: 'Monospace', spacing: 'Large' },
          { type: 'Container', id: 'box', style: 'good', minHeight: '80px', verticalContentAlignment: 'Bottom', bleed: true, items: [{ type: 'TextBlock', text: 'Inside' }] },
          { type: 'Image', id: 'logo', url: 'https://cards.example/logo.png', width: '48px', backgroundColor: '#80FF0000', horizontalAlignment: 'Right' },
          { type: 'RichTextBlock', inlines: [{ type: 'TextRun', text: 'marked', highlight: true, underline: true, color: 'Good' }] },
        ],
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest } })
  await flushPromises()
  const [title, note] = wrapper.findAll('.ui5-adaptive-card-text').map(text => (text.element as HTMLElement).style)
  expect(title).toMatchObject({ fontSize: '1.25rem', fontWeight: '200', color: 'var(--sapNegativeTextColor)', textAlign: 'center', whiteSpace: 'nowrap' })
  expect(note).toMatchObject({ color: 'var(--sapContent_LabelColor)', overflow: 'hidden', whiteSpace: '' })
  expect(note!.fontFamily).toContain('monospace')
  expect((wrapper.get('[data-adaptive-element="note"]').element as HTMLElement).style.getPropertyValue('--adaptive-spacing')).toBe('3rem')
  const box = wrapper.get('[data-adaptive-element="box"]')
  expect(box.classes()).toContain('ui5-adaptive-bleed')
  expect((box.get('.ui5-adaptive-card-container').element as HTMLElement).style).toMatchObject({ backgroundColor: 'var(--sapSuccessBackground)', minHeight: '80px', justifyContent: 'flex-end', padding: '1rem' })
  expect((wrapper.get('img').element as HTMLElement).style).toMatchObject({ width: '48px', backgroundColor: 'rgba(255, 0, 0, 0.5)', alignSelf: 'flex-end' })
  const run = wrapper.get('mark')
  expect((run.element as HTMLElement).style).toMatchObject({ color: 'var(--sapPositiveTextColor)', textDecorationLine: 'underline' })
  wrapper.unmount()
})

it('runs Adaptive Card selectActions on containers, images, text runs and the whole card', async () => {
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-select' },
    'sap.card': {
      type: 'AdaptiveCard',
      content: {
        selectAction: { type: 'Action.OpenUrl', url: 'https://cards.example/card' },
        body: [
          { type: 'Container', id: 'row', selectAction: { type: 'Action.Submit', title: 'Open row', data: { row: 1 } }, items: [{ type: 'Input.Text', id: 'note', label: 'Note' }] },
          { type: 'Image', url: 'https://cards.example/a.png', altText: 'A', selectAction: { type: 'Action.OpenUrl', url: 'https://cards.example/image' } },
          { type: 'RichTextBlock', inlines: [{ type: 'TextRun', text: 'details', selectAction: { type: 'Action.OpenUrl', url: 'https://cards.example/run' } }] },
        ],
      },
    },
  }
  const onAction = vi.fn()
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  const row = wrapper.get('[aria-label="Open row"]')
  await wrapper.get('input').trigger('click')
  expect(onAction).not.toHaveBeenCalled()
  await wrapper.get('input').setValue('urgent')
  await row.trigger('keydown', { key: 'Enter' })
  expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'Submit', parameters: { row: 1 }, formData: { note: 'urgent' } }))
  await wrapper.get('img').trigger('click')
  expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'Navigation', parameters: { url: 'https://cards.example/image' } }))
  await wrapper.get('.ui5-adaptive-card-link').trigger('click')
  expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'Navigation', parameters: { url: 'https://cards.example/run' } }))
  expect(onAction).toHaveBeenCalledTimes(3)
  // Plain content inside the card runs the card's own selectAction.
  await wrapper.get('.ui5-adaptive-card-element > p').trigger('click')
  expect(onAction).toHaveBeenCalledTimes(4)
  expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'Navigation', parameters: { url: 'https://cards.example/card' } }))
  wrapper.unmount()
})

it('shows the fallback text of a newer Adaptive Card and skips validation when an action ignores it', async () => {
  const newer: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-version' },
    'sap.card': { type: 'AdaptiveCard', content: { version: '1.6', fallbackText: 'Please update', body: [{ type: 'TextBlock', text: 'New things' }] } },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest: newer } })
  await flushPromises()
  expect(wrapper.get('.ui5-adaptive-card-text').text()).toBe('Please update')
  wrapper.unmount()

  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.adaptive-skip-validation' },
    'sap.card': {
      type: 'AdaptiveCard',
      content: {
        body: [{ type: 'Input.Text', id: 'reason', label: 'Reason', isRequired: true }],
        actions: [{ type: 'Action.Submit', title: 'Later', ignoreInputValidation: true, iconUrl: 'https://cards.example/clock.png' }],
      },
    },
  }
  const onAction = vi.fn()
  const form = mount(Ui5IntegrationCard, { props: { manifest, host: { onAction } } })
  await flushPromises()
  expect(form.get('button img').attributes('src')).toBe('https://cards.example/clock.png')
  await form.get('button').trigger('click')
  expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'Submit', formData: { reason: '' } }))
  form.unmount()
})

function deferredFetch() {
  const pending = new Map<string, (body: unknown) => void>()
  const fetch = vi.fn((resource: string) => new Promise<Response>((resolve) => {
    pending.set(new URL(resource).pathname, body => resolve(json(body)))
  }))
  return { fetch, respond: (path: string, body: unknown) => pending.get(path)?.(body) }
}

it('renders the header at once and a list placeholder sized like UI5 while the content data loads', async () => {
  const { fetch, respond } = deferredFetch()
  const manifest: Ui5CardManifest = {
    'sap.app': { id: 'test.placeholders', title: 'Fallback' },
    'sap.card': {
      type: 'List',
      header: { title: 'Orders', subTitle: '{count} open', data: { request: { url: 'https://cards.example/header' } } },
      content: {
        data: { request: { url: 'https://cards.example/items' } },
        maxItems: 3,
        item: { title: '{name}', description: 'Order', icon: { src: '{image}' } },
      },
    },
  }
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { fetch } } })
  await flushPromises()
  const header = wrapper.get('.sapFCardHeader')
  expect(header.classes()).toContain('sapFCardHeaderLoading')
  expect(header.get('.sapFCardTitle').text()).toBe('Orders')
  expect(header.get('.sapFCardTitle').classes()).not.toContain('sapFCardHeaderItemBinded')
  expect(header.get('.sapFCardSubtitle').classes()).toContain('sapFCardHeaderItemBinded')
  const placeholder = wrapper.get('.sapFCardContentPlaceholder')
  expect(placeholder.classes()).toContain('sapFCardContentListPlaceholder')
  expect(placeholder.attributes()).toMatchObject({ role: 'progressbar', title: 'Please wait' })
  const items = placeholder.findAll('.sapFCardListPlaceholderItem')
  expect(items).toHaveLength(3)
  expect((items[0]!.element as HTMLElement).style.height).toBe('5rem')
  expect(items[0]!.findAll('.sapFCardListPlaceholderImg')).toHaveLength(1)
  expect(items[0]!.findAll('.sapFCardListPlaceholderRow')).toHaveLength(2)

  // The header does not wait for the content.
  respond('/header', { count: 4 })
  await flushPromises()
  expect(wrapper.get('.sapFCardHeader').classes()).not.toContain('sapFCardHeaderLoading')
  expect(wrapper.get('.sapFCardSubtitle').text()).toBe('4 open')
  expect(wrapper.find('.sapFCardContentPlaceholder').exists()).toBe(true)

  respond('/items', [{ name: 'A' }, { name: 'B' }])
  await flushPromises()
  expect(wrapper.find('.sapFCardContentPlaceholder').exists()).toBe(false)
  expect(wrapper.text()).toContain('A')
  wrapper.unmount()
})

it.each([
  ['Table', { row: { columns: [{ value: '{a}' }, { value: '{b}' }, { value: '{c}' }] } }, '.sapFCardTablePlaceholderItem', 3],
  // ObjectPlaceholder sizes its columns and rows to the content area (jsdom measures none): one column.
  ['Object', { groups: [] }, '.sapFCardContentObjectPlaceholder .sapFCardObjectPlaceholderColumn', 1],
  ['Timeline', { item: { title: { value: '{t}' } } }, '.sapFCardTimelinePlaceholderItem', 2],
  ['Analytical', { chartType: 'donut' }, 'svg[viewBox="0 0 263 165"]', 1],
  ['WebPage', { src: 'https://cards.example' }, '.sapFCardContentGenericPlaceholder svg', 1],
])('shows the %s loading placeholder', async (type, content, selector, count) => {
  const { fetch } = deferredFetch()
  const manifest = {
    'sap.app': { id: `test.placeholder-${type}` },
    'sap.card': { type, content: { data: { request: { url: 'https://cards.example/data' } }, ...content } },
  } as Ui5CardManifest
  const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { fetch } } })
  await flushPromises()
  expect(wrapper.findAll(selector)).toHaveLength(count)
  if (type === 'Table')
    expect(wrapper.findAll('.sapFCardTablePlaceholderItem')[0]!.findAll('.sapFCardTablePlaceholderColumns')).toHaveLength(3)
  wrapper.unmount()
})

it('keeps the placeholders still for the configured loading delay', async () => {
  vi.useFakeTimers()
  try {
    const { fetch } = deferredFetch()
    const manifest: Ui5CardManifest = {
      'sap.app': { id: 'test.loading-delay' },
      'sap.card': { type: 'List', configuration: { loadingPlaceholders: { delay: 300 } }, content: { data: { request: { url: 'https://cards.example/items' } }, item: { title: '{name}' } } },
    }
    const wrapper = mount(Ui5IntegrationCard, { props: { manifest, host: { fetch } } })
    await vi.advanceTimersByTimeAsync(0)
    expect(wrapper.get('.sapFCard').classes()).toContain('sapFCardLoadingDelayed')
    await vi.advanceTimersByTimeAsync(300)
    expect(wrapper.get('.sapFCard').classes()).not.toContain('sapFCardLoadingDelayed')
    wrapper.unmount()
  }
  finally {
    vi.useRealTimers()
  }
})
