import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Ui5BarcodeScannerButton from '../../packages/ui5-vue/src/Ui5BarcodeScannerButton.vue'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('barcodeScannerButton', () => {
  it('returns manual input when a camera decoder is unavailable', async () => {
    vi.stubGlobal('BarcodeDetector', undefined)
    const wrapper = mount(Ui5BarcodeScannerButton)
    await wrapper.vm.scan()
    await wrapper.get('input').setValue('0123456789012')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('inputLiveUpdate')).toEqual([[{ newValue: '0123456789012' }]])
    expect(wrapper.emitted('scanSuccess')).toEqual([[{ text: '0123456789012', format: '', cancelled: false }]])
    expect(wrapper.find('dialog').exists()).toBe(false)
  })

  it('supports cancellation and application-owned fallback', async () => {
    vi.stubGlobal('BarcodeDetector', undefined)
    const manual = mount(Ui5BarcodeScannerButton)
    await manual.vm.scan()
    manual.vm.cancel()
    expect(manual.emitted('scanSuccess')).toEqual([[{ text: '', format: '', cancelled: true }]])

    const custom = mount(Ui5BarcodeScannerButton, { props: { disableBarcodeInputDialog: true } })
    await custom.vm.scan()
    expect(custom.emitted('customInput')).toEqual([[]])
    expect(custom.find('dialog').exists()).toBe(false)
  })

  it('reads a camera frame, preserves leading zeros, and stops the stream after a successful scan', async () => {
    const detect = vi.fn().mockResolvedValue([{ rawValue: '0123456789012', format: 'ean_13' }])
    const stop = vi.fn()
    const track = { stop }
    const stream = { getTracks: () => [track], getVideoTracks: () => [track] }
    const getUserMedia = vi.fn().mockResolvedValue(stream)
    vi.stubGlobal('BarcodeDetector', class { detect = detect })
    vi.stubGlobal('navigator', { ...navigator, mediaDevices: { getUserMedia } })
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(2)

    const wrapper = mount(Ui5BarcodeScannerButton, { props: { preferFrontCamera: true, frameRate: 24 } })
    await wrapper.vm.scan()
    await flushPromises()

    expect(getUserMedia).toHaveBeenCalledWith({
      audio: false,
      video: { facingMode: { ideal: 'user' }, frameRate: { ideal: 24 } },
    })
    expect(detect).toHaveBeenCalledOnce()
    expect(detect.mock.calls[0]?.[0]).toBeInstanceOf(HTMLVideoElement)
    expect(wrapper.emitted('scanSuccess')).toEqual([[{ text: '0123456789012', format: 'ean_13', cancelled: false }]])
    expect(stop).toHaveBeenCalledOnce()
    expect(wrapper.find('dialog').exists()).toBe(false)
    wrapper.unmount()
  })

  it('releases a stream that arrives after the user cancels the camera request', async () => {
    const stop = vi.fn()
    const getUserMedia = vi.fn()
    let grantCamera!: (stream: { getTracks: () => { stop: typeof stop }[] }) => void
    getUserMedia.mockReturnValue(new Promise((resolve) => {
      grantCamera = resolve
    }))
    const detect = vi.fn()
    vi.stubGlobal('BarcodeDetector', class { detect = detect })
    vi.stubGlobal('navigator', { ...navigator, mediaDevices: { getUserMedia } })

    const wrapper = mount(Ui5BarcodeScannerButton)
    const scanning = wrapper.vm.scan()
    await flushPromises()
    expect(getUserMedia).toHaveBeenCalledOnce()
    wrapper.vm.cancel()
    grantCamera({ getTracks: () => [{ stop }] })
    await scanning

    expect(stop).toHaveBeenCalledOnce()
    expect(detect).not.toHaveBeenCalled()
    expect(wrapper.emitted('scanSuccess')).toEqual([[{ text: '', format: '', cancelled: true }]])
    wrapper.unmount()
  })
})
