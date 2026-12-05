import { describe, expect, it } from 'vitest'
import { ui5ComboBoxTextFieldMetadata } from '../../packages/ui5-vue/src/ui5ComboBoxTextField'
import { ui5InputBaseMetadata } from '../../packages/ui5-vue/src/ui5InputBaseMetadata'

describe('sap.m.ComboBoxTextField metadata', () => {
  it('inherits the InputBase metadata and remains a concrete public control type', () => {
    expect(ui5ComboBoxTextFieldMetadata.getParent()).toBe(ui5InputBaseMetadata)
    expect(ui5ComboBoxTextFieldMetadata.isA('sap.m.ComboBoxTextField')).toBe(true)
    expect(ui5ComboBoxTextFieldMetadata.isA('sap.m.InputBase')).toBe(true)
    expect(ui5ComboBoxTextFieldMetadata.isAbstract()).toBe(false)
  })

  it('matches the OpenUI5 maxWidth and showButton defaults', () => {
    expect(ui5ComboBoxTextFieldMetadata.getProperties()).toMatchObject({
      maxWidth: { type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
      showButton: { type: 'boolean', defaultValue: true, group: 'Appearance', since: '1.38' },
    })
    expect(ui5ComboBoxTextFieldMetadata.getPropertyDefaults()).toMatchObject({ maxWidth: '100%', showButton: true })
    expect(ui5ComboBoxTextFieldMetadata.getProperty('value')).toEqual(ui5InputBaseMetadata.getProperty('value'))
  })

  it('reports the SAP ComboBoxTextField API methods', () => {
    const methods = ui5ComboBoxTextFieldMetadata.getAllPublicMethods()
    for (const method of ['getArrowIcon', 'getIcon', 'toggleIconPressedStyle', 'getOpenArea', 'getValue', 'getDomRefForValueStateMessage', 'getAccessibilityInfo', 'onsapenter'])
      expect(methods).toContain(method)
  })
})
