import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5RichTextEditor from '../../packages/ui5-vue/src/Ui5RichTextEditor.vue'

describe('sap.ui.richtexteditor.RichTextEditor', () => {
  it('sanitizes loaded HTML while preserving formatting', async () => {
    const wrapper = mount(Ui5RichTextEditor, {
      props: { value: '<p><strong>Hello</strong><img src="safe.png" onerror="alert(1)"></p>' },
    })
    expect(wrapper.get('.tiptap strong').text()).toBe('Hello')
    expect(wrapper.get('.tiptap img').attributes('onerror')).toBeUndefined()
    await wrapper.setProps({ editable: false })
    expect(wrapper.get('.tiptap').attributes('contenteditable')).toBe('false')
    expect(wrapper.find('[role="toolbar"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('publishes edited HTML and reports committed changes', async () => {
    const wrapper = mount(Ui5RichTextEditor, { props: { value: '<p>Hello</p>' }, attachTo: document.body })
    const editor = wrapper.vm.getNativeApi()!
    editor.commands.setTextSelection({ from: 1, to: 6 })
    editor.commands.toggleBold()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['<p><strong>Hello</strong></p>'])
    await wrapper.get('.tiptap').trigger('blur')
    expect(wrapper.emitted('change')).toEqual([[{ newValue: '<p><strong>Hello</strong></p>' }]])
    wrapper.unmount()
  })
})
