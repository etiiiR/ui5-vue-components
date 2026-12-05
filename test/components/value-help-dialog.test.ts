import type { Ui5ValueHelpToken } from '../../packages/ui5-vue/src/ui5ValueHelpDialog'
import { createODataV2Model, createODataV4Model } from '@ui5-vue/odata'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5FilterBar from '../../packages/ui5-vue/src/Ui5FilterBar.vue'
import Ui5FilterGroupItem from '../../packages/ui5-vue/src/Ui5FilterGroupItem.vue'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import Ui5SearchField from '../../packages/ui5-vue/src/Ui5SearchField.vue'
import { ui5ValueHelpBooleanItems, ui5ValueHelpFormatValue, ui5ValueHelpItemText, ui5ValueHelpMaxLength, ui5ValueHelpOperations, ui5ValueHelpParseValue, ui5ValueHelpRangeLimits, ui5ValueHelpRangeText, ui5ValueHelpRangeTokenText, ui5ValueHelpShowsTokens, ui5ValueHelpTokensTitleKey, ui5ValueHelpValueControl } from '../../packages/ui5-vue/src/ui5ValueHelpDialog'
import Ui5ValueHelpDialog from '../../packages/ui5-vue/src/Ui5ValueHelpDialog.vue'

const rows = [
  { ProductId: 'HT-1000', Name: 'Notebook Basic 15' },
  { ProductId: 'HT-1001', Name: 'Notebook Basic 17' },
  { ProductId: 'HT-1002', Name: 'Notebook Basic 18' },
]
const columns = [{ property: 'ProductId', label: 'Product ID' }, { property: 'Name', label: 'Name' }]

async function mountDialog(props: Record<string, unknown> = {}) {
  const wrapper = mount(Ui5ValueHelpDialog, {
    props: { id: 'vhd', title: 'Product', itemKey: 'ProductId', descriptionKey: 'Name', rows, columns, open: true, ...props },
    attachTo: document.body,
  })
  await flushPromises()
  await new Promise(resolve => requestAnimationFrame(resolve))
  await flushPromises()
  return wrapper
}
const textOf = (id: string) => document.getElementById(id)?.textContent?.trim()
const tokenTexts = () => [...document.querySelectorAll('#vhd-selectedTokens .sapMTokenText')].map(token => token.textContent?.trim())

afterEach(() => {
  document.body.innerHTML = ''
})

describe('sap.ui.comp.valuehelpdialog.ValueHelpDialog helpers', () => {
  it('formats item and condition token texts like FormatUtil and P13nConditionPanel', () => {
    expect(ui5ValueHelpItemText('', 'HT-1000', 'Notebook')).toBe('Notebook (HT-1000)')
    expect(ui5ValueHelpItemText('idAndDescription', 'HT-1000', 'Notebook')).toBe('HT-1000 (Notebook)')
    expect(ui5ValueHelpItemText('descriptionOnly', 'HT-1000', 'Notebook')).toBe('Notebook')
    expect(ui5ValueHelpItemText('idOnly', 'HT-1000', 'Notebook')).toBe('HT-1000')
    expect(ui5ValueHelpItemText('', 'HT-1000', undefined)).toBe('HT-1000')
    expect(['EQ', 'BT', 'Contains', 'StartsWith', 'EndsWith', 'LT', 'LE', 'GT', 'GE', 'Empty'].map(operation => ui5ValueHelpRangeText(operation, 'a', 'b', false)))
      .toEqual(['=a', 'a...b', '*a*', 'a*', '*a', '<a', '<=a', '>a', '>=a', '<empty>'])
    expect(ui5ValueHelpRangeText('EQ', 'a', null, true)).toBe('!(=a)')
    expect(ui5ValueHelpRangeTokenText({ exclude: false, operation: 'EQ', keyField: 'Name', value1: 'x' }, [{ key: 'ProductId', label: 'Product ID' }, { key: 'Name', label: 'Name' }])).toBe('Name: =x')
    expect(ui5ValueHelpRangeTokenText({ exclude: false, operation: 'EQ', keyField: 'Name', value1: 'x' }, [{ key: 'Name', label: 'Name' }])).toBe('=x')
  })

  it('lists the condition operations per key field type and the token panel rules', () => {
    const string = ui5ValueHelpOperations('string')
    expect(string.include.map(entry => entry.key)).toEqual(['Contains', 'EQ', 'BT', 'StartsWith', 'EndsWith', 'LT', 'LE', 'GT', 'GE', 'Empty'])
    expect(string.exclude.map(entry => entry.key)).toEqual(['NotEQ', 'NotEmpty'])
    expect(ui5ValueHelpOperations('numeric').include.map(entry => entry.key)).toEqual(['EQ', 'BT', 'LT', 'LE', 'GT', 'GE'])
    expect(ui5ValueHelpOperations('boolean')).toMatchObject({ include: [{ key: 'EQ' }], exclude: [] })
    expect(ui5ValueHelpOperations('string', ['EQ'], ['EQ']).exclude).toEqual([{ key: 'NotEQ', operation: 'EQ', exclude: true }])
    expect(ui5ValueHelpTokensTitleKey(0, false, false)).toBe('VALUEHELPDLG_NONESELECTEDITEMS')
    expect(ui5ValueHelpTokensTitleKey(2, true, false)).toBe('VALUEHELPDLG_SELECTEDITEMS_CONDITIONS')
    expect(ui5ValueHelpTokensTitleKey(1, false, true)).toBe('VALUEHELPDLG_SELECTEDCONDITIONS')
    expect(ui5ValueHelpShowsTokens('-1', '-1', false)).toBe(true)
    expect(ui5ValueHelpShowsTokens('1', '0', false)).toBe(false)
    expect(ui5ValueHelpShowsTokens('-1', '-1', true)).toBe(false)
  })
})

describe('sap.ui.comp.valuehelpdialog.ValueHelpDialog', () => {
  it('renders the desktop structure: header title, table with title, token panel and OK / Cancel', async () => {
    const wrapper = await mountDialog({ tokens: [{ key: 'HT-1001', text: 'Notebook Basic 17 (HT-1001)' }] })
    const dialog = document.getElementById('vhd')!
    expect(dialog.classList).toContain('compValueHelpDialog')
    expect(dialog.classList).toContain('sapUiResponsivePadding--content')
    expect(document.querySelector('#vhd-header #vhd-title')?.tagName).toBe('H1')
    // Without ranges there are no tabs and the title is "Choose a value for Product".
    expect(document.getElementById('vhd-navigation')).toBeNull()
    expect(textOf('vhd-title')).toBe('Choose a value for Product')
    expect(document.querySelector('#vhd-containersWrapper > .compVHNavigationContainer')).not.toBeNull()
    expect(document.querySelector('#vhd-vbox.compVHContentContainer #vhd-mainLayout.mainLayout #vhd-table.compVHMainTable')).not.toBeNull()
    expect(textOf('vhd-table-title')).toBe('Items (3)')
    expect(textOf('vhd-tokenizerPanelToolbarTitle')).toBe('Selected Items (1)')
    expect(document.querySelector('#vhd-tokenizerGrid.compVHDBackground #vhd-selectedTokens.compVHTokensDiv')).not.toBeNull()
    expect(document.querySelector('#vhd-removeSelItems.compVHRemoveAllBtn')).not.toBeNull()
    expect(textOf('vhd-ok')).toBe('OK')
    expect(textOf('vhd-cancel')).toBe('Cancel')
    // The selected token selects its table row.
    expect(wrapper.findComponent(Ui5GridTable).vm.getSelectedIndices()).toEqual([1])
    wrapper.unmount()
  })

  it('keeps the first rendering height and switches the table to the Auto row mode', async () => {
    const wrapper = await mountDialog()
    expect(wrapper.findComponent(Ui5GridTable).props('rowMode')).toEqual({ type: 'Auto', minRowCount: 5 })
    wrapper.unmount()
    const conditionsOnly = await mountDialog({ supportRangesOnly: true, rangeKeyFields: [{ key: 'ProductId', label: 'Product ID' }] })
    expect(conditionsOnly.findComponent({ name: 'Ui5Dialog' }).props('contentHeight')).toBe('70%')
    conditionsOnly.unmount()
  })

  it('adds the selected rows as tokens and emits ok with the tokens', async () => {
    const wrapper = await mountDialog()
    const table = wrapper.findComponent(Ui5GridTable)
    table.vm.addSelectionInterval(0, 0)
    table.vm.addSelectionInterval(2, 2)
    await flushPromises()
    expect(tokenTexts()).toEqual(['Notebook Basic 15 (HT-1000)', 'Notebook Basic 18 (HT-1002)'])
    expect(textOf('vhd-tokenizerPanelToolbarTitle')).toBe('Selected Items (2)')
    expect(wrapper.emitted('selectionChange')?.length).toBeGreaterThan(0)
    document.getElementById('vhd-ok')!.click()
    await flushPromises()
    const tokens = wrapper.emitted('ok')![0]![0] as { tokens: Ui5ValueHelpToken[] }
    expect(tokens.tokens.map(token => token.key)).toEqual(['HT-1000', 'HT-1002'])
    expect(wrapper.emitted('update:tokens')![0]![0]).toEqual(tokens.tokens)
    expect(wrapper.emitted('update:open')!.at(-1)).toEqual([false])
    wrapper.unmount()
  })

  it('takes a single selection over right away and hides OK', async () => {
    const wrapper = await mountDialog({ supportMultiselect: false })
    expect(document.getElementById('vhd-tokenizerGrid')).toBeNull()
    expect(document.getElementById('vhd-ok')?.style.display === 'none' || !document.getElementById('vhd-ok')?.offsetParent || document.getElementById('vhd-ok')?.classList.contains('sapUiHidden') || !document.getElementById('vhd-ok')).toBe(true)
    wrapper.findComponent(Ui5GridTable).vm.setSelectedIndex(1)
    await flushPromises()
    expect((wrapper.emitted('ok')![0]![0] as { tokens: Ui5ValueHelpToken[] }).tokens).toEqual([{ key: 'HT-1001', text: 'Notebook Basic 17 (HT-1001)', tooltip: 'Notebook Basic 17 (HT-1001)' }])
    expect(wrapper.emitted('update:open')!.at(-1)).toEqual([false])
    wrapper.unmount()
  })

  it('removes tokens: the item row is deselected and Cancel keeps the tokens', async () => {
    const wrapper = await mountDialog({ tokens: [{ key: 'HT-1000', text: 'Notebook Basic 15 (HT-1000)' }, { key: 'HT-1002', text: 'Notebook Basic 18 (HT-1002)' }] })
    const table = wrapper.findComponent(Ui5GridTable)
    expect(table.vm.getSelectedIndices()).toEqual([0, 2])
    document.getElementById('vhd-removeSelItems')!.click()
    await flushPromises()
    expect(tokenTexts()).toEqual([])
    expect(table.vm.getSelectedIndices()).toEqual([])
    expect(wrapper.emitted('tokenRemove')![0]![0]).toEqual({ tokenKeys: ['HT-1000', 'HT-1002'], useDefault: true })
    document.getElementById('vhd-cancel')!.click()
    await flushPromises()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('update:tokens')).toBeUndefined()
    wrapper.unmount()
  })

  it('shows Search and Select / Define Conditions tabs and turns conditions into range tokens', async () => {
    const wrapper = await mountDialog({
      supportRanges: true,
      rangeKeyFields: [{ key: 'ProductId', label: 'Product ID', type: 'string' }],
      tokens: [{ key: 'range_0', text: '*Note*', range: { exclude: false, operation: 'Contains', keyField: 'ProductId', value1: 'Note', value2: null } }],
    })
    expect(textOf('vhd-title')).toBe('Product')
    expect(['vhd-itemstable', 'vhd-ranges'].map(tab => document.querySelector(`#${tab} .sapMITHTextContent`)?.textContent)).toEqual(['Search and Select ', 'Define Conditions (1)'])
    expect(document.getElementById('vhd-header')?.classList).toContain('compValueHelpDialogHeaderNoBoxShadow')
    expect(textOf('vhd-tokenizerPanelToolbarTitle')).toBe('Selected Items and Conditions (1)')
    expect(tokenTexts()).toEqual(['*Note*'])

    document.getElementById('vhd-ranges')!.click()
    await flushPromises()
    expect(document.querySelector('#vhd-filterPanel.sapMFilterPanel .sapUiSimpleForm .sapMConditionPanel .conditionRootGrid')).not.toBeNull()
    // One key field: the key field select is hidden; the existing condition is the only row.
    const conditionRows = document.querySelectorAll('.conditionRootGrid > div > .sapUiRespGrid')
    expect(conditionRows).toHaveLength(1)
    expect(conditionRows[0]!.querySelectorAll(':scope > .sapUiRespGridSpanInvisible')).toHaveLength(5)
    expect(conditionRows[0]!.querySelector<HTMLInputElement>('.sapMInput input')?.value).toBe('Note')
    expect(document.getElementById('vhd-conditions-addButton')?.textContent?.trim()).toBe('Add Condition')

    document.getElementById('vhd-conditions-addButton')!.click()
    await flushPromises()
    const value = document.querySelectorAll<HTMLInputElement>('.conditionRootGrid .sapMInput input')[1]!
    value.value = 'HT'
    value.dispatchEvent(new Event('input', { bubbles: true }))
    value.dispatchEvent(new Event('change', { bubbles: true }))
    await flushPromises()
    expect(tokenTexts()).toEqual(['*Note*', '*HT*'])
    expect(textOf('vhd-ranges')).toContain('Define Conditions (2)')

    document.getElementById('vhd-ok')!.click()
    await flushPromises()
    const okTokens = (wrapper.emitted('ok')![0]![0] as { tokens: Ui5ValueHelpToken[] }).tokens
    expect(okTokens.map(token => token.range)).toEqual([
      { exclude: false, operation: 'Contains', keyField: 'ProductId', value1: 'Note', value2: null },
      { exclude: false, operation: 'Contains', keyField: 'ProductId', value1: 'HT', value2: null },
    ])
    wrapper.unmount()
  })

  it('renders the conditions only dialog with the key field select and between values', async () => {
    const wrapper = await mountDialog({
      supportRangesOnly: true,
      rangeKeyFields: [{ key: 'ProductId', label: 'Product ID' }, { key: 'Name', label: 'Name' }],
      tokens: [{ key: 'range_0', text: 'Name: a...b', range: { exclude: false, operation: 'BT', keyField: 'Name', value1: 'a', value2: 'b' } }],
    })
    expect(textOf('vhd-title')).toBe('Set conditions for Product')
    expect(document.getElementById('vhd-navigation')).toBeNull()
    expect(textOf('vhd-tokenizerPanelToolbarTitle')).toBe('Conditions (1)')
    expect(tokenTexts()).toEqual(['Name: a...b'])
    const row = document.querySelector('.conditionRootGrid > div > .sapUiRespGrid')!
    expect(row.querySelector('.sapMSlt')).not.toBeNull()
    expect([...row.querySelectorAll<HTMLInputElement>('.sapMInput input')].map(input => input.placeholder)).toEqual(['from', 'to'])
    await nextTick()
    wrapper.unmount()
  })
  it('selects a new conditions-only column and uses its value type', async () => {
    const wrapper = await mountDialog({
      supportRangesOnly: true,
      rangeKeyFields: [{ key: 'ProductId', label: 'Product ID' }, { key: 'Flag', label: 'Flag', type: 'boolean' }],
    })
    try {
      const field = document.querySelector<HTMLElement>('.conditionRootGrid .sapMSlt[id$="-keyField"]')!
      field.click()
      await flushPromises()
      const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(element => element.textContent?.trim() === 'Flag')
      expect(option).toBeDefined()
      option!.click()
      await flushPromises()
      expect(field.textContent).toContain('Flag')
      expect(document.querySelector('.conditionRootGrid .sapMSlt[id$="-value1"]')?.classList.contains('sapMSlt')).toBe(true)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('uses the SAP tablet widths for conditions only and respects an explicit width', async () => {
    const ua = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)')
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(768)
    const height = vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(1024)
    const wrapper = await mountDialog({ supportRangesOnly: true })
    try {
      expect(document.getElementById('vhd')?.style.width).toBe('600px')
      width.mockReturnValue(1024)
      height.mockReturnValue(768)
      window.dispatchEvent(new Event('resize'))
      await flushPromises()
      expect(document.getElementById('vhd')?.style.width).toBe('920px')
      await wrapper.setProps({ contentWidth: '700px' })
      expect(document.getElementById('vhd')?.style.width).toBe('700px')
    }
    finally {
      wrapper.unmount()
      ua.mockRestore()
      width.mockRestore()
      height.mockRestore()
    }
  })
})

describe('ui5ValueHelpRangeLimits', () => {
  it('allows every kind without limits', () => {
    expect(ui5ValueHelpRangeLimits(5, 5, '-1', '-1')).toEqual({ includeAllowed: true, excludeAllowed: true, canAdd: true })
  })

  it('single-condition mode (1 include, 0 exclude) is full after one include condition', () => {
    expect(ui5ValueHelpRangeLimits(0, 0, '1', '0')).toEqual({ includeAllowed: true, excludeAllowed: false, canAdd: true })
    expect(ui5ValueHelpRangeLimits(1, 0, '1', '0')).toEqual({ includeAllowed: false, excludeAllowed: false, canAdd: false })
  })

  it('limits each kind on its own', () => {
    expect(ui5ValueHelpRangeLimits(2, 0, '2', '-1')).toEqual({ includeAllowed: false, excludeAllowed: true, canAdd: true })
    expect(ui5ValueHelpRangeLimits(2, 1, '2', '1').canAdd).toBe(false)
  })
})

/** Types a value into a value field and commits it (the Input change event). */
async function enter(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
  await flushPromises()
}
const valueInputs = () => [...document.querySelectorAll<HTMLInputElement>('.conditionRootGrid .sapMInput input')]
const warningWrappers = () => document.querySelectorAll('.conditionRootGrid .sapMInputBaseContentWrapperWarning')

describe('sap.ui.comp.valuehelpdialog.ValueHelpDialog condition types and validation', () => {
  it('parses, validates and formats values with the key field type (P13nConditionPanel._createKeyFieldTypeInstance)', () => {
    const numeric = { key: 'Price', type: 'numeric', precision: 5, scale: 2 }
    expect(ui5ValueHelpParseValue(numeric, '1234.5')).toEqual({ valid: true, value: 1234.5, text: '1,234.5' })
    expect(ui5ValueHelpParseValue(numeric, 'abc')).toEqual({ valid: false, message: 'Enter a valid number' })
    const numc = { key: 'Code', type: 'numc', maxLength: 6 }
    expect(ui5ValueHelpParseValue(numc, '0012')).toEqual({ valid: true, value: '000012', text: '12' })
    expect(ui5ValueHelpParseValue(numc, '12a')).toEqual({ valid: false, message: 'Enter only digits' })
    expect(ui5ValueHelpParseValue({ key: 'Name', type: 'string', maxLength: 3 }, 'abcd')).toEqual({ valid: false, message: 'Enter a value with no more than 3 characters' })
    expect(ui5ValueHelpParseValue({ key: 'Date', type: 'date' }, 'Nov 28, 2026')).toMatchObject({ valid: true, text: 'Nov 28, 2026' })
    expect(ui5ValueHelpParseValue({ key: 'Date', type: 'date' }, 'foo').valid).toBe(false)
    expect(ui5ValueHelpParseValue(numeric, '')).toEqual({ valid: true, value: '', text: '' })
    expect(ui5ValueHelpFormatValue(numeric, 1234.5)).toBe('1,234.5')
    expect(ui5ValueHelpFormatValue(numc, '000012')).toBe('12')
    expect(ui5ValueHelpBooleanItems({ key: 'Flag', type: 'boolean' })).toEqual([{ key: '0', text: '' }, { key: '1', text: 'No' }, { key: '2', text: 'Yes' }])
    expect(['string', 'numeric', 'numc', 'date', 'datetime', 'time', 'boolean'].map(type => ui5ValueHelpValueControl({ key: 'K', type })))
      .toEqual(['Input', 'Input', 'Input', 'DatePicker', 'DatePicker', 'TimePicker', 'Select'])
    expect(ui5ValueHelpMaxLength({ key: 'K', type: 'string', maxLength: '10' })).toBe(10)
    expect(ui5ValueHelpMaxLength({ key: 'K', type: 'numeric', maxLength: 10 })).toBe(0)
  })

  it('marks an invalid value with the Warning state, keeps it out of the tokens and formats valid values', async () => {
    const wrapper = await mountDialog({ supportRangesOnly: true, rangeKeyFields: [{ key: 'Price', label: 'Price', type: 'numeric' }] })
    expect(valueInputs()[0]!.placeholder).toBe('Value')
    await enter(valueInputs()[0]!, 'abc')
    expect(warningWrappers()).toHaveLength(1)
    expect(tokenTexts()).toEqual([])
    await enter(valueInputs()[0]!, '1234.5')
    expect(warningWrappers()).toHaveLength(0)
    expect(valueInputs()[0]!.value).toBe('1,234.5')
    expect(tokenTexts()).toEqual(['=1,234.5'])
    document.getElementById('vhd-ok')!.click()
    await flushPromises()
    expect((wrapper.emitted('ok')![0]![0] as { tokens: Ui5ValueHelpToken[] }).tokens[0]!.range).toEqual({ exclude: false, operation: 'EQ', keyField: 'Price', value1: 1234.5, value2: null })
    wrapper.unmount()
  })

  it('asks before OK with invalid conditions (VALUEHELPVALDLG_MESSAGE): Cancel stays, OK takes only the complete ones', async () => {
    const wrapper = await mountDialog({ supportRangesOnly: true, rangeKeyFields: [{ key: 'Price', label: 'Price', type: 'numeric' }] })
    await enter(valueInputs()[0]!, '5')
    document.getElementById('vhd-conditions-addButton')!.click()
    await flushPromises()
    await enter(valueInputs()[1]!, 'x')
    document.getElementById('vhd-ok')!.click()
    await flushPromises()
    const box = document.getElementById('vhd-validation')!
    expect(box.classList).toContain('sapMMessageBoxWarning')
    expect(box.textContent).toContain('Complete the missing values.')
    expect(wrapper.emitted('ok')).toBeUndefined()
    document.getElementById('vhd-validation-cancel')!.click()
    await flushPromises()
    expect(document.getElementById('vhd-validation')).toBeNull()
    expect(wrapper.emitted('ok')).toBeUndefined()
    document.getElementById('vhd-ok')!.click()
    await flushPromises()
    document.getElementById('vhd-validation-ok')!.click()
    await flushPromises()
    expect((wrapper.emitted('ok')![0]![0] as { tokens: Ui5ValueHelpToken[] }).tokens.map(token => token.text)).toEqual(['=5'])
    wrapper.unmount()
  })

  it('marks the empty value of a between condition and stays on the conditions when leaving them is cancelled', async () => {
    const wrapper = await mountDialog({
      supportRanges: true,
      rangeKeyFields: [{ key: 'ProductId', label: 'Product ID', type: 'string' }],
      tokens: [{ key: 'range_0', text: 'a...b', range: { exclude: false, operation: 'BT', keyField: 'ProductId', value1: 'a', value2: 'b' } }],
    })
    document.getElementById('vhd-ranges')!.click()
    await flushPromises()
    await enter(valueInputs()[1]!, '')
    expect(tokenTexts()).toEqual([])
    document.getElementById('vhd-itemstable')!.click()
    await flushPromises()
    expect(document.getElementById('vhd-validation')).not.toBeNull()
    expect(warningWrappers()).toHaveLength(1)
    document.getElementById('vhd-validation-cancel')!.click()
    await flushPromises()
    expect(document.querySelector('.conditionRootGrid')).not.toBeNull()
    expect(document.getElementById('vhd-ranges')?.getAttribute('aria-selected')).toBe('true')
    document.getElementById('vhd-itemstable')!.click()
    await flushPromises()
    document.getElementById('vhd-validation-ok')!.click()
    await flushPromises()
    expect(document.querySelector('.conditionRootGrid')).toBeNull()
    expect(document.getElementById('vhd-table')).not.toBeNull()
    wrapper.unmount()
  })

  it('uses a DatePicker, a TimePicker, a boolean Select and the maxLength per key field type', async () => {
    const wrapper = await mountDialog({
      supportRangesOnly: true,
      rangeKeyFields: [{ key: 'Date', label: 'Date', type: 'date' }, { key: 'Time', label: 'Time', type: 'time' }, { key: 'Flag', label: 'Flag', type: 'boolean' }, { key: 'Name', label: 'Name', type: 'string', maxLength: 4 }],
      tokens: [
        { key: 'range_0', text: 'Flag: =Yes', range: { exclude: false, operation: 'EQ', keyField: 'Flag', value1: true, value2: null } },
        { key: 'range_1', text: 'Name: =ab', range: { exclude: false, operation: 'EQ', keyField: 'Name', value1: 'ab', value2: null } },
        { key: 'range_2', text: 'Date', range: { exclude: false, operation: 'EQ', keyField: 'Date', value1: null, value2: null } },
        { key: 'range_3', text: 'Time', range: { exclude: false, operation: 'EQ', keyField: 'Time', value1: null, value2: null } },
      ],
    })
    const conditionRows = [...document.querySelectorAll('.conditionRootGrid > div > .sapUiRespGrid')]
    // The key field Select, then the boolean value Select.
    expect(conditionRows[0]!.querySelectorAll('.sapMSlt')[1]?.textContent).toContain('Yes')
    expect(conditionRows[1]!.querySelector<HTMLInputElement>('.sapMInput input')?.maxLength).toBe(4)
    expect(conditionRows[2]!.querySelector('.sapMDatePicker')).not.toBeNull()
    expect(conditionRows[3]!.querySelector('.sapMTimePicker')).not.toBeNull()
    expect(tokenTexts()).toEqual(['Flag: =Yes', 'Name: =ab'])
    wrapper.unmount()
  })
})

describe('sap.ui.comp.valuehelpdialog.ValueHelpDialog condition panel layout and accessibility', () => {
  it('uses the sap.ui.comp.p13n.P13nConditionPanel spans of several key fields and labels the remove buttons', async () => {
    const wrapper = await mountDialog({ supportRangesOnly: true, rangeKeyFields: [{ key: 'ProductId', label: 'Product ID' }, { key: 'Name', label: 'Name' }] })
    const spans = () => [...document.querySelector('.conditionRootGrid > div > .sapUiRespGrid')!.children].map(child => [...child.classList].filter(name => /^sapUiRespGridSpan[LMS]\d/.test(name)).join(' '))
    expect(spans()).toEqual([
      'sapUiRespGridSpanL1 sapUiRespGridSpanM1 sapUiRespGridSpanS1',
      'sapUiRespGridSpanL1 sapUiRespGridSpanM1 sapUiRespGridSpanS1',
      'sapUiRespGridSpanL3 sapUiRespGridSpanM5 sapUiRespGridSpanS10',
      'sapUiRespGridSpanL1 sapUiRespGridSpanM1 sapUiRespGridSpanS1',
      'sapUiRespGridSpanL3 sapUiRespGridSpanM6 sapUiRespGridSpanS10',
      'sapUiRespGridSpanL5 sapUiRespGridSpanM11 sapUiRespGridSpanS10',
      'sapUiRespGridSpanL1 sapUiRespGridSpanM10 sapUiRespGridSpanS10',
      'sapUiRespGridSpanL1 sapUiRespGridSpanM1 sapUiRespGridSpanS1',
      'sapUiRespGridSpanL3 sapUiRespGridSpanM3 sapUiRespGridSpanS3',
    ])
    const label = () => textOf('vhd-conditions-removeBtnInvisibleText')
    expect(label()).toBe('Remove undefined condition')
    expect(document.querySelector('button[id^="vhd-condition-"][id$="-remove"]')?.getAttribute('aria-labelledby')).toContain('vhd-conditions-removeBtnInvisibleText')
    await enter(valueInputs()[0]!, 'HT')
    expect(label()).toBe('Remove condition *HT*')
    wrapper.unmount()
  })
})

describe('sap.ui.comp.valuehelpdialog.ValueHelpDialog filterBar', () => {
  it('fills basicSearchText into the basic search, labels it and replaces the variant by the collective search', async () => {
    const wrapper = mount(Ui5ValueHelpDialog, {
      props: { id: 'vhd', title: 'Product', itemKey: 'ProductId', descriptionKey: 'Name', rows, columns, open: true, basicSearchText: 'Note' },
      slots: {
        filterBar: () => h(Ui5FilterBar, { id: 'fb', advancedMode: true, filterBarExpanded: false }, { basicSearch: () => h(Ui5SearchField, { id: 'sf' }) }),
      },
      attachTo: document.body,
    })
    await flushPromises()
    await new Promise(resolve => requestAnimationFrame(resolve))
    await flushPromises()
    expect(document.getElementById('fb')?.classList).toContain('compVHSearch')
    expect(document.getElementById('sf-I')?.getAttribute('value') ?? (document.getElementById('sf-I') as HTMLInputElement).value).toBe('Note')
    expect(document.getElementById('sf-I')?.getAttribute('aria-labelledby')).toBe('vhd-VHDTitleSearchField-invisibleText')
    expect(document.querySelector('#vhd-header #vhd-VHDTitleSearchField-invisibleText')?.textContent).toBe('Search for Product')
    expect(document.getElementById('sap-ui-invisible-vhd-selBox')).not.toBeNull()
    expect(document.getElementById('sap-ui-invisible-fb-variant')).toBeNull()
    // The filter bar flex item keeps its height (flex-shrink 1, SAPUI5 FlexItemData shrinkFactor default).
    expect(document.getElementById('fb')?.parentElement?.getAttribute('style')).toContain('flex: 0 1 auto')
    await wrapper.setProps({ basicSearchText: 'Flat' })
    await flushPromises()
    expect((document.getElementById('sf-I') as HTMLInputElement).value).toBe('Flat')
    wrapper.unmount()
  })
})

describe('sap.ui.comp.valuehelpdialog.ValueHelpDialog with an OData list binding', () => {
  const products = [
    { ProductId: 'HT-1000', Name: 'Notebook Basic 15' },
    { ProductId: 'HT-1001', Name: 'Notebook Basic 17' },
    { ProductId: 'HT-1002', Name: 'Notebook Basic 18' },
  ]
  function fetcher(protocol: '2.0' | '4.0') {
    return async () => protocol === '2.0'
      ? new Response(JSON.stringify({ d: { results: products.map(product => ({ ...product, __metadata: { uri: `https://example.test/odata/Products('${product.ProductId}')`, type: 'Demo.Product' } })), __count: String(products.length) } }), { headers: { 'content-type': 'application/json' } })
      : new Response(JSON.stringify({ 'value': products.map(product => ({ ...product, '@odata.id': `https://example.test/odata/Products('${product.ProductId}')` })), '@odata.count': products.length }), { headers: { 'content-type': 'application/json' } })
  }

  it.each(['2.0', '4.0'] as const)('selects the rows of the tokens after loading and turns the selected contexts into tokens (OData %s)', async (protocol) => {
    const model = protocol === '2.0'
      ? createODataV2Model({ serviceUrl: 'https://example.test/odata', csrfToken: 'test-token', useBatch: false, fetch: fetcher(protocol) })
      : createODataV4Model({ serviceUrl: 'https://example.test/odata', csrfToken: 'test-token', fetch: fetcher(protocol) })
    const binding = model.bindList('/Products', { $count: true })
    const wrapper = await mountDialog({ rows: null, binding, tokens: [{ key: 'HT-1001', text: 'Notebook Basic 17 (HT-1001)' }] })
    const table = wrapper.findComponent(Ui5GridTable)
    await vi.waitFor(() => expect(document.getElementById('vhd-table')?.textContent).toContain('Notebook Basic 18'))
    await vi.waitFor(() => expect(table.vm.getSelectedIndices()).toEqual([1]))
    expect(textOf('vhd-table-title')).toBe('Items (3)')
    table.vm.addSelectionInterval(2, 2)
    await flushPromises()
    expect(tokenTexts()).toEqual(['Notebook Basic 17 (HT-1001)', 'Notebook Basic 18 (HT-1002)'])
    const api = wrapper.vm as unknown as { update: () => void, getTable: () => { getSelectedIndices: () => number[] }, getTableAsync: () => Promise<{ getSelectedIndices: () => number[] }> }
    expect(api.getTable().getSelectedIndices()).toEqual([1, 2])
    expect((await api.getTableAsync()).getSelectedIndices()).toEqual([1, 2])
    // A deselection in the table removes the token; update() selects the rows of the remaining tokens again.
    table.vm.removeSelectionInterval(1, 1)
    await flushPromises()
    expect(tokenTexts()).toEqual(['Notebook Basic 18 (HT-1002)'])
    api.update()
    expect(table.vm.getSelectedIndices()).toEqual([2])
    wrapper.unmount()
  })
})

describe('sap.ui.comp.valuehelpdialog.ValueHelpDialog on a phone', () => {
  const phoneUserAgent = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
  function emulatePhone() {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(phoneUserAgent)
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Linux armv8l')
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true })
  }
  afterEach(() => {
    vi.restoreAllMocks()
    Reflect.deleteProperty(navigator, 'maxTouchPoints')
  })
  async function mountPhone(props: Record<string, unknown> = {}) {
    emulatePhone()
    const wrapper = mount(Ui5ValueHelpDialog, {
      props: { id: 'vhd', title: 'Product', itemKey: 'ProductId', descriptionKey: 'Name', rows, columns, open: true, supportRanges: true, rangeKeyFields: [{ key: 'ProductId', label: 'Product ID', type: 'string' }], tokens: [{ key: 'HT-1001', text: 'Notebook Basic 17 (HT-1001)' }], ...props },
      slots: {
        filterBar: () => h(Ui5FilterBar, { id: 'fb', advancedMode: true, filterBarExpanded: false, onSearch: () => {} }, {
          basicSearch: () => h(Ui5SearchField, { id: 'sf' }),
          default: () => [h(Ui5FilterGroupItem, { groupName: '__$INTERNAL$', name: 'Name', label: 'Name', visibleInFilterBar: true }, { default: () => h(Ui5Input, { id: 'fbName' }) })],
        }),
      },
      attachTo: document.body,
    })
    await flushPromises()
    return wrapper
  }
  const press = async (id: string) => {
    document.getElementById(id)!.click()
    await flushPromises()
  }
  const invisible = (id: string) => document.getElementById(`sap-ui-invisible-${id}`) !== null

  it('shows the main view: the navigation list, the tokens, OK and Cancel in a stretched dialog', async () => {
    const wrapper = await mountPhone()
    const dialog = document.getElementById('vhd')!
    expect(dialog.classList).toContain('sapMDialogStretched')
    expect(document.querySelector('#vhd .sapMDialogResizeHandle')).toBeNull()
    expect(textOf('vhd-title')).toBe('Product')
    expect(document.getElementById('vhd-navigation--header')).toBeNull()
    expect([...document.querySelectorAll('#vhd-navigation li')].map(item => item.id)).toEqual(['vhd-itemstable', 'vhd-ranges'])
    expect(textOf('vhd-itemstable')).toContain('Search and Select (1)')
    expect(textOf('vhd-ranges')).toContain('Define Conditions')
    expect(invisible('vhd-back')).toBe(true)
    expect(invisible('fb')).toBe(true)
    expect(invisible('vhd-selBox')).toBe(true)
    expect(invisible('vhd-advancedSearchLink')).toBe(true)
    expect(invisible('vhd-table')).toBe(true)
    expect(tokenTexts()).toEqual(['Notebook Basic 17 (HT-1001)'])
    expect(invisible('vhd-go')).toBe(true)
    expect(invisible('vhd-clear')).toBe(true)
    expect(document.getElementById('vhd-ok')?.tagName).toBe('BUTTON')
    wrapper.unmount()
  })

  it('navigates to the list view (filter bar, sap.m.Table, Filters link), the search view and back', async () => {
    const wrapper = await mountPhone()
    await press('vhd-itemstable')
    expect(textOf('vhd-title')).toBe('Search and Select (1)')
    expect(document.getElementById('vhd-back')?.tagName).toBe('BUTTON')
    expect(document.getElementById('fb')?.classList).toContain('compVHSearch')
    expect(document.querySelector('#sf .sapMSFS')).not.toBeNull()
    expect(document.getElementById('fb-btnGo')).toBeNull()
    expect(document.querySelector('#vhd-table.sapMListTblCnt.compValueHelpSmallMarginTop .sapMListModeMultiSelect')).not.toBeNull()
    expect(document.querySelector('#vhd-table .sapMTableClearAll')).not.toBeNull()
    expect(textOf('vhd-advancedSearchLink')).toBe('Filters')
    expect(invisible('vhd-tokenizerGrid')).toBe(true)
    // The selected token selects its row; selecting another row adds a token.
    expect(document.querySelectorAll('#vhd-table tbody .sapMLIBSelected')).toHaveLength(1)
    document.querySelectorAll<HTMLElement>('#vhd-table tbody .sapMListTblSelCol .sapMCbBg')[0]!.click()
    await flushPromises()
    await press('vhd-advancedSearchLink')
    expect(textOf('vhd-title')).toBe('Filters')
    expect(invisible('vhd-table')).toBe(true)
    expect(textOf('vhd-go')).toBe('Go')
    expect(invisible('vhd-ok')).toBe(true)
    await press('vhd-go')
    expect(textOf('vhd-title')).toBe('Search and Select (2)')
    await press('vhd-back')
    expect(textOf('vhd-title')).toBe('Product')
    expect(tokenTexts()).toEqual(['Notebook Basic 17 (HT-1001)', 'Notebook Basic 15 (HT-1000)'])
    wrapper.unmount()
  })

  it('skips the main view without conditions and takes a single selection over right away', async () => {
    const wrapper = await mountPhone({ supportRanges: false, supportMultiselect: false, tokens: [] })
    expect(document.getElementById('vhd-title')?.textContent).toBe('Search and Select ')
    expect(invisible('vhd-back')).toBe(true)
    expect(invisible('vhd-ok')).toBe(true)
    expect(document.querySelector('#vhd-table .sapMListModeSingleSelectLeft')).not.toBeNull()
    document.querySelectorAll<HTMLElement>('#vhd-table tbody .sapMListTblSelCol .sapMRbB')[2]?.click()
    await flushPromises()
    expect((wrapper.emitted('ok')![0]![0] as { tokens: Ui5ValueHelpToken[] }).tokens.map(token => token.key)).toEqual(['HT-1002'])
    wrapper.unmount()
  })

  it('shows the conditions on their own page', async () => {
    const wrapper = await mountPhone()
    await press('vhd-ranges')
    expect(document.getElementById('vhd-title')?.textContent).toBe('Define Conditions ')
    expect(document.querySelector('#vhd-filterPanel .conditionRootGrid')).not.toBeNull()
    expect(invisible('fb')).toBe(true)
    await press('vhd-back')
    expect(document.querySelector('#vhd-filterPanel')).toBeNull()
    wrapper.unmount()
  })
})
