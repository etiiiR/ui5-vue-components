import { describe, expect, it, vi } from 'vitest'
import { createUi5SelectDialogBaseController, createUi5SelectDialogBaseTextHelpers, ui5SelectDialogInitialFocus } from '../../packages/ui5-vue/src/ui5SelectDialogBase'
import { ui5SelectDialogBaseMetadata } from '../../packages/ui5-vue/src/ui5SelectDialogBaseMetadata'

function createDialogHarness() {
  const describedBy: string[] = []
  const data = new Map<string, unknown>()
  const list = { getSelectedItem: vi.fn((): unknown => null), getItems: vi.fn(() => ['first', 'second']), focus: vi.fn() }
  const dialog = {
    getContent: () => ['search-field', list],
    getAriaDescribedBy: () => [...describedBy],
    addAriaDescribedBy: (id: string) => describedBy.push(id),
    removeAriaDescribedBy: (id: string) => describedBy.splice(describedBy.indexOf(id), 1),
    data: (key: string, value: unknown) => data.set(key, value),
  }
  const searchField = { focus: vi.fn() }
  let customSettings: unknown
  const addedCustomData: unknown[] = []
  const emit = vi.fn()
  const api = createUi5SelectDialogBaseController({
    id: 'select-dialog-base',
    getDialog: () => dialog,
    getSearchField: () => searchField,
    getSelectionIndicatorText: () => '',
    getSelectionIndicatorTextId: () => 'selection-description',
    addCustomData: values => addedCustomData.push(...values),
    getData: () => customSettings,
    emit,
  })
  return { api, dialog, list, searchField, describedBy, addedCustomData, data, emit, setCustomSettings: (value: unknown) => customSettings = value }
}

describe('sap.m.SelectDialogBase', () => {
  it('exposes abstract metadata, the initial focus enum and inherited control identity', () => {
    const { api } = createDialogHarness()
    expect(ui5SelectDialogBaseMetadata.isAbstract()).toBe(true)
    expect(ui5SelectDialogBaseMetadata.getProperty('initialFocus')?.defaultValue).toBe('List')
    expect(ui5SelectDialogBaseMetadata.getEvent('selectionChange')?.parameters).toMatchObject({
      selected: { type: 'boolean' },
      selectAll: { type: 'boolean' },
    })
    expect(ui5SelectDialogInitialFocus).toEqual({ List: 'List', SearchField: 'SearchField' })
    expect(api.getId()).toBe('select-dialog-base')
    expect(api.getDomRef()).toBeNull()
    expect(api.isA(['sap.m.SelectDialogBase', 'sap.ui.core.Control'])).toBe(true)
  })

  it('resolves list, selected-item and search-field initial focus targets', () => {
    const { api, list } = createDialogHarness()
    expect(api.getInitialFocus()).toBe('List')
    expect(api.getInitialFocusControl()).toBe('first')

    list.getSelectedItem.mockReturnValue('selected')
    expect(api.getInitialFocusControl()).toBe('selected')
    api.setInitialFocus('SearchField')
    expect(api.getInitialFocusControl()).toEqual({ focus: expect.any(Function) })
  })

  it('adds and removes the selection indicator description id as its text changes', () => {
    let description = ''
    const { api, describedBy } = createDialogHarness()
    const controller = createUi5SelectDialogBaseController({
      id: 'aria-base',
      getDialog: () => ({
        ...createDialogHarness().dialog,
        getAriaDescribedBy: () => [...describedBy],
        addAriaDescribedBy: (id: string) => describedBy.push(id),
        removeAriaDescribedBy: (id: string) => describedBy.splice(describedBy.indexOf(id), 1),
      }),
      getSearchField: () => null,
      getSelectionIndicatorText: () => description,
      getSelectionIndicatorTextId: () => 'selection-description',
    })
    expect(api.updateDialogAriaDescribedBy().getId()).toBe('select-dialog-base')
    description = '2 items selected'
    controller.updateDialogAriaDescribedBy()
    controller.updateDialogAriaDescribedBy()
    expect(describedBy).toEqual(['selection-description'])
    description = ''
    controller.updateDialogAriaDescribedBy()
    expect(describedBy).toEqual([])
  })

  it('forwards supported design-time custom settings to the concrete dialog', () => {
    const { api, data, addedCustomData, setCustomSettings } = createDialogHarness()
    const customData = { getKey: () => 'example', getValue: () => 'value' }
    setCustomSettings({ 'sap.ui.dt': { designtime: 'demo/selector' } })
    expect(api.addCustomData(customData).getId()).toBe('select-dialog-base')
    expect(addedCustomData).toEqual([customData])
    expect(data.get('sap-ui-custom-settings')).toEqual({ 'sap.ui.dt': { designtime: 'demo/selector' } })
  })

  it('shares stable invisible-text identities and mutable selection text between dialog variants', () => {
    const helpers = createUi5SelectDialogBaseTextHelpers('list-label', 'Select an item', 'selection-label')
    expect(helpers.getInvisibleText().getText()).toBe('Select an item')
    expect(helpers.getInvisibleText().getId()).toBe('list-label')
    expect(helpers.getSelectionIndicatorInvisibleText().getText()).toBe('')
    expect(helpers.getSelectionIndicatorInvisibleText().setText('3 selected').getId()).toBe('selection-label')
    expect(helpers.getSelectionIndicatorInvisibleText().getText()).toBe('3 selected')
  })

  it('fires UI5-shaped update and selection events with immutable parameters', () => {
    const { api, emit } = createDialogHarness()
    const listItem = { id: 'row-1' }
    api.fireUpdateStarted({ reason: 'Filter', actual: 1, total: 4 })
    api.fireUpdateFinished({ reason: 'Filter', actual: 1, total: 4 })
    api.fireSelectionChange({ listItem, listItems: [listItem], selected: true, selectAll: false })

    const [eventName, event] = emit.mock.calls[0]!
    expect(eventName).toBe('updateStarted')
    expect(event.getSource()).toBe(api)
    expect(event.getParameter('reason')).toBe('Filter')
    expect(Object.isFrozen(event.getParameters())).toBe(true)
    expect(emit.mock.calls.map(call => call[0])).toEqual(['updateStarted', 'updateFinished', 'selectionChange'])
    expect(emit.mock.calls[2]![1].getParameters()).toMatchObject({ listItem, selected: true, selectAll: false })
  })
})
