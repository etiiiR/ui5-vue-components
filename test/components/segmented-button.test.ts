import type { Ui5SegmentedButtonPublicApi, Ui5SegmentedButtonSelectEvent, Ui5SegmentedButtonSelectionChangeEvent } from '../../packages/ui5-vue/src/ui5SegmentedButton'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5SegmentedButton from '../../packages/ui5-vue/src/Ui5SegmentedButton.vue'
import { ui5SegmentedButtonMetadata } from '../../packages/ui5-vue/src/ui5SegmentedButtonMetadata'
import Ui5Select from '../../packages/ui5-vue/src/Ui5Select.vue'

describe('sap.m.SegmentedButton', () => {
  const items = [{ id: 'day', key: 'day', text: 'Day' }, { id: 'week', key: 'week', text: 'Week' }, { id: 'month', key: 'month', text: 'Month' }]

  it('exposes SAP event types and named parameters in metadata', () => {
    expect(ui5SegmentedButtonMetadata.getEvent('select')).toMatchObject({
      type: 'sap.m.SegmentedButton.SelectEvent',
      parameters: { button: { name: 'button', type: 'sap.m.Button' }, id: { name: 'id', type: 'string' }, key: { name: 'key', type: 'string' } },
    })
    expect(ui5SegmentedButtonMetadata.getEvent('selectionChange')).toMatchObject({
      type: 'sap.m.SegmentedButton.SelectionChangeEvent',
      parameters: { item: { name: 'item', type: 'sap.m.SegmentedButtonItem' }, selectedKey: { name: 'selectedKey', type: 'string' } },
    })
  })

  it('renders listbox options with SAP classes, selected state, and positional ARIA', () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items, selectedKey: 'week', width: '18rem' } })
    const listbox = wrapper.get('ul')
    expect(listbox.element.tagName).toBe('UL')
    expect(listbox.classes()).toContain('sapMSegBEqualSized')
    expect((listbox.element as HTMLElement).style.width).toBe('18rem')
    expect(wrapper.findAll('[role="option"]')).toHaveLength(3)
    expect(wrapper.get('#week-button').attributes('aria-selected')).toBe('true')
    expect(wrapper.get('#week-button').attributes('aria-posinset')).toBe('2')
    expect(wrapper.get('#week-button').attributes('tabindex')).toBe('0')
  })

  it('keeps the own id of buttons from the buttons aggregation and the button API, like sap.m.Button', async () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { id: 'seg', buttons: [{ id: 'list-all', key: 'all', text: 'All' }, { id: 'list-error', key: 'error', text: '1' }] } })
    expect(wrapper.find('#list-all').attributes('role')).toBe('option')
    expect(wrapper.find('#list-all-button').exists()).toBe(false)
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi
    api.addButton({ id: 'list-warning', key: 'warning', text: '2' })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#list-warning').exists()).toBe(true)
    wrapper.unmount()
  })

  it('gives icon-only options an accessible name from their tooltip or SAP icon name', () => {
    const wrapper = mount(Ui5SegmentedButton, {
      props: {
        items: [
          { id: 'grid-icon', key: 'grid', icon: 'sap-icon://table-view', tooltip: 'Grid view' },
          { id: 'settings-icon', key: 'settings', icon: 'sap-icon://settings' },
        ],
      },
    })

    expect(wrapper.get('#grid-icon-button').attributes('aria-label')).toBe('Grid view')
    expect(wrapper.get('#settings-icon-button').attributes('aria-label')).toBe('Settings')
    wrapper.unmount()
  })

  it('maps inherited visibility to the SAP hidden placeholder and ref API', async () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { id: 'visibility-segment', items, visible: false } })
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(api.getAccessibilityInfo().focusable).toBe(false)
    expect(wrapper.find('ul[role="listbox"]').exists()).toBe(false)
    expect(wrapper.get('#sap-ui-invisible-visibility-segment').attributes()).toMatchObject({
      'data-sap-ui': 'sap-ui-invisible-visibility-segment',
      'aria-hidden': 'true',
    })
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getVisible()).toBe(true)
    expect(api.getDomRef()?.id).toBe('visibility-segment')
    expect(wrapper.find('ul[role="listbox"]').exists()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    await wrapper.setProps({ visible: true })
    await wrapper.setProps({ visible: false })
    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
    wrapper.unmount()
  })

  it('clears the only selected item when setSelectedItem receives an empty value', async () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items: [{ id: 'only', key: 'only', text: 'Only item' }] } })
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi

    expect(api.getSelectedItem()).toBe('only')
    api.setSelectedItem('')
    expect(api.getSelectedItem()).toBeNull()
    expect(api.getSelectedKey()).toBe('')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#only-button').attributes('aria-selected')).toBe('false')
    wrapper.unmount()
  })

  it('exposes inherited tooltip accessors, controlled updates, and destruction', async () => {
    let destroyCount = 0
    const tooltipBase = { getText: () => 'Segment details', destroy: () => destroyCount++ }
    const wrapper = mount(Ui5SegmentedButton, { props: { items, tooltip: tooltipBase } })
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi

    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Segment details')
    expect(wrapper.get('ul').attributes('title')).toBeUndefined()

    expect(api.setTooltip('Segment group').toString()).toBe(api.toString())
    await wrapper.vm.$nextTick()
    expect(api.getTooltip_AsString()).toBe('Segment group')
    expect(api.getTooltip_Text()).toBe('Segment group')
    expect(wrapper.get('ul').attributes('title')).toBe('Segment group')

    api.setTooltip(tooltipBase)
    expect(api.destroyTooltip().toString()).toBe(api.toString())
    expect(destroyCount).toBe(1)
    expect(api.getTooltip()).toBeNull()
    expect(api.getTooltip_Text()).toBeNull()
    await wrapper.vm.$nextTick()
    expect(wrapper.get('ul').attributes('title')).toBeUndefined()
    wrapper.unmount()
  })

  it('implements inherited association getters, mutations, IDs, and cardinality checks', async () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items, selectedKey: 'day' } })
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi
    const label = { getId: () => 'segment-label' }
    const description = { getId: () => 'segment-description' }

    expect(api.getAssociation('ariaLabelledBy')).toBeNull()
    expect(api.getAssociation('ariaLabelledBy', [])).toEqual([])
    api.addAriaLabelledBy(label)
    api.addAssociation('ariaLabelledBy', label)
    expect(api.getAriaLabelledBy()).toEqual(['segment-label', 'segment-label'])
    await wrapper.vm.$nextTick()
    expect(wrapper.get('ul').attributes('aria-labelledby')).toBe('segment-label segment-label')
    expect(api.removeAssociation('ariaLabelledBy', label)).toBe('segment-label')
    expect(api.removeAriaLabelledBy(0)).toBe('segment-label')
    expect(api.getAssociation('ariaLabelledBy')).toEqual([])

    api.setAssociation('ariaDescribedBy', description)
    expect(api.getAssociation('ariaDescribedBy')).toEqual(['segment-description'])
    await wrapper.vm.$nextTick()
    expect(wrapper.get('ul').attributes('aria-describedby')).toBe('segment-description')
    expect(api.removeAllAriaDescribedBy()).toEqual(['segment-description'])

    expect(api.getAssociation('selectedItem')).toBe('day')
    expect(api.getSelectedItem()).toBe('day')
    api.setAssociation('selectedItem', 'month')
    expect(api.getSelectedKey()).toBe('month')
    expect(api.getSelectedItem()).toBe('month')
    api.setAssociation('selectedButton', { getId: () => 'week' })
    expect(api.getSelectedKey()).toBe('week')
    expect(api.getAssociation('selectedButton')).toBe('week')
    expect(api.getSelectedButton()).toBe('week')
    expect(() => api.addAssociation('selectedItem', 'day')).toThrow(/wrong cardinality/)
    expect(() => api.removeAllAssociation('selectedButton')).toThrow(/wrong cardinality/)
    expect(() => api.getAssociation('missing')).toThrow(/does not exist/)
    await wrapper.vm.$nextTick()
    wrapper.unmount()
  })

  it('validates width as sap.ui.core.CSSSize for initial, managed, and controlled updates', async () => {
    expect(() => mount(Ui5SegmentedButton, {
      props: { id: 'invalid-segment-width', width: 'wide' },
    })).toThrow('"wide" is of type string, expected sap.ui.core.CSSSize for property "width" of Control sap.m.SegmentedButton#invalid-segment-width')

    let reportedError: unknown
    const wrapper = mount(Ui5SegmentedButton, {
      props: { id: 'segment-width', width: '18rem' },
      global: { config: { errorHandler: error => reportedError = error } },
    })
    const api = wrapper.vm as unknown as { getWidth: () => string | null, setWidth: (width: string | null) => unknown }
    expect(() => api.setWidth('wide')).toThrow(/expected sap\.ui\.core\.CSSSize for property "width"/)
    expect(api.getWidth()).toBe('18rem')

    await wrapper.setProps({ width: 'wide' })
    expect(reportedError).toEqual(new Error('"wide" is of type string, expected sap.ui.core.CSSSize for property "width" of Control sap.m.SegmentedButton#segment-width'))
    expect(api.getWidth()).toBe('18rem')
    wrapper.unmount()
  })

  it('supports controlled selection and emits UI5 selectionChange parameters', async () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items, 'selectedKey': 'day', 'onUpdate:selectedKey': key => wrapper.setProps({ selectedKey: key }) } })
    await wrapper.get('#week-button').trigger('click')
    expect(wrapper.emitted('update:selectedKey')).toEqual([['week']])
    const event = wrapper.emitted('selectionChange')?.[0]?.[0] as { parameters: { item: { key: string }, previousKey: string }, getParameter: (name: string) => unknown }
    expect(event.parameters.item.key).toBe('week')
    expect(event.parameters.previousKey).toBe('day')
    expect(event.getParameter('selectedKey')).toBe('week')
    const selectEvent = wrapper.emitted('select')?.[0]?.[0] as { type: string, parameters: { button: { key: string }, id: string, key: string }, getParameter: (name: string) => unknown }
    expect(selectEvent.type).toBe('select')
    expect(selectEvent.parameters).toMatchObject({ button: { key: 'week' }, id: 'week', key: 'week' })
    expect(selectEvent.getParameter('id')).toBe('week')
  })

  it('supports attached SAP selection event handlers', async () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items, selectedKey: 'day' } })
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi
    const observed: Array<{ type: string, source: unknown }> = []
    const selectionHandler = (event: Ui5SegmentedButtonSelectionChangeEvent) => {
      observed.push({ type: event.getId(), source: event.getSource() })
    }
    const selectHandler = (event: Ui5SegmentedButtonSelectEvent) => {
      observed.push({ type: event.getId(), source: event.getSource() })
    }
    api.attachSelectionChange(selectionHandler).attachSelect(selectHandler)

    await wrapper.get('#week-button').trigger('click')
    expect(observed.map(event => event.type)).toEqual(['selectionChange', 'select'])
    expect((observed[0]?.source as Ui5SegmentedButtonPublicApi).getId()).toBe(api.getId())
    expect((observed[1]?.source as Ui5SegmentedButtonPublicApi).getId()).toBe(api.getId())

    api.detachSelectionChange(selectionHandler).detachSelect(selectHandler)
    await wrapper.get('#month-button').trigger('click')
    expect(observed).toHaveLength(2)
    wrapper.unmount()
  })

  it('selects the first visible item by default when selectedKey is empty', () => {
    const wrapper = mount(Ui5SegmentedButton, {
      props: { items: [{ ...items[0]!, visible: false }, items[1]!, items[2]!], selectedKey: '' },
    })
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi

    expect(api.getSelectedKey()).toBe('week')
    expect(wrapper.get('#week-button').attributes('aria-selected')).toBe('true')
    expect(wrapper.get('#month-button').attributes('aria-selected')).toBe('false')
    expect(wrapper.get('#sap-ui-invisible-day').attributes()).toMatchObject({
      'data-sap-ui': 'sap-ui-invisible-day',
      'aria-hidden': 'true',
      'class': 'sapUiHiddenPlaceholder',
    })
    expect(wrapper.emitted('selectionChange')).toBeUndefined()

    api.setSelectedKey('')
    expect(api.getSelectedKey()).toBe('week')
    expect(wrapper.get('#week-button').attributes('aria-selected')).toBe('true')
    wrapper.unmount()
  })

  it('syncs controlled and imperative selection without firing user selection events', async () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items, selectedKey: 'day' } })
    const api = wrapper.vm as unknown as { getSelectedKey: () => string, setSelectedKey: (key: string) => unknown }

    await wrapper.setProps({ selectedKey: 'week' })
    expect(api.getSelectedKey()).toBe('week')
    expect(wrapper.get('#week-button').attributes('aria-selected')).toBe('true')
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    expect(wrapper.emitted('select')).toBeUndefined()

    api.setSelectedKey('day')
    await wrapper.vm.$nextTick()
    expect(api.getSelectedKey()).toBe('day')
    expect(wrapper.get('#day-button').attributes('aria-selected')).toBe('true')
    expect(wrapper.emitted('update:selectedKey')).toEqual([['day']])
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    expect(wrapper.emitted('select')).toBeUndefined()
  })

  it('keeps item identity when keys are duplicated', async () => {
    const duplicateItems = [
      { id: 'shared-first', key: 'shared', text: 'First' },
      { id: 'shared-second', key: 'shared', text: 'Second' },
    ]
    const wrapper = mount(Ui5SegmentedButton, { props: { items: duplicateItems, selectedKey: 'shared' } })
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi

    expect(api.getSelectedItem()).toBe('shared-first')
    await wrapper.get('#shared-second-button').trigger('click')
    expect(api.getSelectedItem()).toBe('shared-second')
    expect(wrapper.get('#shared-second-button').attributes('aria-selected')).toBe('true')
    expect(wrapper.emitted('selectionChange')?.[0]?.[0]).toMatchObject({
      parameters: { item: { id: 'shared-second' }, previousItem: { id: 'shared-first' }, selectedKey: 'shared' },
    })
    expect(wrapper.emitted('update:selectedKey')).toBeUndefined()

    api.setSelectedKey('shared')
    await wrapper.vm.$nextTick()
    expect(api.getSelectedItem()).toBe('shared-first')
    wrapper.unmount()
  })

  it('suppresses duplicate selectedKey property updates', () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items, selectedKey: 'day' } })
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi

    api.setSelectedKey('day')
    expect(wrapper.emitted('update:selectedKey')).toBeUndefined()

    api.setSelectedKey('week').setSelectedKey('week')
    expect(wrapper.emitted('update:selectedKey')).toEqual([['week']])
    wrapper.unmount()
  })

  it('ignores empty and unmatched selected keys without changing selection', () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items, selectedKey: 'week' } })
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi

    api.setSelectedKey('missing').setSelectedKey('')
    expect(api.getSelectedKey()).toBe('week')
    expect(api.getSelectedItem()).toBe('week')
    expect(wrapper.emitted('update:selectedKey')).toBeUndefined()
    wrapper.unmount()
  })

  it('moves focus with arrow, Home and End without changing selection', async () => {
    const wrapper = mount(Ui5SegmentedButton, { attachTo: document.body, props: { items, selectedKey: 'day' } })
    const first = wrapper.get('#day-button')
    ;(first.element as HTMLElement).focus()
    await first.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(wrapper.get('#week-button').element as HTMLElement)
    expect(wrapper.get('#day-button').attributes('aria-selected')).toBe('true')
    await wrapper.get('#week-button').trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(wrapper.get('#month-button').element as HTMLElement)
    wrapper.unmount()
  })

  it('skips disabled items during keyboard navigation', async () => {
    const wrapper = mount(Ui5SegmentedButton, {
      attachTo: document.body,
      props: { items: [items[0]!, { ...items[1]!, enabled: false }, items[2]!], selectedKey: 'day' },
    })
    await wrapper.get('#day-button').trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(wrapper.get('#month-button').element as HTMLElement)
    await wrapper.get('#month-button').trigger('keydown', { key: 'Home' })
    expect(document.activeElement).toBe(wrapper.get('#day-button').element as HTMLElement)
    wrapper.unmount()
  })

  it('selects the focused item with Enter and Space without relying on a native button', async () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items, selectedKey: 'day' } })
    await wrapper.get('#week-button').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:selectedKey')?.at(-1)).toEqual(['week'])
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi
    api.setSelectedKey('day')
    await wrapper.get('#month-button').trigger('keydown', { key: ' ' })
    expect(api.getSelectedKey()).toBe('day')
    await wrapper.get('#month-button').trigger('keyup', { key: ' ' })
    expect(api.getSelectedKey()).toBe('month')
    expect(wrapper.emitted('update:selectedKey')?.at(-1)).toEqual(['month'])
  })

  it('cancels Space activation when Escape is pressed before keyup', async () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items, selectedKey: 'day' } })
    const month = wrapper.get('#month-button')

    await month.trigger('keydown', { key: ' ' })
    await month.trigger('keydown', { key: 'Escape' })
    await month.trigger('keyup', { key: 'Escape' })
    await month.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('update:selectedKey')).toBeUndefined()
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
  })

  it('ignores clicks on disabled items and the disabled control', async () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items: [{ ...items[0]!, enabled: false }, items[1]!], selectedKey: 'week' } })
    await wrapper.get('#day-button').trigger('click')
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    await wrapper.setProps({ enabled: false })
    await wrapper.get('#week-button').trigger('click')
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
  })

  it('supports the public item collection methods', () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { id: 'api-segmented', items, selectedKey: 'day' } })
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi
    expect(api.getIdForLabel()).toBe('api-segmented')
    api.addStyleClass('custom-segmented').toggleStyleClass('extra-segmented')
    expect(wrapper.get('ul').classes()).toContain('custom-segmented')
    expect(api.hasStyleClass('extra-segmented')).toBe(true)
    api.allowTextSelection(true)
    expect(wrapper.get('ul').classes()).toContain('sapUiSelectable')
    api.setProperty('contentMode', 'ContentFit')
    expect(api.getProperty('contentMode')).toBe('ContentFit')
    api.prop('enabled', false)
    expect(api.getProperty('enabled')).toBe(false)
    api.prop('enabled', true)
    const layoutData = { priority: 'AlwaysOverflow' }
    api.setLayoutData(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(api.getLayoutData()).toBe(layoutData)
    api.setAggregation('layoutData', null)
    expect(api.getLayoutData()).toBeNull()
    expect(api.isA('sap.m.SegmentedButton')).toBe(true)
    expect(api.isA('sap.ui.core.Control')).toBe(true)
    expect(api.getItems()).toHaveLength(3)
    api.addItem({ key: 'year', text: 'Year' })
    expect(api.getItems()).toHaveLength(4)
    expect(api.removeItem('year')?.key).toBe('year')
    expect(api.getSelectedKey()).toBe('day')
    expect(api.getAccessibilityInfo()).toMatchObject({ role: 'listbox', focusable: true })
    expect(api.getFormFormattedValue()).toBe('Day')
    expect(api.getOverflowToolbarConfig()).toMatchObject({ canOverflow: true, listenForEvents: ['selectionChange'] })
    const created = api.createButton('Quarter')
    expect(created.text).toBe('Quarter')
    expect(api.getItems().at(-1)?.text).toBe('Quarter')
  })

  it('switches to a Select in toolbar overflow and restores the segmented buttons', async () => {
    const wrapper = mount(Ui5SegmentedButton, { props: { items, selectedKey: 'day' } })
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi
    const config = api.getOverflowToolbarConfig()

    config.onBeforeEnterOverflow(api)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMSegBSelectWrapper').exists()).toBe(true)
    expect(wrapper.findComponent(Ui5Select).exists()).toBe(true)

    wrapper.findComponent(Ui5Select).vm.$emit('change', '1', { key: '1', text: 'Week' }, { key: '0', text: 'Day' })
    expect(api.getSelectedKey()).toBe('week')
    expect(wrapper.emitted('selectionChange')).toHaveLength(1)

    config.onAfterExitOverflow(api)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('ul.sapMSegB').exists()).toBe(true)
    expect(wrapper.findComponent(Ui5Select).exists()).toBe(false)
    wrapper.unmount()
  })

  it('selects the first visible item added to an empty control without firing a user event', async () => {
    const wrapper = mount(Ui5SegmentedButton)
    const api = wrapper.vm as unknown as Ui5SegmentedButtonPublicApi

    api.addItem({ id: 'added-hidden', key: 'hidden', text: 'Hidden', visible: false })
    expect(api.getSelectedItem()).toBeNull()
    api.insertItem({ id: 'added-visible', key: 'visible', text: 'Visible' }, 1)
    await wrapper.vm.$nextTick()

    expect(api.getSelectedKey()).toBe('visible')
    expect(wrapper.get('#added-visible-button').attributes('aria-selected')).toBe('true')
    expect(wrapper.emitted('selectionChange')).toBeUndefined()
    expect(wrapper.emitted('select')).toBeUndefined()
    wrapper.unmount()
  })

  it('seeds the ItemNavigation tab stop like SAP and marks the root as its focus root', () => {
    const items = [{ key: 'a', text: 'A' }, { key: 'b', text: 'B', enabled: false }, { key: 'c', text: 'C' }, { key: 'd', text: 'D', visible: false }, { key: 'e', text: 'E' }]
    const wrapper = mount(Ui5SegmentedButton, { props: { selectedKey: 'c', items } })
    expect(wrapper.get('.sapMSegB').attributes('tabindex')).toBe('-1')
    // SAP uses the selected button's index among all buttons (2) on the enabled, rendered ones (A, C, E).
    expect(wrapper.findAll('.sapMSegBBtn').map(item => item.attributes('tabindex'))).toEqual(['-1', '-1', '-1', '0'])
    const disabled = mount(Ui5SegmentedButton, { props: { selectedKey: 'a', items, enabled: false } })
    expect(disabled.findAll('.sapMSegBBtn').map(item => item.attributes('tabindex'))).toEqual(['-1', '-1', '-1', '-1'])
  })
})
