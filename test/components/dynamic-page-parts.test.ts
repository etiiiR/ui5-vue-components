import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5DynamicPage from '../../packages/ui5-vue/src/Ui5DynamicPage.vue'
import Ui5DynamicPageAccessibleLandmarkInfo from '../../packages/ui5-vue/src/Ui5DynamicPageAccessibleLandmarkInfo.vue'
import Ui5DynamicPageHeader from '../../packages/ui5-vue/src/Ui5DynamicPageHeader.vue'
import Ui5DynamicPageTitle from '../../packages/ui5-vue/src/Ui5DynamicPageTitle.vue'

it('switches title aggregations, emits the expansion state, and keeps actions independent of toggling', async () => {
  const wrapper = mount(Ui5DynamicPageTitle, {
    props: { id: 'order-title', toggleEnabled: true, areaShrinkRatio: '2:4:8', ariaDescribedBy: ['order-description'] },
    slots: {
      expandedHeading: '<h1>Order details</h1>',
      snappedHeading: '<h1>Order 21</h1>',
      expandedContent: '<span class="wide-value">Extended status</span>',
      snappedContent: '<span class="short-value">Status</span>',
      actions: () => h('button', { id: 'edit-order' }, 'Edit'),
    },
  })
  try {
    // DynamicPageTitleRenderer: the state wrappers are hidden with sapUiHidden (snapped heading first).
    expect(wrapper.get('#order-title-expand-heading-wrapper').classes()).not.toContain('sapUiHidden')
    expect(wrapper.get('#order-title-snapped-heading-wrapper').classes()).toContain('sapUiHidden')
    expect(wrapper.get<HTMLElement>('#order-title-mainActions').element.style.flexShrink).toBe('4')
    // The static "Toggle header" text first, then the own descriptions.
    expect(wrapper.get('[role="button"]').attributes('aria-describedby')).toBe('order-title-toggleHeaderText order-description')
    expect(document.getElementById('order-title-toggleHeaderText')?.textContent).toBe('Toggle header')
    await wrapper.get('#edit-order').trigger('click')
    expect(wrapper.emitted('stateChange')).toBeUndefined()
    await wrapper.get('[role="button"]').trigger('keydown', { key: 'Enter' })
    expect(wrapper.get('[role="button"]').attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('#order-title-expand-wrapper').classes()).toContain('sapUiHidden')
    expect(wrapper.get('#order-title-snapped-wrapper').classes()).not.toContain('sapUiHidden')
    expect(wrapper.get('#order-title-snapped-heading-wrapper').classes()).not.toContain('sapUiHidden')
    expect(wrapper.emitted('stateChange')?.[0]?.[0]).toMatchObject({ parameters: { isExpanded: false } })
  }
  finally {
    wrapper.unmount()
  }
})

it('moves navigation actions at 1280px and uses the snapped mobile title on a narrow screen', async () => {
  const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1280)
  const wrapper = mount(Ui5DynamicPageTitle, {
    props: { expanded: false },
    slots: { heading: '<h1>Desktop</h1>', navigationActions: '<button>Back</button>', snappedTitleOnMobile: '<h2>Mobile</h2>' },
  })
  try {
    await nextTick()
    const action = wrapper.get('button').element
    expect(action.closest('[id$="-mainNavigationArea"]')).not.toBeNull()
    width.mockReturnValue(1279)
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(wrapper.get('button').element).toBe(action)
    // Below 1280px the navigation actions stay in the main area unless there are breadcrumbs or actions.
    expect(action.closest('[id$="-mainNavigationArea"]')).not.toBeNull()
    width.mockReturnValue(480)
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(wrapper.get('[id$="-main"]').classes()).toContain('sapUiHidden')
    expect(wrapper.get('[id$="-snapped-title-on-mobile-wrapper"]').classes()).not.toContain('sapUiHidden')
  }
  finally {
    wrapper.unmount()
    width.mockRestore()
  }
})

it('pins and collapses a standalone header', async () => {
  const wrapper = mount(Ui5DynamicPageHeader, {
    props: { id: 'filters', collapsible: true, backgroundDesign: 'Solid' },
    slots: { content: '<input aria-label="Number">' },
  })
  try {
    expect(wrapper.classes()).toContain('sapFDynamicPageHeaderSolid')
    await wrapper.get('#filters-pinBtn').trigger('click')
    expect(wrapper.get('#filters-pinBtn').attributes('aria-pressed')).toBe('true')
    await wrapper.get('#filters-collapseBtn').trigger('click')
    expect(wrapper.get('input').isVisible()).toBe(false)
    expect(wrapper.emitted('pinPress')).toEqual([[true]])
    expect(wrapper.emitted('collapse')).toHaveLength(1)
  }
  finally {
    wrapper.unmount()
  }
})

it('composes the standalone parts with page collapse, pinning, and landmark settings', async () => {
  const wrapper = mount(Ui5DynamicPage, {
    attachTo: document.body,
    props: { id: 'orders' },
    slots: {
      title: () => h(Ui5DynamicPageTitle, undefined, { heading: () => h('h1', 'Orders') }),
      header: () => h(Ui5DynamicPageHeader, { id: 'explicit-header' }, () => h('input', { 'aria-label': 'Order number' })),
      landmarkInfo: () => h(Ui5DynamicPageAccessibleLandmarkInfo, { rootRole: 'Main', rootLabel: 'Orders page', headerContentLabel: 'Order filters' }),
    },
  })
  try {
    expect(wrapper.findAll('.sapFDynamicPageTitle')).toHaveLength(1)
    expect(wrapper.findAll('.sapFDynamicPageHeader')).toHaveLength(1)
    expect(wrapper.attributes('role')).toBe('main')
    expect(wrapper.get('#explicit-header').attributes('aria-label')).toBe('Order filters')
    // DynamicPageTitleRenderer: the focus span is labelled by the heading and has no aria-controls.
    expect(wrapper.get('[id$="-focusSpan"]').attributes('aria-controls')).toBeUndefined()
    const field = wrapper.get('input').element
    await wrapper.get('#explicit-header-pinBtn').trigger('click')
    await nextTick()
    expect(wrapper.get('.sapFDynamicPageTitleWrapper input').element).toBe(field)
    await wrapper.get('#explicit-header-collapseBtn').trigger('click')
    await nextTick()
    expect(wrapper.get('[id$="-focusSpan"]').attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('.sapFDynamicPageContentWrapper input').element).toBe(field)
    await wrapper.get('[id$="-expandBtn"]').trigger('click')
    expect(wrapper.get('[id$="-focusSpan"]').attributes('aria-expanded')).toBe('true')
  }
  finally {
    wrapper.unmount()
  }
})

it('applies the clear toolbar design without passing CSS style as a toolbar enum', async () => {
  const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const wrapper = mount(Ui5DynamicPageTitle, {
    props: { id: 'title-toolbars' },
    slots: { actions: '<button>Edit</button>', navigationActions: '<button>Close</button>' },
  })
  try {
    await nextTick()
    expect(wrapper.get('#title-toolbars-_actionsToolbar').classes()).toContain('sapMTBClear')
    expect(wrapper.get('#title-toolbars-navActionsToolbar').classes()).toContain('sapMTBClear')
    expect(warnings.mock.calls.flat().join(' ')).not.toContain('Invalid prop: type check failed for prop "style"')
  }
  finally {
    wrapper.unmount()
    warnings.mockRestore()
  }
})
