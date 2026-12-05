import type { ODataTableVariantCollection } from '../../packages/ui5-vue/src/ui5ODataTableVariants'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import Ui5ODataTableVariants from '../../packages/ui5-vue/src/Ui5ODataTableVariants.vue'
import Ui5VariantManagement from '../../packages/ui5-vue/src/Ui5VariantManagement.vue'
import { useODataTableSettings } from '../../packages/ui5-vue/src/useODataTableSettings'

const fields = [
  { key: 'Name', path: 'Name', label: 'Name', edmType: 'Edm.String' },
  { key: 'Count', path: 'Count', label: 'Count', edmType: 'Edm.Int32' },
]

const saved: ODataTableVariantCollection = {
  defaultKey: 'preferred',
  items: [{
    key: 'preferred',
    name: 'Preferred',
    state: {
      columns: [{ key: 'Count', visible: true }, { key: 'Name', visible: false }],
      sorters: [{ path: 'Count', descending: true }],
      groupPath: 'Count',
      widths: { Count: '160px' },
      filters: { Name: 'Print' },
    },
  }],
}

describe('metadata table variants', () => {
  it('restores a default before metadata arrives and ignores obsolete sort and filter paths', async () => {
    const available = ref<typeof fields>([])
    const settings = useODataTableSettings(available)
    const wrapper = mount(Ui5ODataTableVariants, { props: { modelValue: saved, settings } })
    try {
      expect(wrapper.vm.selectedKey).toBe('preferred')
      expect(settings.getState()).toEqual(saved.items[0]?.state)
      expect(settings.appliedSorters.value).toEqual([])
      expect(settings.querySorters.value).toEqual([])
      available.value = [fields[0]!]
      await flushPromises()
      expect(settings.filters.value).toMatchObject([{ path: 'Name', value1: 'Print' }])
      expect(settings.appliedSorters.value).toEqual([])
      available.value = fields
      expect(settings.appliedSorters.value).toEqual([{ path: 'Count', descending: true }])
      expect(settings.groupPath.value).toBe('Count')
      expect(settings.widths.value.Count).toBe('160px')
      expect(settings.columns.value.map(({ field, visible }) => [field.key, visible])).toEqual([['Count', true], ['Name', false]])
      expect(wrapper.vm.select('removed')).toBe(false)
      expect(wrapper.vm.select('standard')).toBe(true)
      expect(settings.getState()).toEqual({ columns: [], sorters: [], filters: {} })
      expect(settings.groupPath.value).toBeUndefined()
      expect(settings.widths.value).toEqual({})
      expect(wrapper.vm.modified).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('saves a new view from the native dialog and restores snapshots independently of live settings', async () => {
    const settings = useODataTableSettings(fields)
    const wrapper = mount(Ui5ODataTableVariants, { attachTo: document.body, props: { settings } })
    try {
      settings.setFilters({ Name: 'Print' })
      settings.sort(fields[1]!, true)
      settings.group(fields[0]!, true)
      settings.setWidth(fields[1]!, 146)
      expect(wrapper.vm.modified).toBe(true)
      const native = wrapper.findComponent(Ui5VariantManagement)
      native.vm.openSaveAsDialog()
      await flushPromises()
      const input = document.querySelector<HTMLInputElement>('[id$="-save-as-name-inner"]')!
      input.value = 'Print first'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      await flushPromises()
      const entry = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as ODataTableVariantCollection
      const first = entry.items[0]!
      expect(first).toMatchObject({ name: 'Print first', state: { filters: { Name: 'Print' }, sorters: [{ path: 'Count', descending: true }], groupPath: 'Name', widths: { Count: '146px' } } })
      expect(wrapper.vm.selectedKey).toBe(first.key)
      settings.setWidth(fields[1]!, 200)
      expect(wrapper.vm.modified).toBe(true)
      expect(first.state.widths?.Count).toBe('146px')
      settings.setWidth(fields[1]!, 146)
      expect(wrapper.vm.modified).toBe(false)
      settings.group(fields[0]!, false)
      expect(wrapper.vm.modified).toBe(true)
      settings.setFilters({ Name: 'Other' })
      expect(wrapper.vm.modified).toBe(true)
      expect(first.state.filters).toEqual({ Name: 'Print' })
      wrapper.vm.select(first.key)
      expect(settings.filterValues.value).toEqual({ Name: 'Print' })
      expect(settings.querySorters.value.map(sorter => sorter.path)).toEqual(['Name', 'Count'])
      expect(wrapper.vm.modified).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('applies the native Manage changes atomically, including deletion of the current default', async () => {
    const settings = useODataTableSettings(fields)
    const wrapper = mount(Ui5ODataTableVariants, { props: { settings, modelValue: saved } })
    try {
      wrapper.findComponent(Ui5VariantManagement).vm.$emit('manage', { parameters: { deleted: ['preferred'], def: 'standard' } })
      await flushPromises()
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([{ items: [], defaultKey: undefined }])
      expect(wrapper.vm.selectedKey).toBe('standard')
      expect(settings.filters.value).toEqual([])
    }
    finally {
      wrapper.unmount()
    }
  })
  it('changes the default in Manage while preserving the active view', async () => {
    const settings = useODataTableSettings(fields)
    const wrapper = mount(Ui5ODataTableVariants, {
      props: { settings, modelValue: { items: saved.items } },
    })
    try {
      wrapper.findComponent(Ui5VariantManagement).vm.$emit('manage', { parameters: { def: 'preferred', renamed: [{ key: 'preferred', name: 'Preferred categories' }] } })
      await flushPromises()
      const collection = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as ODataTableVariantCollection
      expect(collection.defaultKey).toBe('preferred')
      expect(collection.items[0]?.name).toBe('Preferred categories')
      expect(wrapper.vm.selectedKey).toBe('standard')
      expect(settings.filters.value).toEqual([])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('compares and saves the captured filter bar state and applies views automatically', async () => {
    const settings = useODataTableSettings(fields)
    const staged = ref<Record<string, string>>({})
    const captureState = () => ({ ...settings.getState(), filters: { ...staged.value } })
    const wrapper = mount(Ui5ODataTableVariants, { props: { settings, captureState, supportApplyAutomatically: true } })
    try {
      expect(wrapper.vm.modified).toBe(false)
      // A staged filter bar value marks the view modified (SmartVariantManagement / FilterBar#fireFilterChange).
      staged.value = { Name: 'Print' }
      expect(wrapper.vm.modified).toBe(true)
      expect(wrapper.findComponent(Ui5VariantManagement).props('supportApplyAutomatically')).toBe(true)
      wrapper.findComponent(Ui5VariantManagement).vm.$emit('save', { parameters: { name: 'Print', overwrite: false, execute: true } })
      await flushPromises()
      const entry = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as ODataTableVariantCollection
      expect(entry.items[0]).toMatchObject({ name: 'Print', executeOnSelect: true, state: { filters: { Name: 'Print' } } })
      await wrapper.setProps({ modelValue: entry })
      wrapper.vm.select('standard')
      expect(wrapper.emitted('select')?.at(-1)?.[0]).toEqual({ key: 'standard', executeOnSelect: false })
      wrapper.vm.select(entry.items[0]!.key)
      expect(wrapper.emitted('select')?.at(-1)?.[0]).toEqual({ key: entry.items[0]!.key, executeOnSelect: true })
      expect(settings.filterValues.value).toEqual({ Name: 'Print' })
      // Manage Views: Apply Automatically switched off.
      wrapper.findComponent(Ui5VariantManagement).vm.$emit('manage', { parameters: { exe: [{ key: entry.items[0]!.key, exe: false }] } })
      await flushPromises()
      const managed = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as ODataTableVariantCollection
      expect(managed.items[0]?.executeOnSelect).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('searches for an initial default view with Apply Automatically', () => {
    const settings = useODataTableSettings(fields)
    const collection: ODataTableVariantCollection = { defaultKey: 'auto', items: [{ key: 'auto', name: 'Auto', executeOnSelect: true, state: { columns: [], sorters: [], filters: { Name: 'A' } } }] }
    const wrapper = mount(Ui5ODataTableVariants, { props: { modelValue: collection, settings, supportApplyAutomatically: true } })
    expect(wrapper.emitted('select')?.[0]?.[0]).toEqual({ key: 'auto', executeOnSelect: true })
    wrapper.unmount()
  })
})
