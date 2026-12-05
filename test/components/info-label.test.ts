import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ui5InfoLabelColorScheme } from '../../packages/ui5-vue/src/ui5InfoLabel'
import Ui5InfoLabel from '../../packages/ui5-vue/src/Ui5InfoLabel.vue'

describe('sap.tnt.InfoLabel', () => {
  it('renders the SAPUI5 1.153 InfoLabel DOM', () => {
    const wrapper = mount(Ui5InfoLabel, { props: { id: 'il', text: 'In progress' } })
    expect(wrapper.classes()).toEqual(['sapTntInfoLabel', 'backgroundColor7'])
    expect(wrapper.get('.sapTntInfoLabelInner > .sapTntInfoLabelText').text()).toBe('In progress')
    expect(wrapper.get('.sapUiPseudoInvisibleText').text()).toBe('Info Label')
  })

  it('maps renderMode, displayOnly, width, color scheme and text direction', () => {
    const wrapper = mount(Ui5InfoLabel, { props: { text: 'X', renderMode: 'Narrow', displayOnly: true, width: '10rem', colorScheme: 3, textDirection: 'RTL', tooltip: 'Tip' } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapTntInfoLabelRenderModeNarrow', 'sapTntInfoLabelDisplayOnly', 'backgroundColor3']))
    expect(wrapper.attributes()).toMatchObject({ style: 'width: 10rem;', title: 'Tip' })
    expect(wrapper.get('.sapTntInfoLabelInner').attributes('dir')).toBe('rtl')
    expect([0, 11, 5].map(ui5InfoLabelColorScheme)).toEqual([7, 7, 5])
  })

  it('describes empty and icon-only labels like the renderer', () => {
    const empty = mount(Ui5InfoLabel)
    expect(empty.classes()).toContain('sapTntInfoLabelNoText')
    expect(empty.get('.sapUiPseudoInvisibleText').text()).toBe('Empty Info Label')
    const iconOnly = mount(Ui5InfoLabel, { props: { id: 'io', icon: 'sap-icon://flag' } })
    expect(iconOnly.classes()).toContain('sapTntInfoLabelWithIcon')
    expect(iconOnly.get('#io-icon').attributes('title')).toBe('Flag')
    expect(iconOnly.get('.sapUiPseudoInvisibleText').text()).toBe('Flag Info Label')
    // With text the icon has no tooltip.
    const withText = mount(Ui5InfoLabel, { props: { id: 'wt', icon: 'sap-icon://accept', text: 'Approved' } })
    expect(withText.get('#wt-icon').attributes('title')).toBe('')
  })
})
