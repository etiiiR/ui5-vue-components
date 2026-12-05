import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5Avatar from '../../packages/ui5-vue/src/Ui5Avatar.vue'

describe('sap.m.Avatar', () => {
  it('renders SAP size, shape, accent and valid initials defaults', () => {
    const wrapper = mount(Ui5Avatar, { props: { initials: 'JD' } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapFAvatar', 'sapFAvatarS', 'sapFAvatarCircle', 'sapFAvatarColorAccent6', 'sapFAvatarInitials']))
    expect(wrapper.find('.sapFAvatarInitialsHolder').text()).toBe('JD')
    expect(wrapper.attributes('role')).toBe('img')
  })

  it('shows the shape-specific placeholder for invalid initials and honors custom sizing', () => {
    const wrapper = mount(Ui5Avatar, { props: { initials: 'J.D.', displayShape: 'Square', displaySize: 'Custom', customDisplaySize: '5rem', customFontSize: '2rem' } })
    expect(wrapper.classes()).toContain('sapFAvatarSquare')
    expect(wrapper.find('.sapFAvatarTypeIcon').exists()).toBe(true)
    expect(wrapper.element.getAttribute('style')).toContain('width: 5rem')
    expect(wrapper.element.getAttribute('style')).toContain('font-size: 2rem')
  })

  it('renders an image over its fallback and swaps the type class on load error', async () => {
    const images: Array<{ src: string, onerror: (() => void) | null }> = []
    vi.stubGlobal('Image', class {
      src = ''
      onerror: (() => void) | null = null
      constructor() {
        images.push(this)
      }
    })
    const wrapper = mount(Ui5Avatar, { props: { src: '/avatar.png', initials: 'AB', imageFitType: 'Contain' } })
    expect(wrapper.classes()).toContain('sapFAvatarImage')
    expect(wrapper.get('.sapFAvatarImageContain').attributes('style')).toContain('url(')
    expect(wrapper.get('.sapFAvatarInitialsHolder').text()).toBe('AB')
    images.at(-1)!.onerror!()
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapFAvatarInitials')
    expect(wrapper.classes()).not.toContain('sapFAvatarImage')
    vi.unstubAllGlobals()
  })

  it('renders the SAP icon control markup, aria label text and badge', () => {
    const icon = mount(Ui5Avatar, { props: { id: 'a', src: 'sap-icon://employee' } })
    expect(icon.attributes()).toMatchObject({ 'role': 'img', 'aria-label': 'Avatar' })
    expect(icon.get('#a-icon').attributes()).toMatchObject({ 'role': 'presentation', 'aria-hidden': 'true', 'aria-label': 'Image placeholder', 'class': 'sapUiIcon sapFAvatarTypeIcon sapUiIconMirrorInRTL' })
    const badge = mount(Ui5Avatar, { props: { id: 'b', initials: 'JD', badgeIcon: 'sap-icon://edit', badgeValueState: 'Error', badgeIconColor: 'Accent3', onPress: () => undefined } })
    expect(badge.attributes('aria-label')).toBe('Avatar Edit JD')
    expect(badge.classes()).toEqual(expect.arrayContaining(['sapFAvatarError', 'sapFAvatarBadgeColorAccent3']))
    expect(badge.get('.sapFAvatarBadgeIconActiveArea').attributes('style')).toBe('font-size: 3rem;')
    expect(badge.get('#b-badge .sapUiIconTitle').attributes('title')).toBe('Edit')
    const three = mount(Ui5Avatar, { props: { initials: 'WWW' } })
    expect(three.get('.sapFAvatarTypeIcon').classes()).toContain('sapFAvatarHiddenIcon')
    expect(three.get('.sapFAvatarInitialsHolder').text()).toBe('WWW')
    const disabled = mount(Ui5Avatar, { props: { initials: 'JD', enabled: false, tooltip: 'Tip' } })
    expect(disabled.attributes()).toMatchObject({ 'disabled': 'disabled', 'title': 'Tip', 'aria-label': 'Tip' })
    expect(disabled.attributes('role')).toBeUndefined()
  })

  it('opens the detail box on press and labels initials through an invisible text', async () => {
    const wrapper = mount(Ui5Avatar, { attachTo: document.body, props: { id: 'd', src: '/photo.png', detailBox: { imageContent: [{ imageSrc: '/photo.png', title: 'Photo' }] }, ariaLabelledBy: ['lbl'], initials: 'AB' } })
    expect(wrapper.attributes('role')).toBe('button')
    expect(wrapper.attributes('aria-labelledby')).toBe('lbl d-InvisibleText')
    expect(document.getElementById('d-InvisibleText')?.textContent).toBe('AB')
    expect(wrapper.find('.sapFAvatarBadgeIcon').exists()).toBe(true)
    await wrapper.trigger('click')
    expect(document.querySelector('.sapMLightBox')).not.toBeNull()
    wrapper.unmount()
  })

  it('fires press for pointer and keyboard, supports managed setters and blocks disabled activation', async () => {
    const wrapper = mount(Ui5Avatar, { props: { initials: 'AB', onPress: () => undefined } })
    expect(wrapper.attributes('role')).toBe('button')
    expect(wrapper.attributes('tabindex')).toBe('0')
    await wrapper.trigger('click')
    await wrapper.trigger('keydown', { key: 'Enter' })
    await wrapper.trigger('keyup', { key: 'Enter' })
    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(3)
    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keydown', { key: 'Escape' })
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(3)
    wrapper.vm.setDisplaySize('M')
    expect(wrapper.emitted('update:displaySize')).toEqual([['M']])

    const disabled = mount(Ui5Avatar, { props: { enabled: false, onPress: () => undefined } })
    await disabled.trigger('click')
    expect(disabled.emitted('press')).toBeUndefined()
    expect(disabled.attributes('tabindex')).toBeUndefined()
  })

  it('supports decorative ARIA, described-by and popup semantics', () => {
    const wrapper = mount(Ui5Avatar, { props: { decorative: true, ariaDescribedBy: ['help'], ariaHasPopup: 'Dialog' } })
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.attributes('aria-describedby')).toBe('help')
    expect(wrapper.attributes('aria-haspopup')).toBe('dialog')
  })
})
