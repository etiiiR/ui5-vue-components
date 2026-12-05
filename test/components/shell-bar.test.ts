import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5Avatar from '../../packages/ui5-vue/src/Ui5Avatar.vue'
import { Ui5BadgeCustomData } from '../../packages/ui5-vue/src/ui5BadgeCustomData'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import Ui5OverflowToolbarButton from '../../packages/ui5-vue/src/Ui5OverflowToolbarButton.vue'
import { ui5ShellBarMediaRange, ui5ShellBarNotificationsTooltip, ui5ShellBarTitleControl, ui5ShellBarToolbarControls, ui5ShellBarToolbarPriority } from '../../packages/ui5-vue/src/ui5ShellBar'
import Ui5ShellBar from '../../packages/ui5-vue/src/Ui5ShellBar.vue'
import { getUi5ShellBarMessage } from '../../packages/ui5-vue/src/ui5ShellBarMessages'

const logo = 'https://example.com/logo.png'
function shellBar(props: Record<string, unknown> = {}, listeners: Record<string, unknown> = {}) {
  return mount(Ui5ShellBar, {
    attachTo: document.body,
    props: { id: 'sb', title: 'Application Title', secondTitle: 'Short description', homeIcon: logo, showCopilot: true, showSearch: true, showNotifications: true, showProductSwitcher: true, showNavButton: true, notificationsNumber: '2', ...props, ...listeners },
    slots: {
      default: () => h(Ui5OverflowToolbarButton, { id: 'sb-add', icon: 'sap-icon://action-settings', type: 'Transparent', text: 'Settings' }),
      profile: () => h(Ui5Avatar, { id: 'sb-av', initials: 'UI' }),
    },
  })
}

// jsdom has no layout: report the ShellBar width (Desktop range unless a test overrides it).
let width = 1200
beforeEach(() => {
  width = 1200
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => width)
})
afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('sap.f.ShellBar helpers', () => {
  it('uses the ShellBarRangeSet borders 600, 1024, 1440 and 1920', () => {
    expect([0, 599, 600, 1023, 1024, 1439, 1440, 1919, 1920].map(ui5ShellBarMediaRange)).toEqual(['Phone', 'Phone', 'Tablet', 'Tablet', 'Desktop', 'Desktop', 'LargeDesktop', 'LargeDesktop', 'ExtraLargeDesktop'])
  })

  it('orders the toolbar controls and gives them Low priority (AlwaysOverflow on a phone)', () => {
    expect(ui5ShellBarToolbarControls({ showSearch: true, showCopilot: true, showNotifications: true })).toEqual(['search', 'copilot', 'notifications'])
    expect(ui5ShellBarToolbarControls({ showSearch: false, showCopilot: false, showNotifications: true })).toEqual(['notifications'])
    expect(ui5ShellBarToolbarPriority(false)).toBe('Low')
    expect(ui5ShellBarToolbarPriority(false, 'NeverOverflow')).toBe('NeverOverflow')
    expect(ui5ShellBarToolbarPriority(true, 'NeverOverflow')).toBe('AlwaysOverflow')
  })

  it('shows the title as a MenuButton only for a menu with items and without the menu button', () => {
    expect(ui5ShellBarTitleControl({ title: '', showMenuButton: false, menuItemCount: 2 })).toBeNull()
    expect(ui5ShellBarTitleControl({ title: 'T', showMenuButton: false, menuItemCount: 0 })).toBe('title')
    expect(ui5ShellBarTitleControl({ title: 'T', showMenuButton: false, menuItemCount: 2 })).toBe('megaMenu')
    expect(ui5ShellBarTitleControl({ title: 'T', showMenuButton: true, menuItemCount: 2 })).toBe('title')
  })

  it('adds the notifications number to the tooltip outside the overflow', () => {
    expect(ui5ShellBarNotificationsTooltip('Notifications', '2', false)).toBe('2 Notifications')
    expect(ui5ShellBarNotificationsTooltip('Notifications', '2', true)).toBe('Notifications')
    expect(ui5ShellBarNotificationsTooltip('Notifications', '', false)).toBe('Notifications')
    expect(getUi5ShellBarMessage('SHELLBAR_COPILOT_TOOLTIP', 'en')).toBe('Joule')
    expect(getUi5ShellBarMessage('SHELLBAR_PRODUCTS_TOOLTIP', 'de')).not.toBe('SHELLBAR_PRODUCTS_TOOLTIP')
  })
})

describe('sap.f.ShellBar', () => {
  it('renders the SAPUI5 1.153 banner with the left box, toolbar, profile and product switcher', async () => {
    const wrapper = shellBar()
    await nextTick()
    const root = document.getElementById('sb')!
    expect(root.classList).toContain('sapFShellBarSizeDesktop')
    expect(root.getAttribute('role')).toBe('banner')
    expect(root.getAttribute('aria-label')).toBe('Shell Bar')
    expect([...root.classList]).toEqual(expect.arrayContaining(['sapFShellBar', 'sapFShellBarNotifications', 'sapFShellBarCopilot']))
    expect([...root.children].map(child => child.id || child.className)).toEqual(['sb-titleHidden', 'sapFShellBarOLHB', 'sapFShellBarORHB', 'sb-av', 'sb-productSwitcher'])
    expect(document.getElementById('sb-titleHidden')?.textContent?.trim()).toBe('Application Title')

    const left = root.querySelector('.sapFShellBarOLHB')!
    expect([...left.children].map(child => child.id)).toEqual(['sb-navButton', 'sb-homeIcon', 'sb-additionalBox'])
    expect(document.getElementById('sb-navButton')?.getAttribute('aria-label')).toBe('Navigate Back')
    expect(document.getElementById('sb-homeIcon')?.getAttribute('title')).toBe('Logo')
    expect(document.getElementById('sb-primaryTitle')?.tagName).toBe('H1')
    expect(document.getElementById('sb-secondTitle')?.getAttribute('aria-level')).toBe('2')

    const toolbar = document.getElementById('sb-overflowToolbar')!
    expect(toolbar.getAttribute('role')).toBe('none')
    expect([...toolbar.classList]).toEqual(expect.arrayContaining(['sapFShellBarOTB', 'sapMTBClear', 'sapMTB-Transparent-CTX']))
    expect([...toolbar.querySelectorAll('[data-sapm-overflow-index]')].map(child => child.id)).toEqual(['sb-spacer', 'sb-search', 'sb-copilot', 'sb-notifications', 'sb-add'])
    expect(toolbar.querySelector('[layoutdata]')).toBeNull()

    const avatar = document.getElementById('sb-av')!
    expect([...avatar.classList]).toEqual(expect.arrayContaining(['sapFAvatarXS', 'sapFShellBarProfile']))
    expect(avatar.getAttribute('aria-haspopup')).toBe('menu')
    expect(avatar.getAttribute('title')).toBe('Profile')
    expect(document.getElementById('sb-productSwitcher')?.getAttribute('title')).toBe('My Products')
    wrapper.unmount()
  })

  it('shows the notifications badge with the "<n>Notifications" badge text', async () => {
    const wrapper = shellBar()
    await nextTick()
    const notifications = document.getElementById('sb-notifications')!
    expect(notifications.getAttribute('title')).toBe('2 Notifications')
    expect(notifications.getAttribute('aria-haspopup')).toBe('dialog')
    expect(notifications.querySelector('.sapMBadgeIndicator')?.getAttribute('data-badge')).toBe('2')
    expect(notifications.getAttribute('aria-describedby')).toBe('sb-notifications-badge')
    expect(document.getElementById('sb-notifications-badge')?.textContent).toBe('2Notifications')
    await wrapper.setProps({ notificationsNumber: '5' })
    expect(notifications.querySelector('.sapMBadgeIndicator')?.getAttribute('data-badge')).toBe('5')
    wrapper.unmount()
  })

  it('drops the hidden heading with the menu button and renders the menu as a MenuButton', async () => {
    const withMenuButton = shellBar({ showMenuButton: true })
    expect(document.getElementById('sb-titleHidden')).toBeNull()
    expect(document.getElementById('sb-menuButton')?.getAttribute('aria-haspopup')).toBe('menu')
    withMenuButton.unmount()

    const withMenu = shellBar({ menu: { items: [{ text: 'Application 1' }, { text: 'Application 2' }] } })
    await nextTick()
    const megaMenu = document.getElementById('sb-megaMenu')!
    expect([...megaMenu.classList]).toEqual(expect.arrayContaining(['sapFSHMegaMenu', 'sapMMenuBtn']))
    expect(megaMenu.querySelector('button')?.getAttribute('aria-expanded')).toBe('false')
    expect(document.getElementById('sb-primaryTitle')).toBeNull()
    withMenu.unmount()
  })

  it('fires the press events with the pressed element and toggles Joule', async () => {
    const handlers = { onNavButtonPressed: vi.fn(), onHomeIconPressed: vi.fn(), onCopilotPressed: vi.fn(), onSearchButtonPressed: vi.fn(), onNotificationsPressed: vi.fn(), onProductSwitcherPressed: vi.fn(), onAvatarPressed: vi.fn() }
    const wrapper = shellBar({}, handlers)
    await nextTick()
    document.getElementById('sb-navButton')!.click()
    document.getElementById('sb-search')!.click()
    document.getElementById('sb-notifications')!.click()
    document.getElementById('sb-productSwitcher')!.click()
    document.getElementById('sb-homeIcon')!.click()
    document.getElementById('sb-av')!.click()
    expect(handlers.onNavButtonPressed).toHaveBeenCalledWith({ button: document.getElementById('sb-navButton') })
    expect(handlers.onSearchButtonPressed).toHaveBeenCalledTimes(1)
    expect(handlers.onNotificationsPressed).toHaveBeenCalledTimes(1)
    expect(handlers.onProductSwitcherPressed).toHaveBeenCalledTimes(1)
    expect(handlers.onHomeIconPressed).toHaveBeenCalledWith({ icon: document.getElementById('sb-homeIcon') })
    expect(handlers.onAvatarPressed).toHaveBeenCalledWith({ avatar: document.getElementById('sb-av') })

    const copilot = document.getElementById('sb-copilot')!
    copilot.click()
    await nextTick()
    expect(handlers.onCopilotPressed).toHaveBeenCalledWith({ image: null, button: copilot })
    expect(copilot.classList).toContain('sapFShellBarItemActive')
    copilot.click()
    await nextTick()
    expect(copilot.classList).not.toContain('sapFShellBarItemActive')
    wrapper.unmount()
  })

  it('switches to the phone state below 600px: no second title, no title text, everything in the overflow', async () => {
    width = 400
    {
      const wrapper = shellBar({ menu: { items: [{ text: 'Application 1' }] } })
      await nextTick()
      await nextTick()
      const root = document.getElementById('sb')!
      expect(root.classList).toContain('sapFShellBarSizePhone')
      expect(document.getElementById('sap-ui-invisible-sb-secondTitle')).not.toBeNull()
      // With a title menu the home icon moves into the MenuButton.
      expect(document.getElementById('sap-ui-invisible-sb-homeIcon')).not.toBeNull()
      expect(document.getElementById('sb-megaMenu')?.querySelector('img')?.getAttribute('src')).toBe(logo)
      expect(document.getElementById('sb-megaMenu')?.textContent?.trim()).toBe('')
      wrapper.unmount()
    }
  })
})

describe('sap.m.Button badge text (Button#_updateBadgeInvisibleText)', () => {
  it('describes the badge with "{0} item(s)" texts', async () => {
    const wrapper = mount(Ui5Button, { attachTo: document.body, props: { id: 'bb', text: 'Inbox', customData: [new Ui5BadgeCustomData({ value: 3 })] } })
    await nextTick()
    expect(wrapper.attributes('aria-describedby')).toContain('bb-badge')
    expect(document.getElementById('bb-badge')?.textContent).toBe('3 items')
    await wrapper.setProps({ customData: [new Ui5BadgeCustomData({ value: 10000 })] })
    expect(document.getElementById('bb-badge')?.textContent).toBe('more than 999 items')
    wrapper.unmount()
  })
})
