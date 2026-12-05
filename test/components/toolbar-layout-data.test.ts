import { describe, expect, it } from 'vitest'
import { reactive, watch } from 'vue'
import { Ui5ToolbarLayoutData, ui5ToolbarLayoutDataMetadata } from '../../packages/ui5-vue/src/ui5ToolbarLayoutData'

describe('sap.m.ToolbarLayoutData', () => {
  it('provides UI5 defaults, metadata, and inherited identity', () => {
    const layoutData = new Ui5ToolbarLayoutData()

    expect(layoutData.getId()).toMatch(/^ui5-toolbar-layout-data-/)
    expect(layoutData.getShrinkable()).toBe(false)
    expect(layoutData.getMinWidth()).toBeNull()
    expect(layoutData.getMaxWidth()).toBeNull()
    expect(layoutData.getProperty('minWidth')).toBeNull()
    expect(layoutData.getProperty('maxWidth')).toBeNull()
    expect(layoutData.getMetadata()).toBe(ui5ToolbarLayoutDataMetadata)
    expect(layoutData.toString()).toBe(`Element sap.m.ToolbarLayoutData#${layoutData.getId()}`)
    expect(layoutData).not.toHaveProperty('getDomRef')
    expect(layoutData).not.toHaveProperty('render')
    expect(ui5ToolbarLayoutDataMetadata.getParent()?.getName()).toBe('sap.ui.core.LayoutData')
    expect(ui5ToolbarLayoutDataMetadata.isA('sap.ui.core.Element')).toBe(true)
    expect(ui5ToolbarLayoutDataMetadata.getAllProperties()).toMatchObject({
      shrinkable: { defaultValue: false },
      minWidth: { defaultValue: null },
      maxWidth: { defaultValue: null },
    })
    expect(layoutData.isA(['sap.m.ToolbarLayoutData', 'sap.ui.core.LayoutData', 'sap.ui.core.Element'])).toBe(true)
    expect(layoutData.getParent()).toBeNull()
  })

  it('supports settings, chainable setters, and ManagedObject property access', () => {
    const layoutData = new Ui5ToolbarLayoutData({ id: 'toolbar-data', shrinkable: true, minWidth: '8rem', maxWidth: '24rem' })

    expect(layoutData.getId()).toBe('toolbar-data')
    expect(layoutData.getProperty('shrinkable')).toBe(true)
    expect(layoutData.getProperty('minWidth')).toBe('8rem')
    expect(layoutData.getProperty('maxWidth')).toBe('24rem')
    expect(layoutData.setProperty('shrinkable', false).setMinWidth('10rem').setMaxWidth(null)).toBe(layoutData)
    expect(layoutData.getShrinkable()).toBe(false)
    expect(layoutData.getMinWidth()).toBe('10rem')
    expect(layoutData.getMaxWidth()).toBeNull()
  })

  it('supports Vue reactive wrapping without losing setter updates', () => {
    const layoutData = reactive(new Ui5ToolbarLayoutData({ minWidth: '8rem' }))
    const observedWidths: string[] = []
    const stop = watch(() => layoutData.getMinWidth(), value => observedWidths.push(value ?? ''), { immediate: true, flush: 'sync' })

    layoutData.setMinWidth('12rem')

    expect(observedWidths).toEqual(['8rem', '12rem'])
    stop()
  })

  it('reads and applies min/max width on the parent DOM style', () => {
    const parent = document.createElement('div')
    const layoutData = new Ui5ToolbarLayoutData({ minWidth: '8rem', maxWidth: '20rem' }).setParent({ getDomRef: () => parent })

    expect(layoutData.getParent()).toEqual({ getDomRef: expect.any(Function) })
    expect(layoutData.getParentStyle()).toBe(parent.style)
    expect(layoutData.applyProperties()).toBe(layoutData)
    expect(parent.style.minWidth).toBe('8rem')
    expect(parent.style.maxWidth).toBe('20rem')
  })

  it('does nothing when no parent DOM is available', () => {
    const layoutData = new Ui5ToolbarLayoutData({ minWidth: '8rem', maxWidth: '20rem' })

    expect(layoutData.getParentStyle()).toEqual({})
    expect(layoutData.applyProperties()).toBe(layoutData)
  })

  it('applies null min/max defaults to the parent style like OpenUI5', () => {
    const parent = document.createElement('div')
    parent.style.minWidth = '8rem'
    parent.style.maxWidth = '20rem'
    const layoutData = new Ui5ToolbarLayoutData().setParent({ getDomRef: () => parent })

    layoutData.applyProperties()

    expect(layoutData.getMinWidth()).toBeNull()
    expect(layoutData.getMaxWidth()).toBeNull()
    expect(parent.style.minWidth).toBe('')
    expect(parent.style.maxWidth).toBe('')
  })
})
