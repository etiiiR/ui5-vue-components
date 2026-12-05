import type { Ui5LightBoxPublicApi } from '../../packages/ui5-vue/src/ui5LightBox'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5LightBox from '../../packages/ui5-vue/src/Ui5LightBox.vue'

describe('sap.m.LightBox', () => {
  it('reports destruction start separately from completed destruction', () => {
    const wrapper = mount(Ui5LightBox, { props: {
      imageContent: [{ imageSrc: '/image.png', title: 'Preview' }],
      open: true,
    } })
    const api = wrapper.vm as unknown as Ui5LightBoxPublicApi

    expect(api.isDestroyStarted()).toBe(false)
    expect(api.isDestroyed()).toBe(false)
    expect(api.getDomRef()).not.toBeNull()

    api.destroy()

    expect(api.isDestroyStarted()).toBe(true)
    expect(api.isDestroyed()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    api.destroy()
    wrapper.unmount()
  })
})

describe('sap.m.LightBox rendering', () => {
  function stubImage(width: number, height: number, fail = false) {
    class FakeImage {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      naturalWidth = width
      naturalHeight = height
      get src() {
        return ''
      }

      set src(_value: string) {
        queueMicrotask(() => fail ? this.onerror?.() : this.onload?.())
      }
    }
    vi.stubGlobal('Image', FakeImage)
  }

  it('renders LightBoxRenderer markup with block layer, invisible text and focus fences', async () => {
    stubImage(100, 100)
    const wrapper = mount(Ui5LightBox, { props: { id: 'lb', imageContent: [{ imageSrc: '/a.png', title: 'Cat', subtitle: 'Sub' }], open: true } })
    await flushPromises()
    const root = document.getElementById('lb')!
    expect(root.className).toContain('sapMLightBox')
    expect(root.classList).toContain('sapMLightBoxTwoLines')
    expect(root.getAttribute('aria-labelledby')).toBe('lb-invisiblePopupText')
    expect(document.getElementById('lb-invisiblePopupText')?.textContent).toContain('Cat')
    expect(document.getElementById('lb-firstfe')?.getAttribute('role')).toBe('none')
    expect(document.getElementById('lb-closeButton')).not.toBeNull()
    expect(root.style.width).toBe('320px')
    expect(root.style.height).toBe('288px')
    expect(root.classList).toContain('sapMLightBoxMinSize')
    expect(root.querySelector('.sapMLightBoxImageContainerTwoLines .sapMImg')).not.toBeNull()
    const blockLayer = document.getElementById('sap-ui-blocklayer-popup')!
    expect(root.nextElementSibling).toBe(blockLayer)
    blockLayer.click()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('scales large images to the viewport and shows the IllustratedMessage on load errors', async () => {
    stubImage(4000, 2000)
    window.innerWidth = 1024
    window.innerHeight = 768
    const wrapper = mount(Ui5LightBox, { props: { id: 'big', imageContent: [{ imageSrc: '/b.png', title: 'Big' }], open: true } })
    await flushPromises()
    const root = document.getElementById('big')!
    // availableWidth = 1024 - 64 = 960, scale 4000x2000 -> 960x480; height + 48px footer.
    expect(root.style.width).toBe('960px')
    expect(root.style.height).toBe('528px')
    expect(root.classList).toContain('sapMLightBoxTopCornersRadius')
    wrapper.unmount()
    stubImage(0, 0, true)
    const failed = mount(Ui5LightBox, { props: { id: 'bad', imageContent: [{ imageSrc: '/c.png', title: 'Bad' }], open: true } })
    await flushPromises()
    const errorRoot = document.getElementById('bad')!
    expect(errorRoot.classList).toContain('sapMLightBoxError')
    expect(errorRoot.style.width).toBe('auto')
    expect(errorRoot.querySelector('.sapMLightBoxErrorContainer .sapMIllustratedMessage')).not.toBeNull()
    failed.unmount()
    vi.unstubAllGlobals()
  })
})
