import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, shallowRef } from 'vue'
import Ui5SideNavigation from '../../packages/ui5-vue/src/Ui5SideNavigation.vue'
import Ui5SideNavigationSearchField from '../../packages/ui5-vue/src/Ui5SideNavigationSearchField.vue'

describe('sideNavigationSearchField', () => {
  it('provides navigation-specific labels and forwards typing and clear events', async () => {
    const value = shallowRef('')
    const wrapper = mount({
      setup: () => () => h(Ui5SideNavigationSearchField, { 'id': 'menu-search', 'value': value.value, 'onUpdate:value': next => value.value = next }),
    })
    try {
      const search = wrapper.getComponent(Ui5SideNavigationSearchField)
      const input = wrapper.get('input')
      expect(input.attributes('placeholder')).toBe('Find in Navigation')
      expect(input.attributes('aria-labelledby')).toBe('menu-search-navigation-label')
      expect(wrapper.get('#menu-search-navigation-label').text()).toBe('Side navigation filter')
      expect(input.attributes('aria-describedby')).toContain('menu-search-navigation-description')
      await input.setValue('Reports')
      expect(search.emitted('liveChange')).toEqual([[{ newValue: 'Reports' }]])
      await wrapper.get('.sapMSFR').trigger('click')
      expect(search.emitted('search')?.at(-1)?.[0]).toMatchObject({ clearButtonPressed: true, query: '' })
    }
    finally {
      wrapper.unmount()
    }
  })

  it('restores focus on expansion when the navigation retained focus', async () => {
    const wrapper = mount(Ui5SideNavigation, {
      attachTo: document.body,
      slots: { filterSection: () => h(Ui5SideNavigationSearchField) },
    })
    try {
      const input = wrapper.get('input').element
      input.focus()
      expect(document.activeElement).toBe(input)
      await wrapper.setProps({ expanded: false })
      expect(document.activeElement).toBe(wrapper.element)
      expect(wrapper.get('.sapTntSideNavigationFilterSection').isVisible()).toBe(false)
      await wrapper.setProps({ expanded: true })
      await flushPromises()
      expect(document.activeElement).toBe(input)
    }
    finally {
      wrapper.unmount()
    }
  })
})
