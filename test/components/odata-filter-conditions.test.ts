import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterCondition } from '@ui5-vue/odata/filterConditions'
import { buildFilterConditions, filterConditionOptions, formatFilterConditionToken, matchesFilterConditions, parseFilterConditionText, validateFilterConditions } from '@ui5-vue/odata/filterConditions'
import { serializeODataFilterInput } from '@ui5-vue/odata/model'
import { ui5FilterConditionsLocaleMessages, ui5FilterConditionsMessages } from '@ui5-vue/odata/ui5FilterConditionsMessages'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5FilterConditionsDialog from '../../packages/ui5-vue/src/internal/Ui5FilterConditionsDialog.vue'
import Ui5ComboBox from '../../packages/ui5-vue/src/Ui5ComboBox.vue'
import Ui5MacroFilterBar from '../../packages/ui5-vue/src/Ui5MacroFilterBar.vue'
import { sameTableSettings } from '../../packages/ui5-vue/src/ui5ODataTableVariants'
import { useODataTableSettings } from '../../packages/ui5-vue/src/useODataTableSettings'
import { consumerLocales } from '../fixtures/consumerLocales'
import { withDocumentLanguage } from '../helpers/messageBundleChecks'

const count: ODataControlDescriptor = { key: 'Count', path: 'Count', label: 'Count', edmType: 'Edm.Int32' }
const name: ODataControlDescriptor = { key: 'Name', path: 'Name', label: 'Name', edmType: 'Edm.String' }
const active: ODataControlDescriptor = { key: 'Active', path: 'Active', label: 'Active', edmType: 'Edm.Boolean' }

describe('oData filter conditions', () => {
  it.each(['SingleValue', 'MultiValue', 'MultiRange'] as const)('uses backend value help and stages %s selections by key', async (filterExpression) => {
    const field = { ...name, filterExpression, valueList: {
      CollectionPath: 'Categories',
      Parameters: [
        { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: 'Name', ValueListProperty: 'Id' },
        { $Type: 'Common.ValueListParameterIn', LocalDataProperty: 'Region', ValueListProperty: 'RegionId' },
        { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'Label' },
      ],
    } }
    const region = { ...count, key: 'Region', path: 'Region', label: 'Region', filterExpression: 'SingleValue' } as const
    const requests: URL[] = []
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata/',
      fetch: async (resource) => {
        const url = new URL(String(resource))
        requests.push(url)
        if (url.searchParams.has('$skiptoken'))
          return Response.json({ value: [{ Id: 'news', Label: 'News Desk' }] })
        const value = url.searchParams.get('$filter')?.includes('contains') ? [{ Id: 'web', Label: 'Web Store' }] : [{ Id: 'print', Label: 'Print Media' }]
        const nextLink = filterExpression === 'MultiRange' && value[0]?.Id === 'print' ? '?$skiptoken=second' : undefined
        return Response.json({ 'value': value, '@odata.nextLink': nextLink })
      },
    })
    const fields = [field, region]
    const settings = useODataTableSettings(fields)
    const wrapper = mount(Ui5MacroFilterBar, { attachTo: document.body, props: { fields, model, settings } })
    const button = (text: string) => [...document.body.querySelectorAll('button')].find(button => button.textContent?.trim() === text)!
    const input = (label: string, value: string) => {
      const field = document.body.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!
      field.value = value
      field.dispatchEvent(new Event('input', { bubbles: true }))
      field.dispatchEvent(new Event('change', { bubbles: true }))
    }
    const tab = (label: string) => [...document.body.querySelectorAll<HTMLElement>('[role="tab"]')].find(tab => tab.textContent?.trim() === label)!
    const select = (text: string) => {
      const row = [...document.body.querySelectorAll<HTMLElement>('.sapMSelectListItemBase, .sapMLIB')].find(row => row.textContent?.includes(text))!
      row.click()
    }
    try {
      await flushPromises()
      await wrapper.get('input[aria-label="Region"]').setValue('7')
      await wrapper.get('[aria-label="Show Value Help"]').trigger('click')
      await flushPromises()
      expect(document.body.textContent?.includes('Define Conditions')).toBe(filterExpression === 'MultiRange')
      expect(requests[0]?.pathname).toBe('/odata/Categories')
      expect(requests[0]?.searchParams.get('$select')).toBe('Id,Label')
      expect(requests[0]?.searchParams.get('$filter')).toBe('RegionId eq 7')
      if (filterExpression === 'MultiRange') {
        button('More').click()
        await flushPromises()
        expect(requests.at(-1)?.searchParams.get('$skiptoken')).toBe('second')
        expect(document.body.textContent).toContain('News Desk')
      }
      select('Print Media')
      await flushPromises()
      if (filterExpression === 'MultiRange') {
        tab('Define Conditions').click()
        await flushPromises()
        button('Add Condition').click()
        await flushPromises()
        wrapper.getComponent(Ui5FilterConditionsDialog).findAllComponents(Ui5ComboBox).at(-1)!.vm.$emit('update:selectedKey', 'BT')
        await flushPromises()
        input('Value 2', 'a')
        input('End value 2', 'z')
        tab('Search and Select').click()
        await flushPromises()
      }
      const search = document.body.querySelector<HTMLInputElement>('input[placeholder="Search"]')!
      search.value = 'Web'
      search.dispatchEvent(new Event('input', { bubbles: true }))
      search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      await flushPromises()
      expect(requests.at(-1)?.searchParams.get('$filter')).toContain('contains(Label,\'Web\')')
      expect(requests.at(-1)?.searchParams.get('$filter')).toContain('RegionId eq 7')
      select('Web Store')
      await flushPromises()
      button('OK').click()
      await flushPromises()
      expect(settings.filters.value).toEqual([])
      const tokens = wrapper.findAll('.sapMTokenText').map(token => token.text())
      expect(tokens).toEqual(filterExpression === 'SingleValue' ? ['Web Store'] : filterExpression === 'MultiValue' ? ['Print Media', 'Web Store'] : ['Print Media', 'a … z', 'Web Store'])
      button('Go').click()
      const filter = serializeODataFilterInput(settings.filters.value, '4.0')
      expect(filter).toContain('Name eq \'web\'')
      expect(filter?.includes('Name eq \'print\'')).toBe(filterExpression !== 'SingleValue')
      if (filterExpression === 'MultiRange')
        expect(filter).toContain('(Name ge \'a\' and Name le \'z\')')
      expect(filter).toContain('Region eq 7')
      expect(settings.getState().conditions?.Name?.at(-1)).toEqual({ operator: 'EQ', value: 'web', label: 'Web Store' })
      await flushPromises()
      await wrapper.get('[aria-label="Show Value Help"]').trigger('click')
      await flushPromises()
      select('Print Media')
      await flushPromises()
      button('Cancel').click()
      await flushPromises()
      expect(serializeODataFilterInput(settings.filters.value, '4.0')).toBe(filter)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('combines alternative includes with conjunctive exclusions and additional properties', () => {
    const settings = useODataTableSettings([count, name, active])
    settings.setFilters({ Active: 'false' }, {
      Count: [{ operator: 'BT', value: '3', endValue: '7' }, { operator: 'EQ', value: '17' }, { operator: 'EQ', value: '5', exclude: true }],
      Name: [{ operator: 'Contains', value: 'O\'Brien', exclude: true }],
    })
    expect(serializeODataFilterInput(settings.filters.value, '4.0')).toBe('(((Count ge 3 and Count le 7) or Count eq 17) and Count ne 5) and (not contains(Name,\'O\'\'Brien\')) and Active eq false')
    expect(serializeODataFilterInput(settings.filters.value, '2.0')).toContain('not substringof(\'O\'\'Brien\',Name)')
    expect([...settings.filteredPaths.value]).toEqual(['Count', 'Name', 'Active'])
    settings.filter(count, '42')
    expect(settings.filterConditions.value.Count).toBeUndefined()
    expect(serializeODataFilterInput(settings.filters.value, '4.0')).toContain('Count eq 42')
  })

  it('uses the supported operations for a restricted field and validates range literals', () => {
    const restricted = { ...name, filterExpression: 'SingleValue' } as const
    expect(filterConditionOptions(restricted)).toEqual({ operators: ['EQ'], multiple: false, exclude: false })
    expect(validateFilterConditions(restricted, [{ operator: 'Contains', value: 'Print' }])).toBe('This condition is unavailable for the field.')
    expect(validateFilterConditions(count, [{ operator: 'BT', value: '3', endValue: 'other' }])).toBe('Enter a valid number.')
    const restrictedSettings = useODataTableSettings([restricted])
    restrictedSettings.setFilters({ Name: 'Print' })
    expect(serializeODataFilterInput(restrictedSettings.filters.value, '4.0')).toBe('Name eq \'Print\'')
  })

  it('round-trips saved conditions and applies older string-only views', () => {
    const settings = useODataTableSettings([count])
    settings.setFilterConditions({ Count: [{ operator: 'GE', value: '3' }] })
    const state = settings.getState()
    settings.setFilterConditions({ Count: [{ operator: 'GE', value: '7' }] })
    expect(sameTableSettings(state, settings.getState())).toBe(false)
    settings.applyState(state)
    expect(serializeODataFilterInput(settings.filters.value, '4.0')).toBe('Count ge 3')
    settings.applyState({ columns: [], sorters: [], filters: { Count: '4' } })
    expect(settings.filterConditions.value).toEqual({})
    expect(serializeODataFilterInput(settings.filters.value, '4.0')).toBe('Count eq 4')
  })

  it('validates and stages a range in the filter bar until Go is pressed', async () => {
    const settings = useODataTableSettings([count])
    const wrapper = mount(Ui5MacroFilterBar, { attachTo: document.body, props: { fields: [count], settings } })
    const click = (label: string) => [...document.body.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.trim() === label)?.click()
    const enter = (label: string, value: string) => {
      const input = document.body.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
    }
    try {
      await flushPromises()
      await wrapper.get('[aria-label="Show Value Help"]').trigger('click')
      await flushPromises()
      wrapper.getComponent(Ui5FilterConditionsDialog).getComponent(Ui5ComboBox).vm.$emit('update:selectedKey', 'BT')
      await flushPromises()
      enter('Value 1', '3')
      enter('End value 1', 'incorrect')
      click('OK')
      await flushPromises()
      expect(document.body.textContent).toContain('Enter a valid number.')
      enter('End value 1', '7')
      click('OK')
      await flushPromises()
      expect(settings.filters.value).toEqual([])
      const token = wrapper.get('.sapMToken')
      expect(token.text()).toContain('3 … 7')
      click('Go')
      await flushPromises()
      expect(serializeODataFilterInput(settings.filters.value, '4.0')).toBe('(Count ge 3 and Count le 7)')
      expect(wrapper.emitted('conditionsChange')?.at(-1)).toEqual([{ Count: [{ operator: 'BT', value: '3', endValue: '7' }] }])
      await wrapper.get('.sapMToken [aria-label="Delete"]').trigger('click')
      expect(wrapper.find('.sapMToken').exists()).toBe(false)
      expect(settings.filters.value).toHaveLength(1)
      click('Go')
      await flushPromises()
      expect(settings.filters.value).toEqual([])
    }
    finally {
      wrapper.unmount()
    }
  })
  it('turns text into removable tokens on Enter, searches and applies multiple values with Go', async () => {
    const field = { key: 'Name', path: 'Name', label: 'Name', edmType: 'Edm.String' }
    const settings = useODataTableSettings([field])
    const wrapper = mount(Ui5MacroFilterBar, { props: { fields: [field], settings } })
    try {
      const input = wrapper.get<HTMLInputElement>('input[aria-label="Name"]')
      await input.setValue('Print')
      await input.trigger('keydown', { key: 'Enter' })
      expect(wrapper.get('.sapMToken').text()).toContain('*Print*')
      expect(input.element.value).toBe('')
      // Enter in a filter field also searches (sap.ui.mdc FilterBarBase#_handleFilterItemSubmit).
      expect(serializeODataFilterInput(settings.filters.value, '4.0')).toBe('contains(Name,\'Print\')')

      await input.setValue('Web')
      await wrapper.findAll('button').find(button => button.text() === 'Go')!.trigger('click')
      expect(wrapper.findAll('.sapMToken').map(token => token.text())).toEqual(expect.arrayContaining([expect.stringContaining('*Print*'), expect.stringContaining('*Web*')]))
      expect(serializeODataFilterInput(settings.filters.value, '4.0')).toBe('(contains(Name,\'Print\') or contains(Name,\'Web\'))')
    }
    finally {
      wrapper.unmount()
    }
  })
  it('adapts filter visibility while keeping active conditions and ignores hidden metadata fields', async () => {
    const optional = { key: 'Note', path: 'Note', label: 'Note', edmType: 'Edm.String' }
    const hidden = { key: 'Secret', path: 'Secret', label: 'Secret', hiddenFilter: true }
    const settings = useODataTableSettings([count, optional, hidden])
    settings.setFilters({ Count: '3' })
    const wrapper = mount(Ui5MacroFilterBar, { attachTo: document.body, props: {
      fields: [count],
      availableFields: [count, optional, hidden],
      settings,
      adaptFilters: true,
    } })
    const click = (label: string, selector = 'button') => [...document.body.querySelectorAll<HTMLElement>(selector)].find(element => element.textContent?.trim() === label)?.click()
    try {
      expect(wrapper.find('input[aria-label="Note"]').exists()).toBe(false)
      // FilterBar#_updateToolbarText: the count of the filters with a value (Count).
      click('Adapt Filters (1)')
      await flushPromises()
      const dialog = document.body.querySelector<HTMLElement>('[id$="-adapt-filters-dialog"]')!
      expect(dialog.textContent).toContain('Filter Values and Visibility')
      expect(dialog.textContent).not.toContain('Secret')
      // Hide Count (it keeps its value) and add Note through "Add Filter".
      document.body.querySelector<HTMLElement>('button[id$="-listView-visibility-Count"]')!.click()
      await flushPromises()
      wrapper.findComponent(Ui5ComboBox).vm.$emit('update:selectedKey', 'Note')
      await flushPromises()
      expect(document.body.querySelector('[id$="-listView-innerP13nList-list-item-Note"]')?.classList).toContain('sapMCLI')
      document.body.querySelector<HTMLElement>('[id$="-adapt-filters-dialog-confirmBtn"]')!.click()
      await flushPromises()
      expect(wrapper.find('input[aria-label="Note"]').exists()).toBe(true)
      expect(wrapper.find('input[aria-label="Count"]').exists()).toBe(false)
      expect(wrapper.text()).toContain('Adapt Filters (1)')
      expect(serializeODataFilterInput(settings.filters.value, '4.0')).toBe('Count eq 3')
      const adapted = settings.getState()
      settings.applyState({ columns: [], sorters: [], filters: {} })
      await flushPromises()
      expect(wrapper.find('input[aria-label="Count"]').exists()).toBe(true)
      settings.applyState(adapted)
      await flushPromises()
      expect(wrapper.find('input[aria-label="Note"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Adapt Filters (1)')
    }
    finally {
      wrapper.unmount()
    }
  })
})

describe('filter conditions dialog (sap.ui.mdc DefineConditionPanel 1.153)', () => {
  it('ships every condition label and localized validation for all app locales', () => {
    const appLocales = consumerLocales.map(language => language.toLowerCase())
    const bundles = { ...ui5FilterConditionsMessages, ...ui5FilterConditionsLocaleMessages }
    expect(Object.keys(bundles).sort()).toEqual(appLocales.sort())
    for (const [language, messages] of Object.entries(bundles)) {
      expect(Object.keys(messages)).toEqual(Object.keys(ui5FilterConditionsMessages.en))
      expect(Object.values(messages).every(label => label.trim())).toBe(true)
      expect(messages.defineConditionsTitle).toContain('{0}')
      expect(validateFilterConditions(count, [{ operator: 'EQ', value: '' }], language)).toBe(messages.errorEnterValue)
    }
  })

  it('localizes numeric and date validation while retaining the input format guidance', () => {
    expect(validateFilterConditions(count, [{ operator: 'EQ', value: 'invalid' }], 'pt-BR')).toBe('Insira um número válido.')
    const date = { ...count, edmType: 'Edm.Date' }
    expect(validateFilterConditions(date, [{ operator: 'EQ', value: '02-04-2026' }], 'ja')).toBe('日付を YYYY-MM-DD 形式で入力してください。')
  })

  it('switches an open dialog to Portuguese without changing the applied range', async () => {
    await withDocumentLanguage('en', async () => {
      const condition = { operator: 'BT', value: '3', endValue: '8' } as const
      const wrapper = mount(Ui5FilterConditionsDialog, { attachTo: document.body, props: { field: count, conditions: [condition], open: true } })
      try {
        await flushPromises()
        const dialog = document.body.querySelector('.ui5-filter-conditions-dialog')!
        expect(dialog.querySelector('.sapMTitle')?.textContent).toBe('Define Conditions: Count')
        document.documentElement.lang = 'pt-BR'
        await vi.waitFor(() => expect(dialog.querySelector('.sapMTitle')?.textContent).toBe('Definir condições: Count'))
        const operators = wrapper.getComponent(Ui5ComboBox).props('items')!.map(item => item.text)
        expect(operators).toContain('entre')
        expect(operators).toContain('não entre')
        expect([...dialog.querySelectorAll<HTMLInputElement>('.sapUiMdcDefineConditionGrid__values input')].map(input => input.value)).toEqual(['3', '8'])
        const confirm = [...dialog.querySelectorAll('button')].find(button => button.textContent?.trim() === 'OK')
        expect(confirm).toBeDefined()
        confirm?.click()
        await flushPromises()
        expect(wrapper.emitted('apply')?.[0]).toEqual([[condition]])
      }
      finally {
        wrapper.unmount()
      }
    })
  })

  it('opens Define Conditions with one empty row, Include / Exclude operators and the token panel', async () => {
    const wrapper = mount(Ui5FilterConditionsDialog, { attachTo: document.body, props: { field: count, conditions: [], open: true } })
    try {
      await flushPromises()
      const dialog = document.body.querySelector('.ui5-filter-conditions-dialog')!
      expect(dialog.querySelector('.sapMTitle')?.textContent).toBe('Define Conditions: Count')
      expect(dialog.querySelectorAll('.sapUiMdcDefineConditionGrid__operator')).toHaveLength(1)
      expect(dialog.querySelector<HTMLInputElement>('.sapUiMdcDefineConditionGrid__values input')?.placeholder).toBe('Value')
      expect(dialog.querySelector('.sapMdcTokenizerPanelHeader')?.textContent).toBe('No Conditions Entered')
      const operators = wrapper.getComponent(Ui5ComboBox).props('items')!.map(item => item.text)
      expect(operators).toEqual(['Include', 'equal to', 'between', 'less than', 'less than or equal to', 'greater than', 'greater than or equal to', 'Exclude', 'not equal to', 'not between', 'not less than', 'not less than or equal to', 'not greater than', 'not greater than or equal to'])

      const value = dialog.querySelector<HTMLInputElement>('.sapUiMdcDefineConditionGrid__values input')!
      value.value = '5'
      value.dispatchEvent(new Event('input', { bubbles: true }))
      await flushPromises()
      expect(dialog.querySelector('.sapMdcTokenizerPanelHeader')?.textContent).toBe('No Conditions Entered')
      value.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      await flushPromises()
      expect(document.body.querySelector('.ui5-filter-conditions-dialog')).not.toBeNull()
      expect(dialog.querySelector('.sapMdcTokenizerPanelHeader')?.textContent).toBe('Conditions (1)')
      wrapper.getComponent(Ui5ComboBox).vm.$emit('update:selectedKey', '!EQ')
      await flushPromises()
      expect(dialog.querySelector('.sapMdcTokenizerPanelHeader')?.textContent).toBe('Conditions (1)')
      expect([...dialog.querySelectorAll('.sapMTokenText')].map(token => token.textContent)).toEqual(['!=5'])
      ;[...dialog.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Add Condition')!.click()
      await flushPromises()
      expect(dialog.querySelectorAll('.sapUiMdcDefineConditionGrid__operator')).toHaveLength(2)
      ;[...dialog.querySelectorAll('button')].find(button => button.textContent?.trim() === 'OK')!.click()
      await flushPromises()
      expect(wrapper.emitted('apply')?.[0]).toEqual([[{ operator: 'EQ', value: '5', exclude: true }]])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('removes all conditions with the token panel button and shows an empty row again', async () => {
    const wrapper = mount(Ui5FilterConditionsDialog, { attachTo: document.body, props: { field: count, conditions: [{ operator: 'GE', value: '3' }, { operator: 'EQ', value: '9' }], open: true } })
    try {
      await flushPromises()
      const dialog = document.body.querySelector('.ui5-filter-conditions-dialog')!
      expect(dialog.querySelector('.sapMdcTokenizerPanelHeader')?.textContent).toBe('Conditions (2)')
      dialog.querySelector<HTMLButtonElement>('.sapUiMdcDefineConditionGrid__remove button')!.click()
      await flushPromises()
      expect(dialog.querySelector('.sapMdcTokenizerPanelHeader')?.textContent).toBe('Conditions (1)')
      expect(dialog.querySelectorAll('.sapUiMdcDefineConditionGrid__operator')).toHaveLength(1)
      dialog.querySelector<HTMLButtonElement>('.sapMdcTokenRemoveAll')!.click()
      await flushPromises()
      expect(dialog.querySelector('.sapMdcTokenizerPanelHeader')?.textContent).toBe('No Conditions Entered')
      expect(dialog.querySelectorAll('.sapUiMdcDefineConditionGrid__operator')).toHaveLength(1)
    }
    finally {
      wrapper.unmount()
    }
  })
})

describe('filter condition text and client-side matching', () => {
  const amount: ODataControlDescriptor = { key: 'Amount', path: 'Amount', label: 'Amount', edmType: 'Edm.Decimal' }
  const day: ODataControlDescriptor = { key: 'Day', path: 'Day', label: 'Day', edmType: 'Edm.Date' }
  const changed: ODataControlDescriptor = { key: 'Changed', path: 'Changed', label: 'Changed', edmType: 'Edm.DateTimeOffset' }
  const start: ODataControlDescriptor = { key: 'Start', path: 'Start', label: 'Start', edmType: 'Edm.TimeOfDay' }
  const required: ODataControlDescriptor = { ...count, facets: { nullable: false } }

  it.each([
    ['=5', { operator: 'EQ', value: '5' }],
    ['!=5', { operator: 'EQ', value: '5', exclude: true }],
    ['>5', { operator: 'GT', value: '5' }],
    ['>=5', { operator: 'GE', value: '5' }],
    ['≥5', { operator: 'GE', value: '5' }],
    ['<5', { operator: 'LT', value: '5' }],
    ['<=5', { operator: 'LE', value: '5' }],
    ['≤5', { operator: 'LE', value: '5' }],
    ['!>5', { operator: 'GT', value: '5', exclude: true }],
    ['1...5', { operator: 'BT', value: '1', endValue: '5' }],
    ['1 … 5', { operator: 'BT', value: '1', endValue: '5' }],
    ['1…5', { operator: 'BT', value: '1', endValue: '5' }],
    ['!1...5', { operator: 'BT', value: '1', endValue: '5', exclude: true }],
    ['<empty>', { operator: 'Empty', value: '' }],
    ['!<empty>', { operator: 'Empty', value: '', exclude: true }],
    [' = +7 ', { operator: 'EQ', value: '7' }],
    ['42', { operator: 'EQ', value: '42' }],
    ['!42', { operator: 'EQ', value: '42', exclude: true }],
  ] as const)('parses %s for a number field', (text, condition) => {
    expect(parseFilterConditionText(count, text)).toEqual({ condition })
  })

  it.each([
    ['*abc*', { operator: 'Contains', value: 'abc' }],
    ['abc*', { operator: 'StartsWith', value: 'abc' }],
    ['*abc', { operator: 'EndsWith', value: 'abc' }],
    ['!*abc*', { operator: 'Contains', value: 'abc', exclude: true }],
    ['!abc*', { operator: 'StartsWith', value: 'abc', exclude: true }],
    ['=A', { operator: 'EQ', value: 'A' }],
    ['!=x', { operator: 'EQ', value: 'x', exclude: true }],
    ['a...m', { operator: 'BT', value: 'a', endValue: 'm' }],
    ['abc', { operator: 'Contains', value: 'abc' }],
    ['=*abc*', { operator: 'EQ', value: '*abc*' }],
  ] as const)('parses %s for a string field', (text, condition) => {
    expect(parseFilterConditionText(name, text)).toEqual({ condition })
  })

  it('treats wildcards as literal values outside string fields and converts booleans', () => {
    expect(parseFilterConditionText(count, '*5*')).toEqual({ error: 'Enter a valid number.' })
    expect(parseFilterConditionText(active, 'TRUE')).toEqual({ condition: { operator: 'EQ', value: 'true' } })
    expect(parseFilterConditionText(active, 'maybe')).toEqual({ error: 'Enter true or false.' })
  })

  it('returns the localized validation message for invalid values', () => {
    expect(parseFilterConditionText(count, '>abc')).toEqual({ error: 'Enter a valid number.' })
    expect(parseFilterConditionText(count, '1...')).toEqual({ error: ui5FilterConditionsMessages.en.errorEnterValue })
    expect(parseFilterConditionText(count, '')).toEqual({ error: ui5FilterConditionsMessages.en.errorEnterValue })
    expect(parseFilterConditionText(count, '1...x')).toEqual({ error: 'Enter a valid number.' })
    expect(parseFilterConditionText(day, '=02-04-2026', 'ja')).toEqual({ error: '日付を YYYY-MM-DD 形式で入力してください。' })
    expect(parseFilterConditionText(count, '<empty>', 'pt-BR')).toEqual({ condition: { operator: 'Empty', value: '' } })
    expect(parseFilterConditionText(required, '<empty>').error).toBe('This condition is unavailable for the field.')
    expect(parseFilterConditionText({ ...name, filterExpression: 'SingleValue' }, '*abc*').error).toBe('This condition is unavailable for the field.')
  })

  it.each([
    [count, { operator: 'EQ', value: '5' }],
    [count, { operator: 'EQ', value: '5', exclude: true }],
    [count, { operator: 'GE', value: '5' }],
    [count, { operator: 'LE', value: '5', exclude: true }],
    [count, { operator: 'GT', value: '-5' }],
    [count, { operator: 'LT', value: '5' }],
    [count, { operator: 'BT', value: '1', endValue: '5' }],
    [count, { operator: 'BT', value: '1', endValue: '5', exclude: true }],
    [count, { operator: 'Empty', value: '' }],
    [count, { operator: 'Empty', value: '', exclude: true }],
    [amount, { operator: 'BT', value: '0.5', endValue: '2.25' }],
    [day, { operator: 'GE', value: '2026-01-31' }],
    [name, { operator: 'Contains', value: 'abc' }],
    [name, { operator: 'StartsWith', value: 'abc', exclude: true }],
    [name, { operator: 'EndsWith', value: 'abc' }],
    [name, { operator: 'Contains', value: 'abc', exclude: true }],
  ] satisfies [ODataControlDescriptor, ODataFilterCondition][])('round-trips token %# through the parser', (field, condition) => {
    expect(parseFilterConditionText(field, formatFilterConditionToken(condition))).toEqual({ condition })
  })

  it('formats, offers and builds the Empty operator', () => {
    expect(formatFilterConditionToken({ operator: 'Empty', value: '' })).toBe('<empty>')
    expect(formatFilterConditionToken({ operator: 'Empty', value: '', exclude: true })).toBe('!<empty>')
    expect(filterConditionOptions(count).operators).toContain('Empty')
    expect(filterConditionOptions({ ...name, facets: { nullable: true } }).operators.at(-1)).toBe('Empty')
    expect(filterConditionOptions(required).operators).not.toContain('Empty')
    expect(filterConditionOptions({ ...name, filterExpression: 'SearchExpression' }).operators).toEqual(['Contains', 'StartsWith', 'EndsWith'])
    expect(validateFilterConditions(count, [{ operator: 'Empty', value: '' }])).toBeUndefined()
    expect(serializeODataFilterInput(buildFilterConditions(count, [{ operator: 'Empty', value: '' }]), '4.0')).toBe('Count eq null')
    expect(serializeODataFilterInput(buildFilterConditions(count, [{ operator: 'Empty', value: '', exclude: true }]), '2.0')).toBe('(Count ne null)')
    expect(serializeODataFilterInput(buildFilterConditions(name, [{ operator: 'Empty', value: '' }, { operator: 'EQ', value: 'A' }]), '4.0')).toBe('(Name eq null or Name eq \'A\')')
  })

  it('keeps an Empty condition when the conditions dialog is confirmed', async () => {
    const wrapper = mount(Ui5FilterConditionsDialog, { attachTo: document.body, props: { field: count, conditions: [{ operator: 'Empty', value: '' }], open: true } })
    try {
      await flushPromises()
      const dialog = document.body.querySelector('.ui5-filter-conditions-dialog')!
      expect([...dialog.querySelectorAll('.sapMTokenText')].map(token => token.textContent)).toEqual(['<empty>'])
      expect(dialog.querySelector('.sapUiMdcDefineConditionGrid__values input')).toBeNull()
      ;[...dialog.querySelectorAll('button')].find(button => button.textContent?.trim() === 'OK')!.click()
      await flushPromises()
      expect(wrapper.emitted('apply')?.[0]).toEqual([[{ operator: 'Empty', value: '' }]])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('oRs includes, ANDs excludes per path and ANDs the paths', () => {
    const fields = [count, name]
    const conditions = {
      Count: [{ operator: 'BT', value: '1', endValue: '5' }, { operator: 'EQ', value: '10' }, { operator: 'EQ', value: '3', exclude: true }],
      Name: [{ operator: 'StartsWith', value: 'a', exclude: true }, { operator: 'Contains', value: 'z', exclude: true }],
    } satisfies Record<string, ODataFilterCondition[]>
    expect(matchesFilterConditions({ Count: 2, Name: 'Bob' }, fields, conditions)).toBe(true)
    expect(matchesFilterConditions({ Count: 10, Name: 'Bob' }, fields, conditions)).toBe(true)
    expect(matchesFilterConditions({ Count: 3, Name: 'Bob' }, fields, conditions)).toBe(false)
    expect(matchesFilterConditions({ Count: 7, Name: 'Bob' }, fields, conditions)).toBe(false)
    expect(matchesFilterConditions({ Count: 2, Name: 'Alice' }, fields, conditions)).toBe(false)
    expect(matchesFilterConditions({ Count: 2, Name: 'Liz' }, fields, conditions)).toBe(false)
    expect(matchesFilterConditions({ Count: 2, Name: 'Liz' }, fields, { Count: conditions.Count, Name: [] })).toBe(true)
    expect(matchesFilterConditions({ Count: 7 }, fields, {})).toBe(true)
  })

  it('compares numbers numerically, including numeric strings and decimals', () => {
    expect(matchesFilterConditions({ Count: 10 }, [count], { Count: [{ operator: 'GT', value: '9' }] })).toBe(true)
    expect(matchesFilterConditions({ Count: '10' }, [count], { Count: [{ operator: 'LT', value: '9' }] })).toBe(false)
    expect(matchesFilterConditions({ Amount: '2.50' }, [amount], { Amount: [{ operator: 'EQ', value: '2.5' }] })).toBe(true)
    expect(matchesFilterConditions({ Amount: 2.5 }, [amount], { Amount: [{ operator: 'BT', value: '0.5', endValue: '2.25' }] })).toBe(false)
    expect(matchesFilterConditions({ Count: 'n/a' }, [count], { Count: [{ operator: 'GE', value: '0' }] })).toBe(false)
  })

  it('compares dates, date-times and times of day from ISO strings, Date objects and V2 values', () => {
    const onOrAfter = { Day: [{ operator: 'GE', value: '2026-02-01' }] } satisfies Record<string, ODataFilterCondition[]>
    expect(matchesFilterConditions({ Day: '2026-02-01' }, [day], onOrAfter)).toBe(true)
    expect(matchesFilterConditions({ Day: new Date('2026-01-31T00:00:00Z') }, [day], onOrAfter)).toBe(false)
    expect(matchesFilterConditions({ Day: new Date('2026-02-01T00:00:00Z') }, [day], { Day: [{ operator: 'EQ', value: '2026-02-01' }] })).toBe(true)
    const range = { Changed: [{ operator: 'BT', value: '2026-02-01T08:00:00Z', endValue: '2026-02-01T10:00:00+01:00' }] } satisfies Record<string, ODataFilterCondition[]>
    expect(matchesFilterConditions({ Changed: '2026-02-01T08:30:00.000Z' }, [changed], range)).toBe(true)
    expect(matchesFilterConditions({ Changed: new Date('2026-02-01T09:30:00Z') }, [changed], range)).toBe(false)
    expect(matchesFilterConditions({ Start: '09:30:00' }, [start], { Start: [{ operator: 'LT', value: '10:00' }] })).toBe(true)
    expect(matchesFilterConditions({ Start: { ms: 37_800_000, __edmType: 'Edm.Time' } }, [start], { Start: [{ operator: 'EQ', value: 'PT10H30M' }] })).toBe(true)
    expect(matchesFilterConditions({ Start: '11:00:00.5' }, [start], { Start: [{ operator: 'LE', value: '11:00:00' }] })).toBe(false)
  })

  it('compares booleans and strings case-insensitively', () => {
    expect(matchesFilterConditions({ Active: true }, [active], { Active: [{ operator: 'EQ', value: 'true' }] })).toBe(true)
    expect(matchesFilterConditions({ Active: 'FALSE' }, [active], { Active: [{ operator: 'EQ', value: 'true' }] })).toBe(false)
    expect(matchesFilterConditions({ Active: false }, [active], { Active: [{ operator: 'EQ', value: 'true', exclude: true }] })).toBe(true)
    expect(matchesFilterConditions({ Name: 'Alpha' }, [name], { Name: [{ operator: 'EQ', value: 'ALPHA' }] })).toBe(true)
    expect(matchesFilterConditions({ Name: 'Alpha' }, [name], { Name: [{ operator: 'BT', value: 'a', endValue: 'B' }] })).toBe(true)
    expect(matchesFilterConditions({ Name: 'Alpha' }, [name], { Name: [{ operator: 'EndsWith', value: 'PHA' }] })).toBe(true)
    expect(matchesFilterConditions({ Name: 'Alpha' }, [name], { Name: [{ operator: 'Contains', value: 'lp', exclude: true }] })).toBe(false)
    expect(matchesFilterConditions({ Order: { Customer: 'ACME' } }, [], { 'Order/Customer': [{ operator: 'StartsWith', value: 'ac' }] })).toBe(true)
  })

  it('treats null, undefined and an empty string as Empty', () => {
    const empty = { Name: [{ operator: 'Empty', value: '' }] } satisfies Record<string, ODataFilterCondition[]>
    const notEmpty = { Name: [{ operator: 'Empty', value: '', exclude: true }] } satisfies Record<string, ODataFilterCondition[]>
    for (const value of [null, undefined, ''])
      expect([matchesFilterConditions({ Name: value }, [name], empty), matchesFilterConditions({ Name: value }, [name], notEmpty)]).toEqual([true, false])
    expect(matchesFilterConditions({}, [name], empty)).toBe(true)
    expect([matchesFilterConditions({ Name: 'x' }, [name], empty), matchesFilterConditions({ Name: 'x' }, [name], notEmpty)]).toEqual([false, true])
    expect(matchesFilterConditions({ Count: 0 }, [count], { Count: [{ operator: 'Empty', value: '' }] })).toBe(false)
    expect(matchesFilterConditions({ Count: null }, [count], { Count: [{ operator: 'GE', value: '0' }] })).toBe(false)
    expect(matchesFilterConditions({ Count: null }, [count], { Count: [{ operator: 'EQ', value: '0', exclude: true }] })).toBe(true)
  })
})
