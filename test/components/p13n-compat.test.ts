import type { Ui5P13nChangeColumnsItemsEvent, Ui5P13nItem, Ui5P13nPanel } from '../../packages/ui5-vue/src/ui5P13n'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5CheckBox from '../../packages/ui5-vue/src/Ui5CheckBox.vue'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import Ui5LegacyP13nGroupPanel from '../../packages/ui5-vue/src/Ui5LegacyP13nGroupPanel.vue'
import Ui5LegacyP13nSortPanel from '../../packages/ui5-vue/src/Ui5LegacyP13nSortPanel.vue'
import { Ui5P13nColumnsPanelModel, Ui5P13nDialogModel } from '../../packages/ui5-vue/src/ui5P13n'
import Ui5P13nColumnsPanel from '../../packages/ui5-vue/src/Ui5P13nColumnsPanel.vue'
import Ui5P13nConditionPanel from '../../packages/ui5-vue/src/Ui5P13nConditionPanel.vue'

import Ui5P13nDialog from '../../packages/ui5-vue/src/Ui5P13nDialog.vue'
import Ui5P13nDimMeasurePanel from '../../packages/ui5-vue/src/Ui5P13nDimMeasurePanel.vue'
import Ui5P13nFilterPanel from '../../packages/ui5-vue/src/Ui5P13nFilterPanel.vue'
import Ui5Select from '../../packages/ui5-vue/src/Ui5Select.vue'

const items: Ui5P13nItem[] = [
  { columnKey: 'name', text: 'Name', visible: true },
  { columnKey: 'city', text: 'City', visible: true },
  { columnKey: 'zip', text: 'Zip code', tooltip: 'Postal', visible: false },
  { columnKey: 'age', text: 'Age', visible: false },
]
const keys = (model: Ui5P13nColumnsPanelModel) => model.items.map(item => item.columnKey)

describe('sap.m.P13nColumnsPanel compatibility model', () => {
  it('sorts selected columns first by index, the others by text, and counts', () => {
    const model = new Ui5P13nColumnsPanelModel('en')
    model.load(items, [{ columnKey: 'city', index: 0 }, { columnKey: 'name', index: 1 }])
    expect(keys(model)).toEqual(['city', 'name', 'age', 'zip'])
    expect(model.countOfItems).toBe(4)
    expect(model.countOfSelectedItems).toBe(2)
  })
  it('applies columnsItems visible and width and ignores unknown keys', () => {
    const model = new Ui5P13nColumnsPanelModel('en')
    model.load(items, [{ columnKey: 'zip', visible: true, width: '8rem', total: true }, { columnKey: 'nope', visible: true }])
    expect(model.find('zip')).toMatchObject({ persistentSelected: true, width: '8rem', total: true })
    expect(model.find('nope')).toBeUndefined()
  })
  it('selects a column, renumbers the persistent indexes and fires changeColumnsItems', () => {
    const model = new Ui5P13nColumnsPanelModel('en')
    model.load(items)
    const event = model.setSelected('age', true)!
    expect(model.getOkPayload().tableItems.filter(item => item.visible).map(item => [item.columnKey, item.index])).toEqual([['name', 0], ['city', 1], ['age', 2]])
    expect(event.items.find(item => item.columnKey === 'zip')).toMatchObject({ visible: false, index: undefined })
    expect(event.newItems).toHaveLength(4)
    expect(model.setSelected('age', true)).toBeNull()
  })
  it('moves rows within the visible rows and rejects out-of-range moves', () => {
    const model = new Ui5P13nColumnsPanelModel('en')
    model.load(items)
    model.markedColumnKey = 'city'
    expect(model.moveEnabled()).toEqual({ up: true, down: true })
    model.moveMarked('top')
    expect(keys(model).slice(0, 2)).toEqual(['city', 'name'])
    expect(model.getOkPayload().tableItems[0]).toMatchObject({ columnKey: 'city', index: 0 })
    expect(model.move(0, 99)).toBeNull()
    expect(model.moveMarked('up')).toBeNull()
    model.moveMarked('bottom')
    expect(keys(model).at(-1)).toBe('city')
    expect(model.getOkPayload().tableItemsChanged).toBe(true)
  })
  it('filters by search text (text or tooltip) and by "show selected"', () => {
    const model = new Ui5P13nColumnsPanelModel('en')
    model.load(items)
    model.setSearchText('postal')
    expect(model.visibleItems.map(item => item.columnKey)).toEqual(['zip'])
    model.setSearchText('')
    model.setShowSelectedOnly(true)
    expect(model.visibleItems.map(item => item.columnKey)).toEqual(['name', 'city'])
    model.setSearchText('city')
    expect(model.visibleItems.map(item => item.columnKey)).toEqual(['city'])
  })
  it('select all acts on the visible rows only', () => {
    const model = new Ui5P13nColumnsPanelModel('en')
    model.load(items)
    model.setSearchText('ag')
    model.selectAll(true)
    expect(model.find('zip')!.persistentSelected).toBe(false)
    expect(model.find('age')!.persistentSelected).toBe(true)
  })
  it('blocks the navigation above the visibleItemsThreshold', () => {
    const model = new Ui5P13nColumnsPanelModel('en')
    model.load(items)
    expect(model.onBeforeNavigationFrom()).toBe(true)
    model.visibleItemsThreshold = 1
    expect(model.onBeforeNavigationFrom()).toBe(false)
  })
})

function panel(type: string, extra: Partial<Ui5P13nPanel> = {}): Ui5P13nPanel {
  return { type, getOkPayload: () => ({ ok: type }), getResetPayload: () => ({ reset: type }), ...extra }
}

describe('sap.m.P13nDialog compatibility model', () => {
  it('shows the initialVisiblePanelType or the first panel', () => {
    const panels = [panel('columns'), panel('sort')]
    expect(new Ui5P13nDialogModel({ panels }).visiblePanelType).toBe('columns')
    expect(new Ui5P13nDialogModel({ panels, initialVisiblePanelType: 'sort' }).visiblePanelType).toBe('sort')
    expect(new Ui5P13nDialogModel({ panels, initialVisiblePanelType: 'nope' }).visiblePanelType).toBe('columns')
  })
  it('switches panels and calls beforeNavigationTo', () => {
    const beforeNavigationTo = vi.fn()
    const model = new Ui5P13nDialogModel({ panels: [panel('columns'), panel('sort', { beforeNavigationTo })] })
    expect(model.switchTo('sort')).toBe(true)
    expect(beforeNavigationTo).toHaveBeenCalled()
    expect(model.switchTo('nope')).toBe(false)
  })
  it('collects the ok payload per panel type and the reset payload', async () => {
    const model = new Ui5P13nDialogModel({ panels: [panel('columns'), panel('sort')] })
    const result = await model.ok()
    expect(result).toMatchObject({ accepted: true, payload: { columns: { ok: 'columns' }, sort: { ok: 'sort' } } })
    expect(model.reset()).toEqual({ columns: { reset: 'columns' }, sort: { reset: 'sort' } })
  })
  it('is not accepted when a panel blocks or the validation reports messages, and ignoring runs onAfterNavigationFrom', async () => {
    const onAfterNavigationFrom = vi.fn()
    const panels = [panel('columns', { onBeforeNavigationFrom: () => false, onAfterNavigationFrom }), panel('sort')]
    const validationExecutor = vi.fn(async () => [{ panelTypes: ['sort'], messageType: 'Error' as const, messageText: 'Bad', columnKey: 'name' }])
    const model = new Ui5P13nDialogModel({ panels, validationExecutor })
    const result = await model.ok()
    expect(result.accepted).toBe(false)
    expect(result.failedPanelTypes).toEqual(['columns'])
    expect(validationExecutor).toHaveBeenCalledWith(result.payload)
    model.ignoreValidation(result)
    expect(onAfterNavigationFrom).toHaveBeenCalled()
  })
  it('distributes validation messages per panel type and prepares the dialog messages', () => {
    const messages = [
      { panelTypes: ['sort', 'columns'], messageType: 'Error' as const, messageText: 'Bad', columnKey: 'a' },
      { panelTypes: ['sort'], messageType: 'Warning' as const, messageText: 'Hmm', columnKey: 'b' },
    ]
    expect(Ui5P13nDialogModel.distributeValidation(messages)).toEqual({
      sort: [{ columnKey: 'a', messageType: 'Error', messageText: 'Bad' }, { columnKey: 'b', messageType: 'Warning', messageText: 'Hmm' }],
      columns: [{ columnKey: 'a', messageType: 'Error', messageText: 'Bad' }],
    })
    const prepared = Ui5P13nDialogModel.prepareMessages(['columns', 'filter'], [...messages, { messageType: 'Warning', messageText: 'Hmm' }], { filterValidation: 'Filter!', columnsThreshold: 'Too many' })
    expect(prepared.warnings.map(m => m.messageText)).toEqual(['Hmm', 'Too many', 'Filter!'])
    expect(prepared.errors.map(m => m.messageText)).toEqual(['Bad'])
  })
})

describe('legacy personalization controls', () => {
  it('publishes a selection and keeps the dirty payload when the parent stores it', async () => {
    const wrapper = mount(Ui5P13nColumnsPanel, { props: { items } })
    const age = wrapper.findAllComponents(Ui5CheckBox).find(checkbox => checkbox.props('text') === 'Age')!
    age.vm.$emit('update:selected', true)
    await flushPromises()
    const event = wrapper.emitted<[Ui5P13nChangeColumnsItemsEvent]>('changeColumnsItems')?.[0]?.[0]
    expect(event?.newItems).toContainEqual(expect.objectContaining({ columnKey: 'age', visible: true }))
    await wrapper.setProps({ columnsItems: event?.items })
    expect(wrapper.vm.getOkPayload()).toMatchObject({ tableItemsChanged: true, selectedItems: [{ columnKey: 'name' }, { columnKey: 'city' }, { columnKey: 'age' }] })
    await wrapper.findAll('tbody tr')[2]!.trigger('click')
    await wrapper.get('button[title="Move to Top"]').trigger('click')
    expect(wrapper.vm.getOkPayload().selectedItems[0]).toEqual({ columnKey: 'age' })
    wrapper.unmount()
  })

  it('collects reset and OK payloads and lets the caller close the dialog', async () => {
    const wrapper = mount(Ui5P13nDialog, {
      props: { open: true, panels: [panel('columns'), panel('sort')], initialVisiblePanelType: 'sort', showReset: true, showResetEnabled: true },
      attachTo: document.body,
    })
    await flushPromises()
    const button = (label: string) => [...document.querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(button => button.textContent?.trim() === label)!
    expect(wrapper.vm.getVisiblePanelType()).toBe('sort')
    button('Reset').click()
    expect(wrapper.emitted('reset')?.[0]?.[0]).toEqual({ payload: { columns: { reset: 'columns' }, sort: { reset: 'sort' } } })
    button('OK').click()
    await flushPromises()
    expect(wrapper.emitted('ok')?.[0]?.[0]).toEqual({ payload: { columns: { ok: 'columns' }, sort: { ok: 'sort' } } })
    expect(wrapper.emitted('update:open')).toBeUndefined()
    button('Cancel').click()
    expect(wrapper.emitted('update:open')).toContainEqual([false])
    wrapper.unmount()
  })

  it('displays cross-panel validation and handles the warning decision', async () => {
    const onAfterNavigationFrom = vi.fn()
    const wrapper = mount(Ui5P13nDialog, {
      props: {
        open: true,
        panels: [panel('columns', { onBeforeNavigationFrom: () => false, onAfterNavigationFrom })],
        validationExecutor: async () => [{ messageType: 'Warning', messageText: 'Too many columns' }],
      },
      attachTo: document.body,
    })
    await flushPromises()
    const button = (label: string) => [...document.querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(button => button.textContent?.trim() === label)!
    button('OK').click()
    await flushPromises()
    expect(document.body.textContent).toContain('Too many columns')
    expect(wrapper.emitted('ok')).toBeUndefined()
    button('Ignore').click()
    expect(onAfterNavigationFrom).toHaveBeenCalledOnce()
    expect(wrapper.emitted('ok')).toHaveLength(1)
    wrapper.unmount()
  })
})

describe('legacy condition panels', () => {
  it('adds, validates, updates and removes a range condition', async () => {
    const wrapper = mount(Ui5P13nConditionPanel, {
      props: { items: [{ columnKey: 'amount', text: 'Amount', isDefault: true, type: 'numeric', operations: ['BT'] }], maxConditions: 1 },
    })
    await wrapper.get('button').trigger('click')
    expect(wrapper.vm.validateConditions()).toBe(false)
    expect(wrapper.findAllComponents(Ui5Input)).toHaveLength(2)
    wrapper.findAllComponents(Ui5Input)[0]!.vm.$emit('update:modelValue', '1')
    wrapper.findAllComponents(Ui5Input)[1]!.vm.$emit('update:modelValue', '10')
    await flushPromises()
    expect(wrapper.vm.validateConditions()).toBe(true)
    expect(wrapper.vm.getConditions()).toMatchObject([{ keyField: 'amount', operation: 'BT', value1: '1', value2: '10' }])
    await wrapper.get('button[title="Remove Condition"]').trigger('click')
    expect(wrapper.vm.getOkPayload()).toEqual([])
    expect(wrapper.emitted('dataChange')).toHaveLength(4)
    wrapper.unmount()
  })

  it('uses sort and group operations and returns the legacy payloads', async () => {
    const sort = mount(Ui5LegacyP13nSortPanel, { props: { items, sortItems: [{ key: '1', keyField: 'name', operation: 'Descending' }] } })
    expect(sort.vm.onBeforeNavigationFrom()).toBe(true)
    expect(sort.vm.getOkPayload()).toMatchObject({ sortItems: [{ keyField: 'name', operation: 'Descending' }], selectedColumnKeys: ['name'] })
    expect(sort.findAllComponents(Ui5Input)).toHaveLength(0)
    sort.unmount()

    const group = mount(Ui5LegacyP13nGroupPanel, { props: { items, groupItems: [{ key: '2', keyField: 'city', operation: 'GroupAscending', showIfGrouped: true }] } })
    group.getComponent(Ui5CheckBox).vm.$emit('update:selected', false)
    await flushPromises()
    expect(group.vm.getOkPayload()).toMatchObject({ groupItems: [{ keyField: 'city', showIfGrouped: false }], selectedColumnKeys: ['city'] })
    group.unmount()
  })
})

describe('filter and chart personalization panels', () => {
  it('validates both include and exclude editors and removes invalid conditions on ignore', async () => {
    const wrapper = mount(Ui5P13nFilterPanel, {
      props: {
        items,
        filterItems: [
          { key: '1', keyField: 'name', operation: 'EQ', value1: 'Alice' },
          { key: '2', keyField: 'name', operation: 'BT', value1: 'M', value2: 'Z', exclude: true },
          { key: '3', keyField: 'city', operation: 'EQ', exclude: true },
        ],
      },
    })
    expect(wrapper.vm.onBeforeNavigationFrom()).toBe(false)
    expect(wrapper.vm.getOkPayload().filterItems.map(row => row.key)).toEqual(['1', '2'])
    wrapper.vm.onAfterNavigationFrom()
    await flushPromises()
    expect(wrapper.vm.getResetPayload().filterItems).toHaveLength(2)
    wrapper.unmount()
  })

  it('publishes chart type, field selection and role changes in the chart payload', async () => {
    const wrapper = mount(Ui5P13nDimMeasurePanel, {
      props: {
        availableChartTypes: [{ key: 'bar', text: 'Bar' }, { key: 'line', text: 'Line' }],
        items: [{ columnKey: 'sales', text: 'Sales', aggregationRole: 'Measure' }],
      },
    })
    wrapper.findAllComponents(Ui5Select)[0]!.vm.$emit('update:modelValue', 'line')
    wrapper.getComponent(Ui5CheckBox).vm.$emit('update:selected', true)
    await flushPromises()
    wrapper.findAllComponents(Ui5Select)[1]!.vm.$emit('update:modelValue', 'axis2')
    await flushPromises()
    expect(wrapper.emitted('changeChartType')).toEqual([[{ chartTypeKey: 'line' }]])
    expect(wrapper.emitted('changeDimMeasureItems')).toHaveLength(2)
    expect(wrapper.vm.getOkPayload()).toEqual({ chartTypeKey: 'line', dimMeasureItems: [{ columnKey: 'sales', visible: true, index: 0, role: 'axis2' }] })
    wrapper.unmount()
  })
})
