import { resolveODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import Ui5CheckBox from '../../packages/ui5-vue/src/Ui5CheckBox.vue'
import Ui5DatePicker from '../../packages/ui5-vue/src/Ui5DatePicker.vue'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import { resolveUi5SmartFieldMetadata } from '../../packages/ui5-vue/src/ui5SmartField'
import Ui5SmartField from '../../packages/ui5-vue/src/Ui5SmartField.vue'
import Ui5SmartForm from '../../packages/ui5-vue/src/Ui5SmartForm.vue'
import { createODataV2InventoryFixture } from '../../src/samples/odataV2InventoryFixture'

const dispose: (() => void)[] = []
afterEach(() => dispose.splice(0).reverse().forEach(cleanup => cleanup()))

async function inventory() {
  const requests: { url: URL, method?: string, body: string }[] = []
  const model = createODataV2InventoryFixture((url, request) => requests.push({ url, method: request?.method, body: String(request?.body ?? '') }))
  const binding = model.bindContext('/Products(1)')
  dispose.push(() => binding.destroy())
  await vi.waitFor(() => expect(binding.getBoundContext()?.getProperty('Name')).toBe('Wooden pallet'))
  return { context: binding.getBoundContext()!, requests }
}

it('uses the V2 text arrangement and unit companion while honoring per-field editability', async () => {
  const { context } = await inventory()
  const metadata = resolveUi5SmartFieldMetadata({ context })!
  expect(await resolveODataControlMetadata({ ...metadata, properties: ['CategoryCode'] })).toMatchObject({ fields: [{ path: 'CategoryCode' }] })
  const category = mount(Ui5SmartField, { props: { property: 'CategoryCode', context, editable: false } })
  const quantity = mount(Ui5SmartField, { props: { property: 'Quantity', context, uomEditable: false } })
  const key = mount(Ui5SmartField, { props: { property: 'ID', context } })
  dispose.push(() => category.unmount(), () => quantity.unmount(), () => key.unmount())
  await vi.waitFor(() => expect(category.text()).toContain('PK (Packaging)'))
  await vi.waitFor(() => expect(quantity.text()).toContain('EA'))
  expect(quantity.findAllComponents(Ui5Input)).toHaveLength(1)
  await vi.waitFor(() => expect(key.text()).toContain('Identifier'))
  expect(key.find('input').exists()).toBe(false)
})

it('selects editors by type and commits value help and boolean edits using V2 binding', async () => {
  const { context, requests } = await inventory()
  const category = mount(Ui5SmartField, { attachTo: document.body, props: { property: 'CategoryCode', context } })
  const boolean = mount(Ui5SmartField, { props: { property: 'Available', context } })
  const date = mount(Ui5SmartField, { props: { property: 'StockDate', context } })
  dispose.push(() => category.unmount(), () => boolean.unmount(), () => date.unmount())
  await vi.waitFor(() => expect(category.findComponent(Ui5Input).props('enabled')).toBe(true))
  await category.get('[aria-label="Show Value Help"]').trigger('click')
  await vi.waitFor(() => expect(requests.some(request => request.url.pathname.endsWith('/Categories'))).toBe(true))
  const equipment = await vi.waitFor(() => {
    const option = [...document.querySelectorAll<HTMLElement>('li.sapMLIB')].find(option => option.textContent?.includes('Equipment'))
    expect(option).toBeDefined()
    return option!
  })
  equipment.click()
  await vi.waitFor(() => expect(context.getProperty('CategoryCode')).toBe('EQ'))

  await vi.waitFor(() => expect(boolean.findComponent(Ui5CheckBox).props('enabled')).toBe(true))
  await boolean.get('[role="checkbox"]').trigger('keydown', { key: 'Enter' })
  await vi.waitFor(() => expect(context.getProperty('Available')).toBe(false))

  await vi.waitFor(() => expect(date.findComponent(Ui5DatePicker).props('enabled')).toBe(true))
  const dateInput = date.get('input')
  await dateInput.setValue('Jan 3, 2026')
  await dateInput.trigger('blur')
  await vi.waitFor(() => expect(context.getProperty('StockDate')).toEqual(new Date('2026-01-03T00:00:00Z')))
  expect(requests.filter(item => item.method === 'MERGE').map(item => JSON.parse(item.body))).toEqual([
    { CategoryCode: 'EQ' },
    { Available: false },
    expect.objectContaining({ StockDate: expect.any(String) }),
  ])
})

it('groups fields, toggles editing and surfaces local and backend validation through check', async () => {
  const { context, requests } = await inventory()
  const wrapper = mount(Ui5SmartForm, { props: {
    context,
    editTogglable: true,
    checkButton: true,
    groups: [
      { key: 'details', title: 'Product details', elements: [{ fields: ['Name'] }] },
      { key: 'stock', title: 'Stock', elements: [{ fields: ['Quantity'] }] },
    ],
  } })
  dispose.push(() => wrapper.unmount())
  await vi.waitFor(() => expect(wrapper.text()).toContain('Wooden pallet'))
  expect(wrapper.text()).toContain('Product details')
  expect(wrapper.text()).toContain('Stock')
  expect(wrapper.find('input').exists()).toBe(false)
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('editToggled')).toEqual([[true]])
  const input = await vi.waitFor(() => {
    const field = wrapper.get('input')
    expect(field.element.disabled).toBe(false)
    return field
  })
  await input.setValue('')
  await input.trigger('change')
  await vi.waitFor(() => expect(input.attributes('aria-invalid')).toBe('true'))
  expect(await wrapper.vm.check()).toEqual([{ property: 'Name', message: expect.any(String) }])
  expect(requests.some(request => request.method === 'MERGE')).toBe(false)

  await input.setValue('Restricted')
  await input.trigger('change')
  await vi.waitFor(() => expect(requests.some(request => request.body.includes('Restricted'))).toBe(true))
  await vi.waitFor(() => expect(context.getModel()?.getMessages('/Products(1)/Name').some(message => message.message === 'This product name is reserved.')).toBe(true))
  expect(await wrapper.vm.check()).toEqual([{ property: 'Name', message: 'This product name is reserved.' }])
  expect(wrapper.emitted('checked')?.at(-1)).toEqual([[{ property: 'Name', message: 'This product name is reserved.' }]])
  expect(context.getProperty('Name')).toBe('Wooden pallet')
})
