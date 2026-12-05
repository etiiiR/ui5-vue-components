import type { Ui5ColorPalettePublicApi } from '../../packages/ui5-vue/src/ui5ColorPalette'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ui5ColorPaletteDefaultColors } from '../../packages/ui5-vue/src/ui5ColorPalette'
import Ui5ColorPalette from '../../packages/ui5-vue/src/Ui5ColorPalette.vue'
import { ui5ColorPaletteMetadata } from '../../packages/ui5-vue/src/ui5ColorPaletteMetadata'

describe('sap.m.ColorPalette', () => {
  it('renders the SAP palette structure, default colors and accessibility labels', () => {
    const wrapper = mount(Ui5ColorPalette, { props: { id: 'palette' } })

    expect(wrapper.classes()).toContain('sapMColorPalette')
    expect(wrapper.findAll('.sapMColorPaletteSquare')).toHaveLength(15)
    expect(wrapper.get('#palette-swatchCont-paletteColor').attributes('role')).toBe('region')
    expect(wrapper.get('#palette-swatchCont-paletteColor').attributes('aria-label')).toBe('Color Palette - 15 Predefined Colors')
    expect(wrapper.get('.sapMColorPaletteSquare').attributes()).toMatchObject({ 'data-sap-ui-color': 'gold', 'role': 'button', 'aria-label': 'Color 1: Gold' })
    expect(wrapper.vm.getMetadata()).toBe(ui5ColorPaletteMetadata)
  })

  it('fires colorSelect before updating selectedColor and tracks recent colors', async () => {
    const wrapper = mount(Ui5ColorPalette, { props: { id: 'palette-select' } })
    const api = wrapper.vm as unknown as Ui5ColorPalettePublicApi
    const square = wrapper.findAll('.sapMColorPaletteSquare')[1]!

    await square.trigger('click')
    const event = wrapper.emitted('colorSelect')?.[0]?.[0] as { parameters: { value: string, defaultAction: boolean }, getParameter: (name: 'value' | 'defaultAction') => unknown }
    expect(event.parameters).toEqual({ value: 'darkorange', defaultAction: false })
    expect(event.getParameter('value')).toBe('darkorange')
    expect(api.getSelectedColor()).toBe('darkorange')
    expect(api._getRecentColors()).toEqual(['darkorange'])
    expect(wrapper.get('.sapMColorPaletteSquareSelected').attributes('aria-pressed')).toBe('true')
  })

  it('validates and updates the colors and selectedColor properties', () => {
    const wrapper = mount(Ui5ColorPalette, { props: { id: 'palette-config' } })
    const api = wrapper.vm as unknown as Ui5ColorPalettePublicApi
    const colors = ['#123456', '#abcdef']

    api.setColors(colors)
    api.setSelectedColor('#123456')
    expect(api.getColors()).toEqual(colors)
    expect(api.getSelectedColor()).toBe('#123456')
    expect(() => api.setColors(['red'])).toThrow(/minimum 2 and maximum 15/)
    expect(() => api.setSelectedColor('invalid-color-value')).toThrow(/invalid value/)
    expect(ui5ColorPaletteDefaultColors).toHaveLength(15)
  })

  it('keeps recent colors unique, most-recent first, and capped at five', () => {
    const wrapper = mount(Ui5ColorPalette)
    const api = wrapper.vm as unknown as Ui5ColorPalettePublicApi

    for (const color of ['red', 'blue', 'green', 'black', 'white', 'gold', 'blue'])
      api.pushToRecentColors(color)
    expect(api._getRecentColors()).toEqual(['blue', 'gold', 'white', 'black', 'green'])
  })

  it('supports default color and More Colors configuration methods', async () => {
    const wrapper = mount(Ui5ColorPalette, { props: { id: 'palette-config' } })
    const api = wrapper.vm as unknown as Ui5ColorPalettePublicApi

    api._setDefaultColor('red')._setShowDefaultColorButton(true)._setShowMoreColorsButton(true)._setShowRecentColorsSection(true)
    api._setDefaultColor(null)
    expect(api._getDefaultColor()).toBeNull()
    api._setDefaultColor('red')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMColorPaletteDefaultColorBtn').exists()).toBe(true)
    expect(wrapper.find('#palette-config-btnMoreColors').exists()).toBe(true)
    expect(wrapper.find('#palette-config-swatchCont-recentColors').exists()).toBe(true)
  })
})
