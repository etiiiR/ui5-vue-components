import type { Ui5ColorPalettePopoverPublicApi } from '../../packages/ui5-vue/src/ui5ColorPalettePopover'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import Ui5ColorPalettePopover from '../../packages/ui5-vue/src/Ui5ColorPalettePopover.vue'
import { ui5ColorPalettePopoverMetadata } from '../../packages/ui5-vue/src/ui5ColorPalettePopoverMetadata'

describe('ui5 color palette popover', () => {
  afterEach(() => {
    document.body.querySelectorAll('.sapMColorPaletteContainer').forEach(element => element.remove())
    document.body.querySelectorAll('.color-palette-popover-test-opener').forEach(element => element.remove())
  })

  it('matches the SAP property defaults and metadata', () => {
    const wrapper = mount(Ui5ColorPalettePopover)
    const api = wrapper.vm as unknown as Ui5ColorPalettePopoverPublicApi
    expect(api.getMetadata()).toBe(ui5ColorPalettePopoverMetadata)
    expect(api.getColors()).toHaveLength(15)
    expect(api.getDefaultColor()).toBe('')
    expect(api.getShowDefaultColorButton()).toBe(true)
    expect(api.getShowMoreColorsButton()).toBe(true)
    expect(api.getShowRecentColorsSection()).toBe(true)
    expect(api.getDisplayMode()).toBe('Default')
    expect(api.isA('sap.m.ColorPalettePopover')).toBe(true)
  })

  it('opens relative to its control and closes after a palette selection', async () => {
    const anchor = document.createElement('button')
    anchor.className = 'color-palette-popover-test-opener'
    anchor.getBoundingClientRect = () => new DOMRect(40, 30, 120, 32)
    document.body.append(anchor)
    const wrapper = mount(Ui5ColorPalettePopover, { attachTo: document.body, props: { id: 'palette-popover', colors: ['#5899DA', '#E8743B'] } })
    const api = wrapper.vm as unknown as Ui5ColorPalettePopoverPublicApi
    expect(api.openBy(anchor).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    const popup = document.body.querySelector('#palette-popover-colorPalettePopover')
    expect(popup?.getAttribute('role')).toBe('dialog')
    // PopoverRenderer structure on desktop: sapMPopoverWrapper > -popover-cont (sapMPopoverCont) > -popover-scroll > palette
    expect(popup?.querySelector(':scope > .sapMPopoverWrapper > #palette-popover-popover-cont.sapMPopoverCont > #palette-popover-popover-scroll.sapMPopoverScroll > .sapMColorPalette')).not.toBeNull()
    expect((popup as HTMLElement)?.style.left).toBe('40px')
    popup?.querySelector<HTMLElement>('.sapMColorPaletteSquare:nth-child(2)')?.click()
    expect(wrapper.emitted('colorSelect')?.[0]?.[0]).toMatchObject({ type: 'colorSelect', parameters: { value: '#E8743B', defaultAction: false } })
    expect(wrapper.emitted('update:selectedColor')).toEqual([['#E8743B']])
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('#palette-popover-colorPalettePopover')).toBeNull()
    wrapper.unmount()
    anchor.remove()
  })

  it('closes on Escape and restores focus to the opener', async () => {
    const anchor = document.createElement('button')
    anchor.className = 'color-palette-popover-test-opener'
    document.body.append(anchor)
    const wrapper = mount(Ui5ColorPalettePopover, { attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5ColorPalettePopoverPublicApi
    expect(api.openBy(anchor).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    document.body.querySelector('.sapMColorPaletteContainer')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await wrapper.vm.$nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(document.body.querySelector('.sapMColorPaletteContainer')).toBeNull()
    expect(document.activeElement).toBe(anchor)
    wrapper.unmount()
    anchor.remove()
  })

  it('exposes setters, property access, and the ColorPicker selected-color proxy', async () => {
    const wrapper = mount(Ui5ColorPalettePopover)
    const api = wrapper.vm as unknown as Ui5ColorPalettePopoverPublicApi
    api.setColors(['#123456', '#abcdef'])
    api.setSelectedColor('#abcdef')
    api.setShowMoreColorsButton(false)
    expect(api.getColors()).toEqual(['#123456', '#abcdef'])
    expect(api.getProperty('selectedColor')).toBe('#abcdef')
    expect(api.getShowMoreColorsButton()).toBe(false)
    expect(wrapper.emitted('update:colors')).toEqual([[['#123456', '#abcdef']]])
    api.setColorPickerSelectedColor('#123456')
    const anchor = document.createElement('button')
    anchor.className = 'color-palette-popover-test-opener'
    document.body.append(anchor)
    expect(api.openBy({ getDomRef: () => anchor }).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    api.close()
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBeNull()
    wrapper.unmount()
    anchor.remove()
  })

  it('uses the localized COLOR_PALETTE_TITLE, renders the palette in popover mode and closes when tabbing out', async () => {
    const anchor = document.createElement('button')
    anchor.className = 'color-palette-popover-test-opener'
    document.body.append(anchor)
    const wrapper = mount(Ui5ColorPalettePopover, { attachTo: document.body, props: { colors: ['red', 'blue'] } })
    const api = wrapper.vm as unknown as Ui5ColorPalettePopoverPublicApi
    api.openBy(anchor)
    await wrapper.vm.$nextTick()
    const container = document.body.querySelector<HTMLElement>('.sapMColorPaletteContainer')!
    expect(container.getAttribute('aria-label')).toBe('Color Palette')
    expect(container.querySelector('.sapMDialogTitleGroup')).toBeNull()
    const focusable = [...container.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]')]
    focusable.at(-1)?.focus()
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    focusable.at(-1)?.dispatchEvent(tab)
    await wrapper.vm.$nextTick()
    expect(tab.defaultPrevented).toBe(true)
    expect(document.body.querySelector('.sapMColorPaletteContainer')).toBeNull()
    wrapper.unmount()
    anchor.remove()
  })
})
