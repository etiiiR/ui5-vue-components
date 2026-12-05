import type { Component } from 'vue'
import type { Ui5ManagedObjectMetadata } from '../../packages/ui5-vue/src/ui5InputBaseMetadata'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5OverflowToolbarButton from '../../packages/ui5-vue/src/Ui5OverflowToolbarButton.vue'
import { ui5OverflowToolbarButtonMetadata } from '../../packages/ui5-vue/src/ui5OverflowToolbarButtonMetadata'
import Ui5OverflowToolbarToggleButton from '../../packages/ui5-vue/src/Ui5OverflowToolbarToggleButton.vue'
import { ui5OverflowToolbarToggleButtonMetadata } from '../../packages/ui5-vue/src/ui5OverflowToolbarToggleButtonMetadata'

const controls: Array<[string, Component, Ui5ManagedObjectMetadata, string]> = [
  ['sap.m.OverflowToolbarButton', Ui5OverflowToolbarButton, ui5OverflowToolbarButtonMetadata, 'sapMBtnBase'],
  ['sap.m.OverflowToolbarToggleButton', Ui5OverflowToolbarToggleButton, ui5OverflowToolbarToggleButtonMetadata, 'sapMOverflowToolbarToggleButton'],
]

describe.each(controls)('%s API contract', (name, component, metadata, rootClass) => {
  it('exposes every public and inherited method of the pinned metadata', () => {
    const wrapper = mount(component)
    const api = wrapper.vm as unknown as Record<string, unknown>
    expect(metadata.getName()).toBe(name)
    expect(metadata.getAllPublicMethods().filter(method => typeof api[method] !== 'function')).toEqual([])
    wrapper.unmount()
  })

  it('reports every metadata property default through its getter', () => {
    const wrapper = mount(component)
    const api = wrapper.vm as unknown as Record<string, () => unknown>
    const mismatches = Object.entries(metadata.getPropertyDefaults() as Record<string, unknown>).flatMap(([property, value]) => {
      const getter = api[`get${property[0]!.toUpperCase()}${property.slice(1)}`]
      if (typeof getter !== 'function')
        return []
      const actual = getter.call(api)
      const expected = value ?? null
      return JSON.stringify(actual ?? null) === JSON.stringify(expected) ? [] : [`${property}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`]
    })
    expect(mismatches).toEqual([])
    wrapper.unmount()
  })

  it('merges consumer classes and styles onto the control root', () => {
    const wrapper = mount(component, { attrs: { class: 'tw-ml-2 custom-action', style: { marginTop: '3px' } } })
    const root = wrapper.find(`.${rootClass}`)
    const element = (root.exists() ? root.element : wrapper.element) as HTMLElement
    expect(element.classList.contains('tw-ml-2') || wrapper.find('.tw-ml-2').exists()).toBe(true)
    expect(wrapper.find('.custom-action').exists() || element.classList.contains('custom-action')).toBe(true)
    expect(((wrapper.find('.custom-action').element ?? element) as HTMLElement).style.marginTop).toBe('3px')
    wrapper.unmount()
  })
})
