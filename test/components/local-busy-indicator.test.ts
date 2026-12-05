import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5LocalBusyIndicator from '../../packages/ui5-vue/src/Ui5LocalBusyIndicator.vue'

describe('ui5LocalBusyIndicator', () => {
  it('uses the SAPUI5 animated three-dot markup and progressbar accessibility', () => {
    const wrapper = mount(Ui5LocalBusyIndicator)

    expect(wrapper.classes()).toContain('sapUiLocalBusyIndicatorFade')
    expect(wrapper.get('.sapUiLocalBusyIndicatorAnimation').classes()).toContain('sapUiLocalBusyIndicatorAnimStandard')
    expect(wrapper.findAll('.sapUiLocalBusyIndicatorAnimation > div')).toHaveLength(3)
    expect(wrapper.attributes()).toMatchObject({
      'role': 'progressbar',
      'tabindex': '0',
      'aria-label': 'Busy',
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      'aria-valuetext': 'Busy',
    })
  })

  it('maps the SAP size values to their matching theme classes', () => {
    const small = mount(Ui5LocalBusyIndicator, { props: { size: 'Small' } })
    const large = mount(Ui5LocalBusyIndicator, { props: { size: 'Large' } })
    const section = mount(Ui5LocalBusyIndicator, { props: { size: 'Section' } })

    expect(small.classes()).toContain('sapUiLocalBusyIndicatorSizeMedium')
    expect(small.get('.sapUiLocalBusyIndicatorAnimation').classes()).toContain('sapUiLocalBusyIndicatorAnimSmall')
    expect(large.classes()).toContain('sapUiLocalBusyIndicatorSizeBig')
    expect(large.classes()).toContain('sapUiLocalBusyIndicatorShowContainer')
    expect(large.get('.sapUiLocalBusyIndicatorAnimation').classes()).toContain('sapUiLocalBusyIndicatorAnimStandard')
    expect(section.classes()).toContain('sapUiLocalBusyIndicatorSizeSection')
    expect(section.classes()).toContain('sapUiLocalBusyIndicatorShowContainer')
  })
})
