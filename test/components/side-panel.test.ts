import type { Ui5SidePanelToggleEvent } from '../../packages/ui5-vue/src/ui5SidePanel'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { createUi5SidePanelToggleEvent, ui5SidePanelCloseIcon, ui5SidePanelExpandIcon, ui5SidePanelNavigationIndex, ui5SidePanelOverflowLayout, ui5SidePanelPixelWidth, ui5SidePanelVisibleItems } from '../../packages/ui5-vue/src/ui5SidePanel'
import Ui5SidePanel from '../../packages/ui5-vue/src/Ui5SidePanel.vue'
import Ui5SidePanelItem from '../../packages/ui5-vue/src/Ui5SidePanelItem.vue'
import { getUi5SidePanelMessage } from '../../packages/ui5-vue/src/ui5SidePanelMessages'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'
import Ui5Title from '../../packages/ui5-vue/src/Ui5Title.vue'

const icons = ['sap-icon://physical-activity', 'sap-icon://addresses', 'sap-icon://building', 'sap-icon://bell', 'sap-icon://calendar']
function sidePanel(props: Record<string, unknown> = {}, count = 3) {
  return mount(Ui5SidePanel, {
    attachTo: document.body,
    props: { id: 'sp', ...props },
    slots: {
      mainContent: () => h('button', { id: 'sp-main' }, 'Main'),
      default: () => Array.from({ length: count }, (_, i) => h(Ui5SidePanelItem, { id: `sp-i${i}`, icon: icons[i], text: `Item ${i + 1}`, enabled: i !== 2 || count < 5 }, () => h(Ui5Text, { id: `sp-c${i}`, text: `Content ${i + 1}` }))),
    },
  })
}
async function settle() {
  await nextTick()
  await nextTick()
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('sap.f.SidePanel helpers', () => {
  it('computes the visible items, the overflow and the pixel widths', () => {
    expect(ui5SidePanelVisibleItems(300, 8, 40)).toBe(6)
    expect(ui5SidePanelVisibleItems(0, 0, 0)).toBe(0)
    expect(ui5SidePanelOverflowLayout(3, 6)).toEqual({ showOverflow: false, maxItems: 3 })
    expect(ui5SidePanelOverflowLayout(10, 2)).toEqual({ showOverflow: true, maxItems: 1 })
    expect(ui5SidePanelPixelWidth('90%', 900)).toBe('810px')
    expect(ui5SidePanelPixelWidth(' 20rem ', 900)).toBe('20rem')
    expect(ui5SidePanelPixelWidth(300 as unknown as string, 900)).toBe('300px')
  })

  it('picks the arrows of the expand and close buttons', () => {
    expect(ui5SidePanelExpandIcon('Right', false)).toBe('sap-icon://navigation-left-arrow')
    expect(ui5SidePanelExpandIcon('Right', true)).toBe('sap-icon://navigation-right-arrow')
    expect(ui5SidePanelExpandIcon('Left', false)).toBe('sap-icon://navigation-right-arrow')
    expect(ui5SidePanelCloseIcon(false, false, 'Right')).toBe('sap-icon://decline')
    expect(ui5SidePanelCloseIcon(true, false, 'Left')).toBe('sap-icon://navigation-left-arrow')
    expect(ui5SidePanelCloseIcon(true, true, 'Right')).toBe('sap-icon://navigation-down-arrow')
  })

  it('navigates like ItemNavigation without cycling and ignores modified arrows', () => {
    expect(ui5SidePanelNavigationIndex({ key: 'ArrowDown' }, 0, 3, 3)).toBe(1)
    expect(ui5SidePanelNavigationIndex({ key: 'ArrowDown' }, 2, 3, 3)).toBe(2)
    expect(ui5SidePanelNavigationIndex({ key: 'ArrowLeft' }, 0, 3, 3)).toBe(0)
    expect(ui5SidePanelNavigationIndex({ key: 'ArrowDown', ctrlKey: true }, 0, 3, 3)).toBeUndefined()
    expect(ui5SidePanelNavigationIndex({ key: 'PageDown' }, 0, 10, 4)).toBe(4)
    expect(ui5SidePanelNavigationIndex({ key: 'End' }, 0, 3, 3)).toBe(2)
    expect(ui5SidePanelNavigationIndex({ key: 'Tab' }, 0, 3, 3)).toBeUndefined()
  })

  it('creates preventable toggle events and generated texts', () => {
    const event = createUi5SidePanelToggleEvent({ id: 'a', key: null, text: 'A', icon: '', enabled: true }, true)
    expect(event.isDefaultPrevented()).toBe(false)
    event.preventDefault()
    expect(event.isDefaultPrevented()).toBe(true)
    expect(getUi5SidePanelMessage('SIDEPANEL_MORE_ACTIONS_TEXT', 'en')).toBe('More Actions')
  })
})

describe('sap.f.SidePanel', () => {
  it('renders the SAPUI5 1.153 main area, action bar and measure helpers', () => {
    const wrapper = sidePanel()
    const root = document.getElementById('sp')!
    expect([...root.children].map(child => child.className)).toEqual(['sapFSPMain', 'sapFSPSide', 'sapFSPMinWidth', 'sapFSPMaxWidth'])
    const aside = root.querySelector('aside')!
    expect(aside.getAttribute('aria-label')).toBe('Side Panel')
    const button = document.getElementById('sp-expandCollapseButton')!
    expect(button.getAttribute('title')).toBe('Expand/Collapse')
    expect(button.getAttribute('aria-expanded')).toBe('false')
    const list = document.getElementById('sp-ActionBarList')!
    expect([...list.classList]).toEqual(['sapFSPActionBarList', 'sapFSPCenteredItems'])
    expect(list.getAttribute('role')).toBe('listbox')
    const lis = [...list.querySelectorAll('li')]
    expect(lis.map(li => li.id)).toEqual(['sp-i0', 'sp-i1', 'sp-i2', 'sp-overflowItem'])
    expect(lis.map(li => li.getAttribute('title'))).toEqual(['Item 1', 'Item 2', 'Item 3', 'More Actions'])
    expect(lis[3]!.getAttribute('aria-haspopup')).toBe('menu')
    expect(lis[0]!.getAttribute('aria-posinset')).toBe('1')
    expect((root.querySelector('.sapFSPMaxWidth') as HTMLElement).style.width).toBe('90%')
    wrapper.unmount()
  })

  it('shows the item texts in the expanded action bar', async () => {
    const wrapper = sidePanel({ actionBarExpanded: true })
    const root = document.getElementById('sp')!
    expect(root.classList).toContain('sapFSPActionBarExpanded')
    expect([...root.querySelectorAll('.sapFSPItemText')].map(span => span.textContent)).toEqual(['Item 1', 'Item 2', 'Item 3', 'More Actions'])
    expect(root.querySelector('li')?.hasAttribute('title')).toBe(false)
    document.getElementById('sp-expandCollapseButton')!.click()
    await settle()
    expect(wrapper.emitted('update:actionBarExpanded')?.at(-1)).toEqual([false])
    expect(root.classList).not.toContain('sapFSPActionBarExpanded')
    wrapper.unmount()
  })

  it('opens and closes the side content of a clicked item and fires toggle', async () => {
    const toggles: Array<[string, boolean]> = []
    const wrapper = sidePanel({ onToggle: (event: Ui5SidePanelToggleEvent) => toggles.push([event.item.id, event.expanded]) })
    document.getElementById('sp-i1')!.querySelector('span')!.click()
    await settle()
    const root = document.getElementById('sp')!
    expect(root.classList).toContain('sapFSPSideContentExpanded')
    expect(document.getElementById('sp-i1')?.getAttribute('aria-selected')).toBe('true')
    const content = root.querySelector('.sapFSPSideContent')!
    expect(content.getAttribute('aria-label')).toBe('Item 2')
    expect(document.getElementById('sp-contentTitle')?.getAttribute('title')).toBe('Item 2')
    expect(content.querySelector('.sapFSPSideContentInner')?.getAttribute('aria-labelledby')).toBe('sp-contentTitle')
    expect(content.querySelector('.sapFSPSideContentHeader > .sapUiIcon')?.getAttribute('aria-label')).toBe('addresses')
    expect(document.getElementById('sp-c1')).not.toBeNull()
    expect(wrapper.emitted('update:selectedItem')?.at(-1)).toEqual(['sp-i1'])

    // Another item closes the first and opens the second.
    document.getElementById('sp-i0')!.click()
    await settle()
    expect(toggles).toEqual([['sp-i1', true], ['sp-i1', false], ['sp-i0', true]])

    document.getElementById('sp-closeButton')!.click()
    await settle()
    expect(root.classList).not.toContain('sapFSPSideContentExpanded')
    expect(toggles.at(-1)).toEqual(['sp-i0', false])
    wrapper.unmount()
  })

  it('keeps the side content closed when toggle is prevented and ignores disabled items', async () => {
    const wrapper = sidePanel({ onToggle: (event: Ui5SidePanelToggleEvent) => event.preventDefault() }, 5)
    document.getElementById('sp-i0')!.click()
    await settle()
    expect(document.getElementById('sp')!.classList).not.toContain('sapFSPSideContentExpanded')
    expect(document.getElementById('sp-i2')!.classList).toContain('sapFSPDisabled')
    wrapper.unmount()
  })

  it('applies selectedItem like setSelectedItem and closes with Escape', async () => {
    const wrapper = sidePanel({ selectedItem: 'sp-i2' })
    await settle()
    expect(document.querySelector('.sapFSPSideContentInner')?.textContent).toBe('Content 3')
    document.getElementById('sp-i2')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await settle()
    expect(document.querySelector('.sapFSPSideContent')).toBeNull()
    expect(document.activeElement?.id).toBe('sp-main')
    wrapper.unmount()
  })

  it('opens a single item with the expand button (no action items)', async () => {
    const wrapper = sidePanel({}, 1)
    const root = document.getElementById('sp')!
    expect(root.classList).toContain('sapFSPSingleItem')
    expect(root.querySelectorAll('li')).toHaveLength(0)
    expect(document.getElementById('sp-expandCollapseButton')?.getAttribute('title')).toBe('Item 1')
    document.getElementById('sp-expandCollapseButton')!.click()
    await settle()
    expect(root.classList).toContain('sapFSPSideContentExpanded')
    expect(document.getElementById('sp-closeButton')?.getAttribute('aria-expanded')).toBe('true')
    expect(document.getElementById('sp-expandCollapseButton')?.hasAttribute('aria-expanded')).toBe(false)
    expect(wrapper.emitted('update:actionBarExpanded')?.at(-1)).toEqual([true])
    wrapper.unmount()
  })

  it('uses an item title slot for the side content header', async () => {
    const wrapper = mount(Ui5SidePanel, {
      attachTo: document.body,
      props: { id: 'sp', selectedItem: 'sp-a' },
      slots: { default: () => [h(Ui5SidePanelItem, { id: 'sp-a', text: 'A', icon: icons[0] }, { default: () => h(Ui5Text, { text: 'A content' }), title: () => h(Ui5Title, { id: 'own-title', text: 'Own title' }) }), h(Ui5SidePanelItem, { id: 'sp-b', text: 'B', icon: icons[1] })] },
    })
    await settle()
    expect(document.getElementById('own-title')?.textContent).toBe('Own title')
    expect(document.querySelector('.sapFSPSideContent')?.getAttribute('aria-label')).toBe('Own title')
    expect(document.querySelector('.sapFSPSideContentInner')?.getAttribute('aria-labelledby')).toBe('own-title')
    wrapper.unmount()
  })

  it('moves items that do not fit into the overflow and navigates with the arrow keys', async () => {
    // Two slots fit: one item and the overflow item.
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('sapFSPSideInner') ? 88 : this.classList.contains('sapFSPOverflowItem') ? 40 : 0
    })
    vi.spyOn(window, 'getComputedStyle').mockImplementation(() => ({ gap: '8px', marginTop: '0px', marginBottom: '0px', width: '0px', direction: 'ltr', getPropertyValue: () => '' }) as unknown as CSSStyleDeclaration)
    const wrapper = sidePanel({}, 5)
    await settle()
    const lis = [...document.querySelectorAll<HTMLElement>('#sp-ActionBarList > li')]
    expect(lis.map(li => li.style.display)).toEqual(['flex', 'none', 'none', 'none', 'none', ''])
    expect(lis[5]!.style.visibility).toBe('visible')
    expect(lis.map(li => li.getAttribute('tabindex'))).toEqual(['0', null, null, null, null, '-1'])
    expect(document.getElementById('sp-ActionBarList')?.getAttribute('tabindex')).toBe('-1')
    lis[0]!.focus()
    lis[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await settle()
    expect(document.activeElement?.id).toBe('sp-overflowItem')
    expect(lis.map(li => li.getAttribute('tabindex'))).toEqual(['-1', null, null, null, null, '0'])
    wrapper.unmount()
  })
})
