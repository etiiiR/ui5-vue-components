import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'

const { hyphenateUi5Text } = vi.hoisted(() => ({ hyphenateUi5Text: vi.fn<(text: string) => Promise<string>>() }))

vi.mock('../../packages/ui5-vue/src/utils/ui5Hyphenation', () => ({ hyphenateUi5Text }))

describe('sap.m.Text hyphenation', () => {
  beforeEach(() => {
    vi.stubGlobal('CSS', { supports: () => false })
    hyphenateUi5Text.mockReset()
    hyphenateUi5Text.mockImplementation(async text => text.replace('internationalization', 'inter\u00ADnationalization'))
  })

  afterEach(() => vi.unstubAllGlobals())

  it('uses the asynchronous hyphenated text only when wrappingType is Hyphenated', async () => {
    const wrapper = mount(Ui5Text, {
      props: { text: 'Extraordinaryinternationalization', wrappingType: 'Hyphenated' },
    })

    await flushPromises()

    expect(hyphenateUi5Text).toHaveBeenCalledWith('Extraordinaryinternationalization')
    expect(wrapper.text()).toBe('Extraordinaryinter\u00ADnationalization')

    await wrapper.setProps({ wrappingType: 'Normal' })
    await flushPromises()
    expect(wrapper.text()).toBe('Extraordinaryinternationalization')
  })

  it('ignores an older hyphenation result after the text changes', async () => {
    let resolveOldText!: (value: string) => void
    hyphenateUi5Text.mockImplementationOnce(() => new Promise(resolve => resolveOldText = resolve))
    hyphenateUi5Text.mockImplementationOnce(async text => `${text}\u00ADcurrent`)

    const wrapper = mount(Ui5Text, {
      props: { text: 'old text', wrappingType: 'Hyphenated' },
    })
    const api = wrapper.vm as unknown as { setText: (text: string) => unknown }
    await flushPromises()
    api.setText('new text')
    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(hyphenateUi5Text).toHaveBeenCalledTimes(2)
    expect(wrapper.text()).toBe('new text\u00ADcurrent')
    resolveOldText('old\u00ADresult')
    await flushPromises()
    expect(wrapper.text()).toBe('new text\u00ADcurrent')
  })
})
