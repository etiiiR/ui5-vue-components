import type { JsonPropertyBinding } from '@ui5-vue/core/models/jsonModel'
import type { VueWrapper } from '@vue/test-utils'
import type { ComputedRef } from 'vue'
import type { Ui5InputBasePublicApi } from '../../packages/ui5-vue/src/ui5InputBase'
import { createJsonDateTimeType, createJsonDateType, createJsonTimeType } from '@ui5-vue/core/models/jsonDateTypes'
import {
  createJsonModel,
  provideJsonModel,
  useJsonListBinding,
  useJsonModel,
  useJsonProperty,
  useJsonPropertyBinding,
  useJsonTreeBinding,
} from '@ui5-vue/core/models/jsonModel'
import { createJsonFloatType, createJsonIntegerType } from '@ui5-vue/core/models/jsonNumberTypes'
import { createJsonBooleanType, createJsonStringType, JsonSimpleTypeError } from '@ui5-vue/core/models/jsonSimpleTypes'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, effectScope, h, nextTick, shallowRef } from 'vue'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import Ui5InputBase from '../../packages/ui5-vue/src/Ui5InputBase.vue'
import Ui5TableColumn from '../../packages/ui5-vue/src/Ui5TableColumn.vue'

describe('vue JSON model', () => {
  let wrappers: VueWrapper[] = []

  afterEach(() => {
    wrappers.forEach(wrapper => wrapper.unmount())
    wrappers = []
    vi.unstubAllGlobals()
  })

  it('imports and exports JSON while preserving data and firing parse errors', () => {
    const model = createJsonModel({ Settings: { density: 'cozy' }, Products: [{ Name: 'Keyboard' }] })
    const parseErrors: Array<{ url?: string, errorCode?: number, getSource: () => unknown }> = []
    const onParseError = (event: typeof parseErrors[number]) => parseErrors.push(event)
    model.attachParseError(onParseError)

    model.setJSON('{"Settings":{"density":"compact"}}', true)
    expect(model.getData()).toEqual({ Settings: { density: 'compact' }, Products: [{ Name: 'Keyboard' }] })
    expect(JSON.parse(model.getJSON())).toEqual(model.getData())

    const beforeInvalidImport = model.getData()
    model.setJSON('{invalid JSON')
    expect(model.getData()).toBe(beforeInvalidImport)
    expect(parseErrors).toHaveLength(1)
    expect(parseErrors[0]).toMatchObject({ url: '', errorCode: -1 })
    expect(parseErrors[0].getSource()).toBe(model)

    model.detachParseError(onParseError)
    model.setJSON('{still invalid')
    expect(parseErrors).toHaveLength(1)
  })

  it('loads JSON with SAP-style query parameters, request events, and cache control', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"Products":[{"Name":"Keyboard"}]}'))
    vi.stubGlobal('fetch', fetchMock)
    const model = createJsonModel({ Products: [] as Array<{ Name: string }> })
    const events: string[] = []
    let completedParameters: Record<string, unknown> | undefined
    model.attachRequestSent(() => events.push('sent'))
    model.attachRequestCompleted((event) => {
      events.push('completed')
      completedParameters = event.getParameters()
    })

    const result = await model.loadData(
      'https://service.test/products?active=true',
      { $top: 2, query: 'black & blue' },
      true,
      'GET',
      false,
      false,
      { 'x-client': 'vue' },
    )

    expect(result).toEqual({ Products: [{ Name: 'Keyboard' }] })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://service.test/products?active=true&%24top=2&query=black+%26+blue',
      expect.objectContaining({ method: 'GET', cache: 'no-store' }),
    )
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get('x-client')).toBe('vue')
    expect(model.getProperty('/Products/0/Name')).toBe('Keyboard')
    expect(events).toEqual(['sent', 'completed'])
    expect(completedParameters).toMatchObject({ url: 'https://service.test/products?active=true', type: 'GET', success: true })
  })

  it('posts form parameters and merges the loaded object into current JSON data', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"Products":[{"Name":"Mouse"}]}'))
    vi.stubGlobal('fetch', fetchMock)
    const model = createJsonModel({ Settings: { density: 'compact' }, Products: [] as Array<{ Name: string }> })

    await model.loadData('/api/search', { query: 'black & blue', page: 2 }, true, 'POST', true)

    const [, request] = fetchMock.mock.calls[0]
    expect(request?.method).toBe('POST')
    expect(request?.body).toBe('query=black+%26+blue&page=2')
    expect(new Headers(request?.headers).get('content-type')).toBe('application/x-www-form-urlencoded; charset=UTF-8')
    expect(model.getData()).toEqual({ Settings: { density: 'compact' }, Products: [{ Name: 'Mouse' }] })
  })

  it('starts requests immediately but imports responses in call order and tracks them with dataLoaded', async () => {
    let resolveFirst!: (response: Response) => void
    let resolveSecond!: (response: Response) => void
    const firstResponse = new Promise<Response>(resolve => resolveFirst = resolve)
    const secondResponse = new Promise<Response>(resolve => resolveSecond = resolve)
    const fetchMock = vi.fn((url: RequestInfo | URL) => String(url).endsWith('/first') ? firstResponse : secondResponse)
    vi.stubGlobal('fetch', fetchMock)
    const model = createJsonModel({ Version: 'initial' })

    const first = model.loadData('/first')
    const second = model.loadData('/second')
    const allLoaded = model.dataLoaded()
    await Promise.resolve()
    expect(fetchMock).toHaveBeenCalledTimes(2)

    resolveSecond(new Response('{"Version":"second"}'))
    await Promise.resolve()
    expect(model.getProperty('/Version')).toBe('initial')
    resolveFirst(new Response('{"Version":"first"}'))

    await Promise.all([first, second, allLoaded])
    expect(model.getProperty('/Version')).toBe('second')
  })

  it('rejects failed loads with response details while resolving dataLoaded and preserving model data', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"message":"unavailable"}', { status: 503, statusText: 'Service Unavailable' }))
    vi.stubGlobal('fetch', fetchMock)
    const model = createJsonModel({ Settings: { density: 'cozy' } })
    const completed: Array<{ success?: boolean, errorobject?: { statusCode: number, responseText: string } }> = []
    const failed: Array<{ statusCode?: number, responseText?: string }> = []
    model.attachRequestCompleted(event => completed.push(event))
    model.attachRequestFailed(event => failed.push(event))

    await expect(model.loadData('/api/data')).rejects.toMatchObject({
      name: 'JsonModelLoadError',
      statusCode: 503,
      statusText: 'Service Unavailable',
      responseText: '{"message":"unavailable"}',
    })
    await expect(model.dataLoaded()).resolves.toBeUndefined()

    expect(model.getData()).toEqual({ Settings: { density: 'cozy' } })
    expect(completed).toMatchObject([{ success: false, errorobject: { statusCode: 503 } }])
    expect(failed).toMatchObject([{ statusCode: 503, responseText: '{"message":"unavailable"}' }])
  })

  it('reads and writes SAP-style absolute and context-relative paths', () => {
    const model = createJsonModel({ Products: [{ Name: 'Keyboard' }] })
    const product = model.getContext('Products/0')

    expect(model.getProperty('/Products/0/Name')).toBe('Keyboard')
    expect(model.getProperty('Name', product)).toBe('Keyboard')
    expect(product.getObject()).toEqual({ Name: 'Keyboard' })
    expect(product.setProperty('Name', 'Mouse')).toBe(true)
    expect(model.getProperty('/Products/0/Name')).toBe('Mouse')
    expect(model.getProperty('Products/0/Name')).toBeUndefined()
    expect(model.setProperty('/Missing/Name', 'Invalid')).toBe(false)
  })

  it('updates two-way computed paths when values or root data change', () => {
    const model = createJsonModel<{ Settings: { Theme?: string, Density?: string } }>({ Settings: { Theme: 'sap_horizon' } })
    const theme = useJsonProperty(model, 'Theme', model.getContext('/Settings'))

    expect(theme.value).toBe('sap_horizon')
    theme.value = 'sap_fiori_3'
    expect(model.getProperty('/Settings/Theme')).toBe('sap_fiori_3')

    model.setData({ Settings: { Theme: 'sap_horizon_dark' } })
    expect(theme.value).toBe('sap_horizon_dark')
    model.setData({ Settings: { Density: 'compact' } }, true)
    expect(model.getData()).toEqual({ Settings: { Theme: 'sap_horizon_dark', Density: 'compact' } })
    expect(theme.value).toBe('sap_horizon_dark')
  })

  it('supports SAP default and per-property OneWay, TwoWay, and OneTime binding modes', () => {
    const model = createJsonModel({
      Settings: { Theme: 'light' },
      OtherSettings: { Theme: 'other' },
    })
    const settings = model.getContext('/Settings')
    expect(model.getDefaultBindingMode()).toBe('TwoWay')
    expect(model.isBindingModeSupported('TwoWay')).toBe(true)
    expect(model.isBindingModeSupported('Default')).toBe(false)

    const defaultBinding = model.bindProperty('Theme', settings)
    expect(defaultBinding.getBindingMode()).toBe('TwoWay')
    expect(defaultBinding.getResolvedPath()).toBe('/Settings/Theme')
    expect(defaultBinding.setValue('two-way')).toBe(true)
    expect(model.getProperty('/Settings/Theme')).toBe('two-way')

    expect(model.setDefaultBindingMode('OneWay')).toBe(model)
    expect(defaultBinding.getBindingMode()).toBe('TwoWay')
    const oneWayBinding = model.bindProperty('Theme', settings)
    const defaultModeBinding = model.bindProperty('/Settings/Theme', undefined, { mode: 'Default' })
    const reasons: Array<string | undefined> = []
    const onChange = (event: { reason?: string }) => reasons.push(event.reason)
    oneWayBinding.attachChange(onChange)
    expect(oneWayBinding.getBindingMode()).toBe('OneWay')
    expect(defaultModeBinding.getBindingMode()).toBe('OneWay')
    expect(oneWayBinding.setValue('direct binding API')).toBe(true)
    expect(model.getProperty('/Settings/Theme')).toBe('direct binding API')
    expect(oneWayBinding.setExternalValue('external binding API')).toBe(true)
    expect(model.getProperty('/Settings/Theme')).toBe('external binding API')
    oneWayBinding.value.value = 'ignored through Vue ref'
    expect(model.getProperty('/Settings/Theme')).toBe('external binding API')

    model.setProperty('/Settings/Theme', 'server update')
    expect(oneWayBinding.getValue()).toBe('server update')
    expect(reasons).toEqual(['Change', 'Change', 'Change'])
    oneWayBinding.setContext(model.getContext('/OtherSettings'))
    expect(oneWayBinding.getValue()).toBe('other')
    expect(reasons).toEqual(['Change', 'Change', 'Change', 'Context'])
    oneWayBinding.detachChange(onChange)
    model.setProperty('/OtherSettings/Theme', 'detached update')
    expect(reasons).toHaveLength(4)

    const oneTimeBinding = model.bindProperty('/Settings/Theme', undefined, { mode: 'OneTime' })
    expect(oneTimeBinding.getBindingMode()).toBe('OneTime')
    expect(oneTimeBinding.getValue()).toBe('server update')
    model.setProperty('/Settings/Theme', 'later update')
    expect(oneTimeBinding.getValue()).toBe('server update')
    expect(oneTimeBinding.setValue('direct one-time binding API')).toBe(true)
    expect(model.getProperty('/Settings/Theme')).toBe('direct one-time binding API')
    expect(oneTimeBinding.getValue()).toBe('direct one-time binding API')
    oneTimeBinding.value.value = 'ignored through one-time Vue ref'
    expect(model.getProperty('/Settings/Theme')).toBe('direct one-time binding API')

    const readOnlyTheme = useJsonProperty(model, 'Theme', settings, { mode: 'OneWay' })
    readOnlyTheme.value = 'ignored through Vue ref'
    expect(model.getProperty('/Settings/Theme')).toBe('direct one-time binding API')

    const relativeOneTime = model.bindProperty('Theme', settings, { mode: 'OneTime' })
    expect(relativeOneTime.getValue()).toBe('direct one-time binding API')
    relativeOneTime.setContext(model.getContext('/OtherSettings'))
    expect(relativeOneTime.getValue()).toBe('detached update')

    const explicitTwoWay = useJsonProperty(model, 'Theme', settings, { mode: 'TwoWay' })
    explicitTwoWay.value = 'explicit two-way'
    expect(model.getProperty('/Settings/Theme')).toBe('explicit two-way')
    oneWayBinding.destroy()
    oneTimeBinding.destroy()
    defaultModeBinding.destroy()
    relativeOneTime.destroy()
    defaultBinding.destroy()
  })

  it('matches deprecated OpenUI5 legacy syntax for context-free relative JSON paths', () => {
    const model = createJsonModel({
      teamMembers: [{ firstName: 'Peter' }, { firstName: 'Petra' }],
      profile: { name: 'Ada' },
    })

    expect(model.isLegacySyntax()).toBe(false)
    expect(model.getProperty('profile/name')).toBeUndefined()
    expect(model.setProperty('profile/name', 'Grace')).toBe(false)

    model.setLegacySyntax(true)
    expect(model.isLegacySyntax()).toBe(true)
    expect(model.getProperty('profile/name')).toBe('Ada')
    expect(model.setProperty('profile/name', 'Grace')).toBe(true)
    expect(model.getProperty('/profile/name')).toBe('Grace')
    const listBinding = model.bindList('teamMembers')
    const treeBinding = model.bindTree('teamMembers')
    expect(listBinding.getResolvedPath()).toBe('/teamMembers')
    expect(listBinding.getLength()).toBe(2)
    expect(treeBinding.getResolvedPath()).toBe('/teamMembers')

    const binding = model.bindProperty('profile/name')
    expect(binding.getResolvedPath()).toBe('/profile/name')
    expect(binding.getValue()).toBe('Grace')
    expect(binding.setValue('Lin')).toBe(true)
    expect(model.getProperty('/profile/name')).toBe('Lin')

    const context = model.getContext('/teamMembers/1')
    expect(model.getProperty('firstName', context)).toBe('Petra')
    expect(model.getProperty('/teamMembers/0/firstName', context)).toBe('Peter')
    expect(model.setProperty('firstName', 'Pat', context)).toBe(true)
    expect(model.getProperty('/teamMembers/1/firstName')).toBe('Pat')

    model.setLegacySyntax(false)
    expect(model.isLegacySyntax()).toBe(false)
    expect(model.getProperty('profile/name')).toBeUndefined()
    expect(model.setProperty('profile/name', 'No context')).toBe(false)
    binding.destroy()
    listBinding.destroy()
    treeBinding.destroy()
  })

  it('exposes inherited Model object and original-property accessors', () => {
    const model = createJsonModel({ Products: [{ Name: 'Keyboard' }] })
    const context = model.getContext('/Products/0')

    expect(model.getObject('/Products/0')).toEqual({ Name: 'Keyboard' })
    expect(model.getObject('Name', context)).toBe('Keyboard')
    expect(model.getOriginalProperty('/Products/0/Name')).toBe('Keyboard')
    expect(model.getOriginalProperty('Name', context)).toBe('Keyboard')
  })

  it('formats, parses, and validates JSON property values through a SAP SimpleType-compatible binding', async () => {
    const model = createJsonModel({ Quantity: '12' })
    const quantityType = {
      formatValue(value: unknown, targetType: string) {
        if (targetType !== 'string')
          return value
        return `Quantity: ${Number(value).toLocaleString('en-US')}`
      },
      parseValue(value: unknown) {
        const parsed = Number(String(value).replace(/^Quantity: /, '').replaceAll(',', ''))
        if (!Number.isFinite(parsed))
          throw new Error('Enter a numeric quantity.')
        return parsed
      },
      validateValue(value: unknown) {
        if (!Number.isInteger(Number(value)) || Number(value) < 0)
          throw new RangeError('Quantity must be a non-negative integer.')
      },
      getModelFormat() {
        return {
          format: (value: unknown) => String(value),
          parse: (value: unknown) => Number(value),
        }
      },
    }
    const binding = model.bindProperty('/Quantity', undefined, { type: quantityType, internalType: 'string' })

    expect(binding.getType()).toBe(quantityType)
    expect(binding.getExternalValue()).toBe('Quantity: 12')
    expect(binding.externalValue.value).toBe('Quantity: 12')
    expect(binding.getInternalValue()).toBe(12)
    expect(binding.setExternalValue('Quantity: 1,234')).toBe(true)
    expect(model.getProperty('/Quantity')).toBe(1234)
    expect(binding.setInternalValue(42)).toBe(true)
    expect(model.getProperty('/Quantity')).toBe('42')
    expect(binding.getExternalValue()).toBe('Quantity: 42')
    expect(() => binding.setExternalValue('Quantity: invalid')).toThrow('Enter a numeric quantity.')
    expect(() => binding.setRawValue(-1)).toThrow('Quantity must be a non-negative integer.')
    expect(model.getProperty('/Quantity')).toBe('42')

    const formatter = (value: unknown) => `${value} units`
    binding.setFormatter(formatter)
    expect(binding.getFormatter()).toBe(formatter)
    expect(binding.getExternalValue()).toBe('Quantity: 42 units')
    expect(binding.setExternalValue('Quantity: 5 units')).toBe(false)

    const asyncBinding = model.bindProperty('/Quantity', undefined, {
      type: {
        formatValue: value => Promise.resolve(String(value)),
        parseValue: value => Promise.resolve(Number(value)),
        validateValue: async (value) => {
          if (!Number.isInteger(Number(value)))
            throw new RangeError('Quantity must be an integer.')
        },
      },
    })
    await expect(Promise.resolve(asyncBinding.setExternalValue('84'))).resolves.toBe(true)
    await expect(Promise.resolve(asyncBinding.getExternalValue())).resolves.toBe('84')
    expect(model.getProperty('/Quantity')).toBe(84)
    binding.destroy()
    asyncBinding.destroy()
  })

  it('exposes typed JSON property bindings to Vue setup with reactive context and formatter semantics', () => {
    interface OrderModelData { Products: Array<{ Quantity: number }>, Title: string }
    const model = createJsonModel<OrderModelData>({ Products: [{ Quantity: 1234 }, { Quantity: 9876 }], Title: 'Orders' })
    const context = shallowRef(model.getContext('/Products/0'))
    const scope = effectScope()
    let binding: JsonPropertyBinding<OrderModelData> | undefined

    scope.run(() => {
      binding = useJsonPropertyBinding(model, 'Quantity', context, {
        type: createJsonIntegerType({ locale: 'de-DE', groupingEnabled: true }),
        internalType: 'string',
      })
    })

    expect(binding?.getBindingMode()).toBe('TwoWay')
    expect(binding?.externalValue.value).toBe('1.234')
    expect(binding?.setExternalValue('2.345')).toBe(true)
    expect(model.getProperty('/Products/0/Quantity')).toBe(2345)

    context.value = model.getContext('/Products/1')
    expect(binding?.getValue()).toBe(9876)
    expect(binding?.externalValue.value).toBe('9.876')

    scope.stop()
    expect(binding?.setValue(1)).toBe(false)

    const formatted = useJsonPropertyBinding(model, '/Title', undefined, { formatter: value => `Title: ${value}` })
    expect(formatted.externalValue.value).toBe('Title: Orders')
    expect(formatted.setExternalValue('Title: Returns')).toBe(false)
    model.setProperty('/Title', 'Returns')
    expect(formatted.externalValue.value).toBe('Title: Returns')
    formatted.destroy()
  })

  it('matches OpenUI5 String and Boolean SimpleType conversions and string constraints', () => {
    const stringType = createJsonStringType({ minLength: 3, maxLength: 10, startsWithIgnoreCase: 'ab', search: 'cd' })
    expect(stringType.formatValue('true', 'boolean')).toBe(true)
    expect(stringType.formatValue('X', 'boolean')).toBe(true)
    expect(stringType.formatValue('', 'boolean')).toBe(false)
    expect(stringType.formatValue(undefined, 'string')).toBeNull()
    expect(stringType.formatValue('1.34', 'float')).toBe(1.34)
    expect(stringType.formatValue('1234', 'int')).toBe(1234)
    expect(stringType.parseValue(false, 'boolean')).toBe('false')
    expect(stringType.parseValue(-4.3657, 'float')).toBe('-4.3657')
    expect(() => stringType.formatValue('invalid', 'boolean')).toThrow(expect.objectContaining({ name: 'FormatException' }))
    expect(() => stringType.validateValue('abxx')).toThrow(expect.objectContaining({
      name: 'ValidateException',
      violatedConstraints: ['search'],
    }))
    expect(() => createJsonStringType({ maxLength: 3 }).validateValue('long'))
      .toThrow(new JsonSimpleTypeError('ValidateException', 'Enter a value with no more than 3 characters', ['maxLength']))

    const booleanType = createJsonBooleanType()
    expect(booleanType.formatValue(false, 'string')).toBe('false')
    expect(booleanType.parseValue(true, 'boolean')).toBe(true)
    expect(booleanType.parseValue('X', 'string')).toBe(true)
    expect(booleanType.parseValue(' ', 'string')).toBe(false)
    expect(() => booleanType.parseValue('nope', 'string')).toThrow(expect.objectContaining({
      name: 'ParseException',
      message: 'Enter a valid Boolean value',
    }))
  })

  it('matches OpenUI5 Integer and Float conversions, locale formats, source formats, and bounds', () => {
    const integerType = createJsonIntegerType({ locale: 'en-US' })
    expect(integerType.formatValue(3333, 'string')).toBe('3333')
    expect(integerType.formatValue(null, 'int')).toBeNull()
    expect(integerType.parseValue('3,555', 'string')).toBe(3555)
    expect(() => integerType.parseValue('3333.555', 'string')).toThrow(expect.objectContaining({ name: 'ParseException' }))
    expect(() => integerType.validateValue(-1)).not.toThrow()

    const boundedInteger = createJsonIntegerType({ locale: 'en-US' }, { minimum: 3, maximum: 10 })
    expect(() => boundedInteger.validateValue(4)).not.toThrow()
    expect(() => boundedInteger.validateValue(2)).toThrow(expect.objectContaining({
      name: 'ValidateException',
      violatedConstraints: ['minimum'],
    }))

    const floatType = createJsonFloatType({ locale: 'en-US' })
    expect(floatType.formatValue(-6622.333, 'string')).toBe('-6,622.333')
    expect(floatType.formatValue(34.64, 'int')).toBe(34)
    expect(floatType.parseValue('3,555', 'string')).toBe(3555)
    expect(createJsonFloatType({ locale: 'de-DE' }).formatValue(1234.5, 'string')).toBe('1.234,5')
    expect(createJsonFloatType({ locale: 'de-DE' }).parseValue('1.234,5', 'string')).toBe(1234.5)
    expect(createJsonFloatType({ locale: 'en-US', source: { decimalSeparator: ',', groupingSeparator: '.' } })
      .formatValue('3,01', 'string')).toBe('3.01')
    expect(createJsonFloatType({ locale: 'en-US', source: { decimalSeparator: ',', groupingSeparator: '.' } })
      .parseValue('4.25', 'string')).toBe('4,25')
    expect(() => createJsonFloatType({ locale: 'en-US' }, { minimum: 3, maximum: 10 }).validateValue(2.99))
      .toThrow(expect.objectContaining({ name: 'ValidateException', violatedConstraints: ['minimum'] }))
    expect(createJsonIntegerType({ locale: 'en-US', minIntegerDigits: 2 }).formatValue(1, 'string')).toBe('01')
    expect(createJsonIntegerType({ locale: 'en-US', maxIntegerDigits: 4 }).formatValue(662244, 'string')).toBe('????')
  })

  it('matches OpenUI5 Date styles, pattern/source conversions, timestamps, and range constraints', () => {
    const date = new Date(2003, 1, 1)
    const defaultDate = createJsonDateType({ locale: 'en-US' })
    expect(defaultDate.formatValue(date, 'string')).toBe('Feb 1, 2003')
    expect(defaultDate.formatValue(null, 'string')).toBe('')
    expect(defaultDate.formatValue(undefined, 'any')).toBe('')
    expect(defaultDate.parseValue('Feb 1, 2003', 'string')).toEqual(date)
    expect(createJsonDateType({ locale: 'en-US', style: 'short' }).formatValue(date, 'string')).toBe('2/1/03')
    expect(createJsonDateType({ locale: 'en-US', style: 'long' }).formatValue(date, 'string')).toBe('February 1, 2003')
    expect(createJsonDateType({ locale: 'en-US', style: 'full' }).formatValue(date, 'string')).toBe('Saturday, February 1, 2003')
    expect(createJsonDateType({ locale: 'en-US', style: 'full' }).parseValue('Saturday, February 1, 2003', 'string')).toEqual(date)
    expect(createJsonDateType({ locale: 'en-US', pattern: 'yy-MM-dd' }).formatValue(date, 'string')).toBe('03-02-01')
    expect(createJsonDateType({ locale: 'en-US', pattern: 'yy \'week\' w, EEE' }).formatValue(date, 'string')).toBe('03 week 5, Sat')
    expect(createJsonDateType({ locale: 'en-US', pattern: 'yy \'week\' w, EEE' }).parseValue('03 week 5, Sat', 'string')).toEqual(date)

    const quarter = createJsonDateType({ locale: 'en-US', pattern: 'yyyy QQQQ' })
    expect(quarter.formatValue(date, 'string')).toBe('2003 1st quarter')
    expect(quarter.parseValue('2003 1st quarter', 'string')).toEqual(new Date(2003, 0, 1))

    const localizedWeek = createJsonDateType({ locale: 'en-US', pattern: 'Y-ww-u' })
    expect(localizedWeek.formatValue(date, 'string')).toBe('2003-05-7')
    expect(localizedWeek.parseValue('2003-05-7', 'string')).toEqual(date)

    const patterned = createJsonDateType({ locale: 'en-US', source: { pattern: 'yyyy/MM/dd' }, pattern: 'dd.MM.yyyy' })
    expect(patterned.formatValue('2012/01/23', 'string')).toBe('23.01.2012')
    expect(patterned.formatValue('', 'string')).toBe('')
    expect(patterned.parseValue('01.02.2003', 'string')).toBe('2003/02/01')
    expect(patterned.getModelFormat?.().parse('2003/02/01')).toEqual(date)
    expect(patterned.getModelFormat?.().format(date)).toBe('2003/02/01')

    const iso = createJsonDateType({ locale: 'en-US', source: {} })
    expect(iso.formatValue('2003-02-01', 'string')).toBe('Feb 1, 2003')
    expect(iso.parseValue('Feb 1, 2003', 'string')).toBe('2003-02-01')

    const timestamp = createJsonDateType({ locale: 'en-US', source: { pattern: 'timestamp' }, pattern: 'dd.MM.yy' })
    expect(timestamp.formatValue(date.getTime(), 'string')).toBe('01.02.03')
    expect(timestamp.parseValue('01.02.03', 'string')).toBe(date.getTime())
    expect(timestamp.getModelFormat?.().parse(date.getTime())).toEqual(date)
    expect(timestamp.getModelFormat?.().format(date)).toBe(date.getTime())

    const bounded = createJsonDateType({ locale: 'en-US', pattern: 'yyyy-MM-dd' }, {
      minimum: new Date(2000, 0, 1),
      maximum: new Date(2000, 11, 31),
    })
    expect(() => bounded.validateValue(new Date(2000, 0, 1))).not.toThrow()
    expect(() => bounded.validateValue(new Date(1999, 11, 31))).toThrow(expect.objectContaining({
      name: 'ValidateException',
      violatedConstraints: ['minimum'],
    }))
    expect(() => bounded.validateValue(new Date(2001, 0, 1))).toThrow(expect.objectContaining({
      name: 'ValidateException',
      violatedConstraints: ['maximum'],
    }))
    const sourceBounded = createJsonDateType({
      locale: 'en-US',
      source: { pattern: 'dd.MM.yyyy' },
      pattern: 'yyyy/MM/dd',
    }, { minimum: '01.01.2000', maximum: '31.12.2000' })
    expect(() => sourceBounded.validateValue('06.06.2000')).not.toThrow()
    expect(() => sourceBounded.validateValue('10.10.1999')).toThrow(expect.objectContaining({
      name: 'ValidateException',
      violatedConstraints: ['minimum'],
    }))
    expect(() => patterned.parseValue('not a date', 'string')).toThrow(expect.objectContaining({ name: 'ParseException' }))
    expect(() => patterned.parseValue(true, 'boolean')).toThrow(expect.objectContaining({ name: 'ParseException' }))
    expect(() => patterned.formatValue(date, 'int')).toThrow(expect.objectContaining({ name: 'FormatException' }))
  })

  it('matches OpenUI5 DateTime inheritance, localized time fields, sources, and constraints', () => {
    const dateTime = new Date(2003, 1, 1, 13, 5, 9)
    const defaultDateTime = createJsonDateTimeType({ locale: 'en-US' })
    expect(defaultDateTime.formatValue(dateTime, 'string')).toBe('Feb 1, 2003, 1:05:09 PM')
    expect(defaultDateTime.parseValue('Feb 1, 2003, 1:05:09 PM', 'string')).toEqual(dateTime)
    expect(defaultDateTime.formatValue(null, 'string')).toBe('')

    const patterned = createJsonDateTimeType({
      locale: 'en-US',
      source: { pattern: 'yyyy-MM-dd\'T\'HH:mm:ss' },
      pattern: 'MM/dd/yyyy hh:mm:ss a',
    })
    expect(patterned.formatValue('2003-02-01T13:05:09', 'string')).toBe('02/01/2003 01:05:09 PM')
    expect(patterned.parseValue('02/01/2003 01:05:09 PM', 'string')).toBe('2003-02-01T13:05:09')
    expect(patterned.getModelFormat?.().parse('2003-02-01T13:05:09')).toEqual(dateTime)
    expect(patterned.getModelFormat?.().format(dateTime)).toBe('2003-02-01T13:05:09')

    const isoSource = createJsonDateTimeType({ locale: 'en-US', source: {} })
    expect(isoSource.formatValue('Feb 1, 2003, 1:05:09 PM', 'string')).toBe('Feb 1, 2003, 1:05:09 PM')
    expect(isoSource.parseValue('Feb 1, 2003, 1:05:09 PM', 'string')).toBe('Feb 1, 2003, 1:05:09 PM')

    const timestamp = createJsonDateTimeType({ locale: 'en-US', source: { pattern: 'timestamp' }, pattern: 'yyyy-MM-dd\'T\'HH:mm:ss' })
    expect(timestamp.formatValue(dateTime.getTime(), 'string')).toBe('2003-02-01T13:05:09')
    expect(timestamp.parseValue('2003-02-01T13:05:09', 'string')).toBe(dateTime.getTime())
    expect(timestamp.getModelFormat?.().parse(dateTime.getTime())).toEqual(dateTime)

    const bounded = createJsonDateTimeType({ locale: 'en-US', pattern: 'yyyy-MM-dd\'T\'HH:mm:ss' }, {
      minimum: new Date(2003, 1, 1, 13, 5, 9),
      maximum: new Date(2003, 1, 1, 14, 0, 0),
    })
    expect(() => bounded.validateValue(dateTime)).not.toThrow()
    expect(() => bounded.validateValue(new Date(2003, 1, 1, 13, 5, 8))).toThrow(expect.objectContaining({
      name: 'ValidateException',
      violatedConstraints: ['minimum'],
    }))
    expect(() => bounded.parseValue(true, 'boolean')).toThrow(expect.objectContaining({
      name: 'ParseException',
      message: 'Don\'t know how to parse DateTime from boolean',
    }))
  })

  it('matches OpenUI5 Time formatting, source conversion, timestamp values, and bounds', () => {
    const time = new Date(1970, 0, 1, 16, 58, 49)
    const defaultTime = createJsonTimeType({ locale: 'en-US' })
    expect(defaultTime.formatValue(time, 'string')).toBe('4:58:49 PM')
    const parsedDefault = defaultTime.parseValue('4:58:49 PM', 'string') as Date
    expect(parsedDefault.getHours()).toBe(16)
    expect(parsedDefault.getMinutes()).toBe(58)
    expect(defaultTime.formatValue(null, 'string')).toBe('')

    const patterned = createJsonTimeType({ locale: 'en-US', pattern: 'HH:mm:ss' })
    expect(patterned.formatValue(time, 'string')).toBe('16:58:49')
    const parsedPattern = patterned.parseValue('16:58:49', 'string') as Date
    expect(parsedPattern.getTime()).toBe(time.getTime())

    const source = createJsonTimeType({ locale: 'en-US', source: { pattern: 'HH:mm:ss' }, pattern: 'hh-mm' })
    expect(source.formatValue('17:01:02', 'string')).toBe('05-01')
    expect(source.parseValue('10-05', 'string')).toBe('10:05:00')
    expect(source.getModelFormat?.().parse('17:01:02')).toEqual(new Date(1970, 0, 1, 17, 1, 2))

    const timestamp = createJsonTimeType({ locale: 'en-US', source: { pattern: 'timestamp' }, pattern: 'HH:mm:ss' })
    expect(timestamp.formatValue(time.getTime(), 'string')).toBe('16:58:49')
    expect(timestamp.parseValue('16:58:49', 'string')).toBe(time.getTime())

    const bounded = createJsonTimeType({ locale: 'en-US', source: { pattern: 'HH:mm:ss' }, pattern: 'HH:mm:ss' }, {
      minimum: '10:00:00',
      maximum: '11:00:00',
    })
    expect(() => bounded.validateValue('10:30:00')).not.toThrow()
    expect(() => bounded.validateValue('09:30:00')).toThrow(expect.objectContaining({
      name: 'ValidateException',
      violatedConstraints: ['minimum'],
    }))
    expect(() => source.parseValue('not a time', 'string')).toThrow(expect.objectContaining({ name: 'ParseException' }))
    expect(() => patterned.formatValue(time, 'int')).toThrow(expect.objectContaining({ name: 'FormatException' }))

    const model = createJsonModel({ time })
    const binding = model.bindProperty('/time', undefined, { type: patterned, internalType: 'string' })
    expect(binding.getExternalValue()).toBe('16:58:49')
    expect(binding.setExternalValue('17:05:15')).toBe(true)
    expect(model.getProperty('/time')).toEqual(new Date(1970, 0, 1, 17, 5, 15))
    binding.destroy()
  })

  it('binds array lists with relative contexts, size limits, and context paging', () => {
    const model = createJsonModel({ Catalog: { Products: [{ Name: 'Keyboard' }, { Name: 'Mouse' }, { Name: 'Monitor' }] } })
    const binding = model.bindList('Products', model.getContext('/Catalog'), undefined, undefined, { loadMode: 'Client' })
    model.setSizeLimit(2)

    expect(model.isList('/Catalog/Products')).toBe(true)
    expect(binding.isRelative()).toBe(true)
    expect(binding.isResolved()).toBe(true)
    expect(binding.getResolvedPath()).toBe('/Catalog/Products')
    expect(binding.parameters).toEqual({ loadMode: 'Client' })
    expect(binding.getLength()).toBe(3)
    expect(binding.getContexts().map(context => context.getProperty('Name'))).toEqual(['Keyboard', 'Mouse'])
    expect(binding.getContexts(1, 2).map(context => context.getPath())).toEqual(['/Catalog/Products/1', '/Catalog/Products/2'])
    expect(binding.getCurrentContexts().map(context => context.getPath())).toEqual(['/Catalog/Products/1', '/Catalog/Products/2'])
    expect(binding.getAllCurrentContexts()).toHaveLength(3)
    expect(binding.getDistinctValues('Name')).toEqual(['Keyboard', 'Mouse', 'Monitor'])

    binding.setContext(model.getContext('/Other'))
    expect(binding.isResolved()).toBe(true)
    expect(binding.getLength()).toBe(0)
    binding.destroy()
  })

  it('sorts and filters with SAP-style same-path OR and different-path AND grouping', () => {
    const model = createJsonModel({ Products: [
      { Name: 'Alpha', Category: 'Hardware', Price: 30 },
      { Name: 'Beta', Category: 'Hardware', Price: 10 },
      { Name: 'Gamma', Category: 'Software', Price: 20 },
      { Name: 'Delta', Category: 'Supplies', Price: 40 },
    ] })
    const binding = model.bindList('/Products', undefined, { path: 'Name', descending: true }, [
      { path: 'Category', operator: 'EQ', value1: 'Hardware' },
      { path: 'Category', operator: 'EQ', value1: 'Software' },
      { path: 'Price', operator: 'GE', value1: 20 },
    ])

    expect(binding.getLength()).toBe(2)
    expect(binding.getContexts().map(context => context.getProperty('Name'))).toEqual(['Gamma', 'Alpha'])

    binding.filter([{ path: 'Price', operator: 'LT', value1: 30 }], 'Control')
    expect(binding.getContexts().map(context => context.getProperty('Name'))).toEqual(['Gamma', 'Beta', 'Alpha'])

    binding.filter([{ path: 'Name', operator: 'EQ', value1: 'Gamma' }], 'Control')
    expect(binding.getLength()).toBe(1)
    expect(binding.getContextByIndex(0)?.getProperty('Name')).toBe('Gamma')

    binding.filter([{ path: 'Name', operator: 'StartsWith', value1: 'b' }])
    expect(binding.getLength()).toBe(1)
    expect(binding.getContextByIndex(0)?.getProperty('Name')).toBe('Beta')

    binding.sort()
    expect(binding.getContextByIndex(0)?.getProperty('Name')).toBe('Beta')
    expect(binding.getLength()).toBe(1)
    binding.destroy()
  })

  it('keeps ApplicationBound list filters independent from application filters', () => {
    const model = createJsonModel({ Products: [
      { ID: 'P-1', Name: 'Phone' },
      { ID: 'P-2', Name: 'Tablet' },
    ] })
    const binding = model.bindList('/Products')

    binding.filter([{ path: 'ID', operator: 'EQ', value1: 'P-2' }], 'ApplicationBound')
    expect(binding.getContexts().map(context => context.getProperty('ID'))).toEqual(['P-2'])
    binding.filter([{ path: 'Name', operator: 'EQ', value1: 'Phone' }], 'Application')
    expect(binding.getContexts()).toEqual([])

    binding.filter([{ path: 'Name', operator: 'EQ', value1: 'Tablet' }], 'Application')
    expect(binding.getContexts().map(context => context.getProperty('ID'))).toEqual(['P-2'])
    binding.filter([], 'ApplicationBound')
    expect(binding.getContexts().map(context => context.getProperty('ID'))).toEqual(['P-2'])
    binding.destroy()
  })

  it('reacts to model edits, supports suspended refresh, and releases its scoped observer', () => {
    const model = createJsonModel({ Products: [{ Name: 'Keyboard', Active: true }, { Name: 'Mouse', Active: true }] })
    const scope = effectScope()
    const changes: unknown[] = []
    const binding = scope.run(() => useJsonListBinding(model, '/Products'))!
    const onChange = (event: { reason?: string }) => changes.push(event.reason)
    binding.attachChange(onChange)

    model.setProperty('/Products/0/Name', 'Mechanical Keyboard')
    expect(changes).toEqual(['Change'])
    binding.filter({ path: 'Active', operator: 'EQ', value1: true })
    expect(changes.at(-1)).toBe('Filter')

    binding.suspend()
    model.getData().Products.push({ Name: 'Monitor', Active: true })
    expect(binding.getLength()).toBe(2)
    binding.resume()
    expect(binding.getLength()).toBe(3)
    expect(changes.at(-1)).toBe('Change')

    binding.detachChange(onChange)
    binding.destroy()
    scope.stop()
    const changeCount = changes.length
    model.setProperty('/Products/0/Name', 'New value')
    expect(changes).toHaveLength(changeCount)
  })

  it('returns SAP-style extended-change insert and delete deltas for visible contexts', () => {
    const model = createJsonModel({ People: [
      { firstName: 'Anna', lastName: 'Adams' },
      { firstName: 'Ben', lastName: 'Baker' },
      { firstName: 'Cara', lastName: 'Clark' },
    ] })
    const binding = model.bindList('/People')
    expect(binding.enableExtendedChangeDetection()).toBe(binding)
    expect(() => binding.getContexts(0, 3, undefined, true)).toThrow(/must not use keepCurrent/)
    expect(binding.getContexts(0, 3).diff).toBeUndefined()

    model.setProperty('/People/1/firstName', 'Bryn')
    const changed = binding.getContexts(0, 3)
    expect(changed.diff).toEqual([
      { index: 1, type: 'delete' },
      { index: 1, type: 'insert' },
    ])
    expect(binding.getCurrentContexts().map(context => context.getProperty('firstName'))).toEqual(['Anna', 'Bryn', 'Cara'])
    expect(binding.getContexts(0, 3).diff).toEqual([])

    binding.destroy()
  })

  it('uses stable ECD keys when update detection is disabled', () => {
    const model = createJsonModel({ People: [{ id: 'a', name: 'Anna' }, { id: 'b', name: 'Ben' }] })
    const binding = model.bindList('/People')
    const changes: string[] = []
    binding.attachChange(event => changes.push(event.reason ?? ''))
    binding.enableExtendedChangeDetection(undefined, 'id')
    binding.getContexts(0, 2)

    model.setProperty('/People/0/name', 'Anya')
    expect(changes).toEqual([])
    expect(binding.getContexts(0, 2).diff).toEqual([])

    model.setProperty('/People/0/id', 'renamed')
    expect(changes).toEqual(['Change'])
    expect(binding.getContexts(0, 2).diff).toEqual([
      { index: 0, type: 'delete' },
      { index: 0, type: 'insert' },
    ])
    binding.destroy()
  })

  it('skips ECD change events outside the visible range but detects list-length changes', () => {
    const model = createJsonModel({ People: [{ name: 'Anna' }, { name: 'Ben' }, { name: 'Cara' }] })
    const binding = model.bindList('/People')
    const changes: string[] = []
    binding.enableExtendedChangeDetection()
    binding.getContexts(0, 1)
    binding.attachChange(event => changes.push(event.reason ?? ''))

    model.setProperty('/People/2/name', 'Carmen')
    expect(changes).toEqual([])
    model.setData({ People: [...model.getData().People, { name: 'Drew' }] })
    expect(changes).toEqual(['Change'])
    binding.destroy()
  })

  it('supports the ECD replace operation option', () => {
    const model = createJsonModel({ People: [{ name: 'Anna' }] })
    const binding = model.bindList('/People')
    binding.enableExtendedChangeDetection(true, undefined, { replace: true })
    binding.getContexts(0, 1)
    model.setProperty('/People/0/name', 'Anya')

    expect(binding.getContexts(0, 1).diff).toEqual([{ index: 0, type: 'replace' }])
    binding.destroy()
  })

  it('matches SAP context-delta positions when rows are inserted, deleted, and moved', () => {
    const model = createJsonModel({ Rows: ['A', 'B', 'C', 'D', 'E'].map(Name => ({ Name })) })
    const binding = model.bindList('/Rows')
    binding.enableExtendedChangeDetection()
    binding.getContexts(0, 10)

    model.setData({ Rows: ['A', 'D', 'E', 'F', 'G'].map(Name => ({ Name })) })

    expect(binding.getContexts(0, 10).diff).toEqual([
      { index: 1, type: 'delete' },
      { index: 1, type: 'delete' },
      { index: 3, type: 'insert' },
      { index: 4, type: 'insert' },
    ])
    binding.destroy()
  })

  it('binds object trees with arrayNames, per-level sorting, counts, and canonical node paths', () => {
    const model = createJsonModel({ Groups: {
      name: 'Root',
      children: [
        { name: 'Beta', children: [{ name: 'b1' }, { name: 'b2' }] },
        { name: 'Alpha', children: [{ name: 'a1' }] },
      ],
      ignored: { name: 'Ignored branch' },
    } })
    const binding = model.bindTree('/Groups', undefined, undefined, { arrayNames: ['children'] }, { path: 'name' })

    const roots = binding.getRootContexts()
    expect(roots.map(context => context.getProperty('name'))).toEqual(['Alpha', 'Beta'])
    expect(roots.map(context => context.getPath())).toEqual(['/Groups/children/1', '/Groups/children/0'])
    expect(binding.getCount()).toBe(5)
    expect(binding.getChildCount()).toBe(2)
    expect(binding.getChildCount(roots[0])).toBe(1)
    expect(binding.hasChildren(roots[0])).toBe(true)
    expect(binding.hasChildren()).toBe(false)

    const alphaChildren = binding.getNodeContexts(roots[0])
    expect(alphaChildren.map(context => context.getProperty('name'))).toEqual(['a1'])
    binding.sort({ path: 'name', descending: true })
    expect(binding.getRootContexts().map(context => context.getProperty('name'))).toEqual(['Beta', 'Alpha'])
    expect(binding.getNodeContexts(binding.getRootContexts()[0]).map(context => context.getProperty('name'))).toEqual(['b2', 'b1'])
    binding.destroy()
  })

  it('shows the bound root on request and handles relative and unresolved tree paths', () => {
    const model = createJsonModel({ Catalog: { name: 'Products', children: [{ name: 'Hardware' }, { name: 'Software' }] } })
    const unresolved = model.bindTree('Catalog')
    expect(unresolved.isResolved()).toBe(false)
    expect(unresolved.getRootContexts()).toEqual([])
    unresolved.setContext(model.getContext('/'))
    expect(unresolved.isResolved()).toBe(true)
    expect(unresolved.getRootContexts().map(context => context.getProperty('name'))).toEqual(['Hardware', 'Software'])
    unresolved.destroy()

    const withRoot = model.bindTree('/Catalog', undefined, undefined, { displayRootNode: true })
    expect(withRoot.getRootContexts().map(context => context.getProperty('name'))).toEqual(['Products'])
    expect(withRoot.getNodeContexts(withRoot.getRootContexts()[0]).map(context => context.getProperty('name'))).toEqual(['Hardware', 'Software'])
    expect(withRoot.getRootContexts(0, 1)).toHaveLength(1)
    withRoot.destroy()
  })

  it('filters trees recursively, retains ancestors, separates application/control filters, and refreshes reactively', () => {
    const model = createJsonModel({ Groups: {
      children: [{ name: 'Issues', type: 'group', children: [
        { name: 'Needs Review', type: 'issue' },
        { name: 'No Match', type: 'issue' },
      ] }, { name: 'Other', type: 'group', children: [{ name: 'Needs Setup', type: 'setup' }] }],
    } })
    const binding = model.bindTree('/Groups', undefined, [{ path: 'name', operator: 'Contains', value1: 'Needs' }], { arrayNames: ['children'] })
    const changes: unknown[] = []
    binding.attachChange(event => changes.push(event.reason))
    binding.filter([{ path: 'type', operator: 'EQ', value1: 'issue' }], 'Control')

    const roots = binding.getRootContexts()
    expect(roots.map(context => context.getProperty('name'))).toEqual(['Issues'])
    expect(binding.getNodeContexts(roots[0]).map(context => context.getProperty('name'))).toEqual(['Needs Review'])
    expect(binding.getCount()).toBe(1)
    expect(binding.getChildCount()).toBe(1)

    binding.filter([], 'Application')
    expect(binding.getCount()).toBe(2)
    expect(binding.getNodeContexts(binding.getRootContexts()[0]).map(context => context.getProperty('name'))).toEqual(['Needs Review', 'No Match'])
    binding.filter()
    expect(binding.getRootContexts().map(context => context.getProperty('name'))).toEqual(['Issues', 'Other'])

    binding.filter([{ path: 'type', operator: 'EQ', value1: 'issue' }], 'ApplicationBound')
    binding.filter([{ path: 'name', operator: 'EQ', value1: 'No Match' }], 'Application')
    expect(binding.getNodeContexts(binding.getRootContexts()[0]).map(context => context.getProperty('name'))).toEqual(['No Match'])
    binding.filter([{ path: 'name', operator: 'EQ', value1: 'Needs Setup' }], 'Application')
    expect(binding.getRootContexts()).toEqual([])
    binding.filter([], 'ApplicationBound')
    expect(binding.getRootContexts().map(context => context.getProperty('name'))).toEqual(['Other'])

    binding.filter([{ path: 'name', operator: 'Contains', value1: 'Needs Review' }])
    model.setProperty('/Groups/children/0/children/0/name', 'Renamed')
    expect(binding.getRootContexts()).toEqual([])
    expect(changes.at(-1)).toBe('Change')
    model.setProperty('/Groups/children/0/children/0/name', 'Needs Review')
    expect(binding.getRootContexts().map(context => context.getProperty('name'))).toEqual(['Issues'])
    binding.destroy()
  })

  it('releases scoped tree observers when the Vue setup scope is disposed', () => {
    const model = createJsonModel({ Nodes: [{ name: 'First' }] })
    const scope = effectScope()
    let changeCount = 0
    const onChange = () => changeCount++
    scope.run(() => useJsonTreeBinding(model, '/Nodes').attachChange(onChange))
    scope.stop()
    model.setProperty('/Nodes/0/name', 'Updated')
    expect(changeCount).toBe(0)
  })

  it('keeps multiple named JSON models in the same provider and setup scope', () => {
    const sales = createJsonModel({ Products: [{ Name: 'Keyboard' }] })
    const catalog = createJsonModel({ Categories: ['Hardware'] })
    const salesRef = shallowRef<ComputedRef<typeof sales | undefined>>()
    const catalogRef = shallowRef<ComputedRef<typeof catalog | undefined>>()
    const Host = defineComponent({
      setup() {
        provideJsonModel(sales, 'sales')
        provideJsonModel(catalog, 'catalog')
        salesRef.value = useJsonModel('sales')
        catalogRef.value = useJsonModel('catalog')
        return () => h('div')
      },
    })
    const wrapper = mount(Host)
    wrappers.push(wrapper)

    expect(salesRef.value?.value).toBe(sales)
    expect(catalogRef.value?.value).toBe(catalog)
  })

  it('binds GridTable rows directly to the JSON model path', async () => {
    const model = createJsonModel({ ProductCollection: [{ ProductId: 'HT-1000', Name: 'Keyboard' }] })
    const wrapper = mount(Ui5GridTable, {
      props: { model, rowsPath: '/ProductCollection', rowKey: 'ProductId', selectionMode: 'None', visibleRowCount: 1 },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product Name' }, {
          default: ({ row, bindingContext }: { row: { Name: string }, bindingContext?: { getPath: () => string } }) => h('span', `${row.Name} (${bindingContext?.getPath()})`),
        }),
      },
    })
    wrappers.push(wrapper)
    await nextTick()

    expect(wrapper.get('[role="gridcell"]').text()).toBe('Keyboard (/ProductCollection/0)')
    model.setProperty('/ProductCollection/0/Name', 'Monitor')
    await nextTick()
    expect(wrapper.get('[role="gridcell"]').text()).toBe('Monitor (/ProductCollection/0)')
  })

  it('binds sorted JSON list contexts directly to GridTable and updates them reactively', async () => {
    const model = createJsonModel({ Products: [{ Name: 'Beta' }, { Name: 'Alpha' }] })
    const binding = model.bindList('/Products', undefined, { path: 'Name' })
    binding.enableExtendedChangeDetection()
    const wrapper = mount(Ui5GridTable, {
      props: { binding, selectionMode: 'None', visibleRowCount: 2 },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product' }, {
          default: ({ row, bindingContext }: { row: { Name: string }, bindingContext?: { getPath: () => string } }) => h('span', `${row.Name} (${bindingContext?.getPath()})`),
        }),
      },
    })
    wrappers.push(wrapper)
    await nextTick()

    expect(wrapper.findAll('[role="gridcell"]').map(cell => cell.text())).toEqual(['Alpha (/Products/1)', 'Beta (/Products/0)'])
    model.setProperty('/Products/0/Name', 'Aardvark')
    await nextTick()
    expect(wrapper.findAll('[role="gridcell"]').map(cell => cell.text())).toEqual(['Aardvark (/Products/0)', 'Alpha (/Products/1)'])
    binding.destroy()
  })

  it('routes GridTable sort and filter operations into the JSON list binding', async () => {
    const model = createJsonModel({ Products: [{ Name: 'Beta' }, { Name: 'Alpha' }, { Name: 'Gamma' }] })
    const binding = model.bindList('/Products')
    const wrapper = mount(Ui5GridTable, {
      props: { binding, selectionMode: 'None', visibleRowCount: 3 },
      slots: {
        default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name', filterProperty: 'Name' }),
      },
    })
    wrappers.push(wrapper)
    await nextTick()

    ;(wrapper.vm as any).sort('Name', 'Descending')
    await nextTick()
    expect(wrapper.findAll('[role="gridcell"]').map(cell => cell.text())).toEqual(['Gamma', 'Beta', 'Alpha'])

    ;(wrapper.vm as any).filter('Name', 'al')
    await nextTick()
    expect(wrapper.findAll('[role="gridcell"]').map(cell => cell.text())).toEqual(['Alpha'])
    expect(binding.getLength()).toBe(1)
    binding.destroy()
  })

  it('provides named models to controls and keeps InputBase property binding reactive', async () => {
    const model = createJsonModel({ Products: [{ Name: 'Keyboard' }] })
    const apiRef = shallowRef<Ui5InputBasePublicApi>()
    const modelRef = shallowRef<ComputedRef<typeof model | undefined>>()
    const Consumer = defineComponent({
      setup() {
        modelRef.value = useJsonModel('sales')
        return () => h(Ui5InputBase, { id: 'json-bound-name', ref: apiRef })
      },
    })
    const Host = defineComponent({
      setup() {
        provideJsonModel(model, 'sales')
        return () => h(Consumer)
      },
    })
    const wrapper = mount(Host)
    wrappers.push(wrapper)
    const api = apiRef.value!

    expect(modelRef.value?.value).toBe(model)
    api.bindObject({ model: 'sales', path: '/Products/0' })
    api.bindProperty('value', { model: 'sales', path: 'Name' })
    expect(api.getValue()).toBe('Keyboard')

    const input = wrapper.get('input')
    ;(input.element as HTMLInputElement).value = 'Mouse'
    await input.trigger('input')
    expect(model.getProperty('/Products/0/Name')).toBe('Mouse')

    model.setProperty('/Products/0/Name', 'Monitor')
    await nextTick()
    expect(api.getValue()).toBe('Monitor')
  })
})
