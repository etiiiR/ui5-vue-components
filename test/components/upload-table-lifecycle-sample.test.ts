import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import UploadTableLifecycleSample from '../../src/samples/UploadTableLifecycleSample.vue'

it('validates files, reports progress, and supports cancellation, retry and deletion', async () => {
  vi.useFakeTimers()
  const wrapper = mount(UploadTableLifecycleSample, { attachTo: document.body })
  async function choose(file: File) {
    const input = wrapper.get('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    await flushPromises()
  }
  const file = new File(['fixture'], 'Order.pdf', { type: 'application/pdf' })
  const action = (text: string) => wrapper.findAll('button').find(button => button.text() === text)!
  try {
    await choose(new File(['fixture'], 'notes.txt', { type: 'text/plain' }))
    expect(wrapper.get('[role="alert"]').text()).toContain('choose a PDF file')

    await choose(file)
    await vi.advanceTimersByTimeAsync(240)
    expect(wrapper.text()).toContain('25%')
    await action('Cancel').trigger('click')
    expect(wrapper.get('[role="status"]').text()).toContain('Order.pdf cancelled')

    await action('Retry').trigger('click')
    await vi.advanceTimersByTimeAsync(960)
    expect(wrapper.get('[role="status"]').text()).toContain('HTTP 503')

    await action('Retry').trigger('click')
    await vi.advanceTimersByTimeAsync(960)
    expect(wrapper.get('[role="status"]').text()).toContain('Order.pdf uploaded')
    expect(wrapper.text()).toContain('100%')
    await action('Delete').trigger('click')
    expect(wrapper.text()).not.toContain('100%')
    expect(wrapper.get('[role="status"]').text()).toContain('Order.pdf deleted')
  }
  finally {
    wrapper.unmount()
    vi.useRealTimers()
  }
})
