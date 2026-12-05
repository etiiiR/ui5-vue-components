import { describe, expect, it } from 'vitest'
import { ui5DatePickerMetadata } from '../../packages/ui5-vue/src/ui5DatePickerMetadata'
import { ui5DateTimeFieldMetadata } from '../../packages/ui5-vue/src/ui5DateTimeFieldMetadata'

describe('sap.m.DateTimeField metadata', () => {
  it('matches its abstract InputBase inheritance and shared date properties', () => {
    expect(ui5DateTimeFieldMetadata.getName()).toBe('sap.m.DateTimeField')
    expect(ui5DateTimeFieldMetadata.getParent()?.getName()).toBe('sap.m.InputBase')
    expect(ui5DateTimeFieldMetadata.isAbstract()).toBe(true)
    expect(ui5DateTimeFieldMetadata.getProperties()).toMatchObject({
      displayFormat: { type: 'string', defaultValue: null },
      valueFormat: { type: 'string', defaultValue: null },
      dateValue: { type: 'object', defaultValue: null },
      initialFocusedDateValue: { type: 'object', defaultValue: null, since: '1.54' },
    })
    expect(ui5DateTimeFieldMetadata.getEvent('liveChange')).toMatchObject({
      since: '1.104',
      parameters: { value: { type: 'string' }, previousValue: { type: 'string' } },
    })
  })

  it('makes DatePicker inherit through DateTimeField like OpenUI5', () => {
    expect(ui5DatePickerMetadata.getParent()).toBe(ui5DateTimeFieldMetadata)
    expect(ui5DatePickerMetadata.isA('sap.m.DateTimeField')).toBe(true)
    expect(ui5DatePickerMetadata.isA('sap.m.InputBase')).toBe(true)
    expect(ui5DatePickerMetadata.getProperty('valueFormat')).toMatchObject({ defaultValue: null })
    expect(ui5DatePickerMetadata.getProperty('initialFocusedDateValue')).toMatchObject({ since: '1.54' })
  })
})
