import { afterEach, describe, expect, it, vi } from 'vitest'
import { createUi5ComboBoxBaseController, ui5ComboBoxBaseMetadata } from '../../packages/ui5-vue/src/ui5ComboBoxBase'
import { ui5ComboBoxTextFieldMetadata } from '../../packages/ui5-vue/src/ui5ComboBoxTextField'

afterEach(() => vi.useRealTimers())

describe('sap.m.ComboBoxBase metadata', () => {
  it('inherits ComboBoxTextField and remains abstract', () => {
    expect(ui5ComboBoxBaseMetadata.getParent()).toBe(ui5ComboBoxTextFieldMetadata)
    expect(ui5ComboBoxBaseMetadata.getName()).toBe('sap.m.ComboBoxBase')
    expect(ui5ComboBoxBaseMetadata.isA('sap.m.ComboBoxTextField')).toBe(true)
    expect(ui5ComboBoxBaseMetadata.isA('sap.m.InputBase')).toBe(true)
    expect(ui5ComboBoxBaseMetadata.isAbstract()).toBe(true)
    expect(ui5ComboBoxBaseMetadata.getDefaultAggregationName()).toBe('items')
  })

  it('matches the public and internal ComboBoxBase property metadata', () => {
    expect(ui5ComboBoxBaseMetadata.getProperties()).toMatchObject({
      showSecondaryValues: { type: 'boolean', defaultValue: false, group: 'Misc', since: '1.60' },
      showClearIcon: { type: 'boolean', defaultValue: false, since: '1.96' },
      maxPickerHeight: { type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension', since: '1.150' },
    })
    expect(ui5ComboBoxBaseMetadata.getPropertyDefaults()).toMatchObject({
      showSecondaryValues: false,
      showClearIcon: false,
      maxPickerHeight: '',
    })
    expect(ui5ComboBoxBaseMetadata.getAllPrivateProperties()).toMatchObject({
      open: { type: 'boolean', defaultValue: false, deprecatedSince: '1.110' },
      effectiveShowClearIcon: { type: 'boolean', defaultValue: false },
    })
  })

  it('defines bindable items, an internal picker, lazy-load event, and public methods', () => {
    expect(ui5ComboBoxBaseMetadata.getDefaultAggregation()).toMatchObject({
      type: 'sap.ui.core.Item',
      multiple: true,
      singularName: 'item',
      bindable: true,
    })
    expect(ui5ComboBoxBaseMetadata.getAllPrivateAggregations().picker).toMatchObject({
      type: 'sap.ui.core.PopupInterface',
      multiple: false,
    })
    expect(ui5ComboBoxBaseMetadata.getEvent('loadItems')).toMatchObject({ name: 'loadItems' })

    const methods = ui5ComboBoxBaseMetadata.getAllPublicMethods()
    for (const method of ['setFilterFunction', 'setValue', 'getItemAt', 'getFirstItem', 'getLastItem', 'getEnabledItems', 'getItemByKey', 'isOpen', 'close', 'showItems'])
      expect(methods).toContain(method)
    for (const method of ['getItems', 'addItem', 'insertItem', 'removeItem', 'removeAllItems', 'destroyItems', 'bindItems', 'unbindItems'])
      expect(methods).toContain(method)
    expect(ui5ComboBoxBaseMetadata.getProperty('maxWidth')).toEqual(ui5ComboBoxTextFieldMetadata.getProperty('maxWidth'))
  })
})

describe('sap.m.ComboBoxBase shared item behavior', () => {
  it('looks up items by index, key and enabled state using the live aggregation', () => {
    let items = [
      { key: 'A', text: 'Alpha' },
      { getKey: () => 'B', getText: () => 'Beta', getEnabled: () => false },
      { key: 'A', text: 'Duplicate' },
    ]
    const controller = createUi5ComboBoxBaseController({
      getItems: () => items,
      hasLoadItemsListeners: () => false,
      fireLoadItems: () => {},
    })

    expect(controller.getItemAt(1)).toBe(items[1])
    expect(controller.getItemAt(8)).toBeNull()
    expect(controller.getFirstItem()).toBe(items[0])
    expect(controller.getLastItem()).toBe(items[2])
    expect(controller.getItemByKey('A')).toBe(items[0])
    expect(controller.getEnabledItems()).toEqual([items[0], items[2]])
    expect(controller.getEnabledItems([items[1]])).toEqual([])

    items = [{ key: 'C', text: 'Changed' }]
    expect(controller.getFirstItem()).toBe(items[0])
  })

  it('stores and clears the custom item filter', () => {
    const controller = createUi5ComboBoxBaseController({
      getItems: () => [],
      hasLoadItemsListeners: () => false,
      fireLoadItems: () => {},
    })
    const filter = (value: string | undefined, item?: { text?: string }) => item?.text?.startsWith(value ?? '') ?? false
    const item = { text: 'Cedar' }

    expect(controller.matchesFilter('C', item)).toBe(true)
    controller.setFilterFunction(filter)
    expect(controller.getFilterFunction()).toBe(filter)
    expect(controller.matchesFilter('C', item)).toBe(true)
    expect(controller.matchesFilter('X', item)).toBe(false)
    controller.setFilterFunction('invalid' as unknown as typeof filter)
    expect(controller.getFilterFunction()).toBe(filter)
    controller.setFilterFunction(null)
    expect(controller.getFilterFunction()).toBeNull()
    expect(controller.matchesFilter('X', item)).toBe(true)
  })

  it('queues lazy-load callbacks once, coalesces pending input callbacks and preserves callback order', () => {
    const items: Array<{ key: string }> = []
    const callbackOrder: string[] = []
    let loadEventCount = 0
    const controller = createUi5ComboBoxBaseController({
      getItems: () => items,
      hasLoadItemsListeners: () => true,
      fireLoadItems: () => loadEventCount++,
    })

    controller.loadItems(() => callbackOrder.push('old input'), { name: 'input' })
    controller.loadItems(() => callbackOrder.push('latest input'), { name: 'input' })
    controller.loadItems(() => callbackOrder.push('open'), { name: 'open' })
    expect(loadEventCount).toBe(1)
    expect(callbackOrder).toEqual([])

    controller.onItemsLoaded()
    expect(callbackOrder).toEqual(['latest input', 'open'])

    items.push({ key: 'A' })
    controller.loadItems(() => callbackOrder.push('already loaded'))
    expect(callbackOrder).toEqual(['latest input', 'open', 'already loaded'])
  })

  it('preserves callbacks after a queued callback throws', () => {
    const callbackOrder: string[] = []
    const error = new Error('load callback failed')
    const controller = createUi5ComboBoxBaseController({
      getItems: () => [],
      hasLoadItemsListeners: () => true,
      fireLoadItems: () => {},
    })

    controller.loadItems(() => {
      callbackOrder.push('throws')
      throw error
    })
    controller.loadItems(() => callbackOrder.push('pending'))

    expect(() => controller.onItemsLoaded()).toThrow(error)
    expect(callbackOrder).toEqual(['throws'])
    controller.onItemsLoaded()
    expect(callbackOrder).toEqual(['throws', 'pending'])
  })

  it('drains callbacks queued reentrantly during callback processing in order', () => {
    const callbackOrder: string[] = []
    let loadEventCount = 0
    const controller = createUi5ComboBoxBaseController({
      getItems: () => [],
      hasLoadItemsListeners: () => true,
      fireLoadItems: () => loadEventCount++,
    })

    controller.loadItems(() => {
      callbackOrder.push('first')
      controller.loadItems(() => callbackOrder.push('reentrant'))
    })
    controller.loadItems(() => callbackOrder.push('second'))
    controller.onItemsLoaded()

    expect(loadEventCount).toBe(2)
    expect(callbackOrder).toEqual(['first', 'second', 'reentrant'])
  })

  it('shows a delayed busy indicator while lazy items load and restores the original state', () => {
    vi.useFakeTimers()
    let busy = false
    let busyIndicatorDelay = 1000
    const items: Array<{ key: string }> = []
    const callback = vi.fn()
    const controller = createUi5ComboBoxBaseController({
      getItems: () => items,
      hasLoadItemsListeners: () => true,
      fireLoadItems: () => {},
      getBusy: () => busy,
      setBusy: (value) => { busy = value },
      getBusyIndicatorDelay: () => busyIndicatorDelay,
      setBusyIndicatorDelay: (value) => { busyIndicatorDelay = value },
    })

    controller.loadItems(callback)
    vi.advanceTimersByTime(299)
    expect(busy).toBe(false)
    expect(busyIndicatorDelay).toBe(1000)
    vi.advanceTimersByTime(1)
    expect(busy).toBe(true)
    expect(busyIndicatorDelay).toBe(0)

    items.push({ key: 'loaded' })
    controller.onItemsLoaded()
    expect(busy).toBe(false)
    expect(busyIndicatorDelay).toBe(1000)
    expect(callback).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })

  it('does not show the busy indicator for typing loads and cancels delayed work on disposal', () => {
    vi.useFakeTimers()
    let busy = false
    let busyIndicatorDelay = 1000
    const controller = createUi5ComboBoxBaseController({
      getItems: () => [],
      hasLoadItemsListeners: () => true,
      fireLoadItems: () => {},
      getBusy: () => busy,
      setBusy: (value) => { busy = value },
      getBusyIndicatorDelay: () => busyIndicatorDelay,
      setBusyIndicatorDelay: (value) => { busyIndicatorDelay = value },
    })

    controller.loadItems(undefined, { name: 'input', busyIndicator: false })
    vi.advanceTimersByTime(500)
    expect(busy).toBe(false)
    expect(busyIndicatorDelay).toBe(1000)

    controller.loadItems(() => {})
    controller.cancelLoadItems()
    vi.advanceTimersByTime(500)
    expect(busy).toBe(false)
    expect(busyIndicatorDelay).toBe(1000)
    vi.useRealTimers()
  })

  it('shows all items with a temporary filter and restores the configured filter', () => {
    const item = { key: 'A', text: 'Alpha' }
    const applyShowItemsFilters = vi.fn()
    let pickerFilter: ((value?: string, candidate?: { key?: string, text?: string }) => boolean) | undefined
    const configuredFilter = (value?: string, candidate?: { text?: string }) => candidate?.text?.startsWith(value ?? '') ?? false
    const controller = createUi5ComboBoxBaseController({
      getItems: () => [item],
      hasLoadItemsListeners: () => false,
      fireLoadItems: () => {},
      applyShowItemsFilters,
      openPicker: (filter) => { pickerFilter = filter },
    })
    controller.setFilterFunction(configuredFilter)
    controller.showItems()

    expect(controller.getItemsShownWithFilter()).toBe(true)
    expect(applyShowItemsFilters).toHaveBeenCalledOnce()
    expect(pickerFilter?.('missing', item)).toBe(true)
    expect(controller.getFilterFunction()).toBe(configuredFilter)
    expect(controller.matchesFilter('A', item)).toBe(true)
    expect(controller.matchesFilter('X', item)).toBe(false)
  })

  it('waits for lazy items before showing and does nothing while disabled or read-only', () => {
    const items: Array<{ key: string }> = []
    const openPicker = vi.fn()
    let enabled = true
    let editable = true
    let loadEventCount = 0
    const controller = createUi5ComboBoxBaseController({
      getItems: () => items,
      hasLoadItemsListeners: () => true,
      fireLoadItems: () => loadEventCount++,
      isEnabled: () => enabled,
      isEditable: () => editable,
      openPicker,
    })

    enabled = false
    controller.showItems()
    enabled = true
    editable = false
    controller.showItems()
    editable = true
    expect(loadEventCount).toBe(0)

    controller.showItems()
    expect(loadEventCount).toBe(1)
    expect(openPicker).not.toHaveBeenCalled()
    items.push({ key: 'loaded' })
    controller.onItemsLoaded()
    expect(openPicker).toHaveBeenCalledOnce()
    expect(openPicker.mock.calls[0]?.[0]('x', items[0])).toBe(true)
  })
})
