import type { Ui5CalendarLegendPublicApi } from '../../packages/ui5-vue/src/ui5CalendarLegend'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import Ui5Calendar from '../../packages/ui5-vue/src/Ui5Calendar.vue'
import Ui5CalendarLegend from '../../packages/ui5-vue/src/Ui5CalendarLegend.vue'
import { ui5CalendarLegendMetadata } from '../../packages/ui5-vue/src/ui5CalendarLegendMetadata'

describe('ui5 calendar legend', () => {
  it('renders standard and custom legend items with SAP classes and inferred day types', () => {
    const wrapper = mount(Ui5CalendarLegend, {
      props: {
        id: 'calendar-legend',
        items: [{ text: 'Release', type: 'Type20', color: '#123456' }],
      },
    })

    expect(wrapper.classes()).toContain('sapUiUnifiedLegend')
    expect(wrapper.findAll('[role="listitem"]')).toHaveLength(5)
    expect(wrapper.get('#calendar-legend-Today').classes()).toContain('sapUiUnifiedLegendToday')
    expect(wrapper.get('#calendar-legend-item-0').classes()).toContain('sapUiCalLegDayType20')
    expect(wrapper.get('#calendar-legend-item-0 .sapUiUnifiedLegendSquareColor').attributes('style')).toContain('rgb(18, 52, 86)')
    wrapper.unmount()
  })

  it('uses CalendarLegend labels from the selected SAPUI5 locale', () => {
    const wrapper = mount(Ui5CalendarLegend, { props: { id: 'calendar-legend-de', locale: 'de-DE' } })

    expect(wrapper.attributes('aria-label')).toBe('Kalenderlegende')
    expect(wrapper.get('#calendar-legend-de-Today .sapUiUnifiedLegendDescription').text()).toBe('Heute')
    expect(wrapper.get('#calendar-legend-de-WorkingDay .sapUiUnifiedLegendDescription').text()).toBe('Arbeitstag')
    expect(wrapper.get('#calendar-legend-de-NonWorkingDay .sapUiUnifiedLegendDescription').text()).toBe('Arbeitsfreier Tag')
    wrapper.unmount()
  })

  it('uses pinned SAPUI5 translations for regional and script-based locales', () => {
    const cases = [
      { locale: 'ar-EG', label: 'وسيلة إيضاح التقويم', today: 'اليوم' },
      { locale: 'es-MX', label: 'Leyenda de calendario', today: 'Hoy' },
      { locale: 'pt-PT', label: 'Legenda do calendário', today: 'Hoje' },
      { locale: 'zh-Hant', label: '行事曆圖例', today: '今日' },
      { locale: 'he-IL', label: 'מקרא לוח שנה', today: 'היום' },
    ]

    for (const { locale, label, today } of cases) {
      const wrapper = mount(Ui5CalendarLegend, { props: { locale } })
      expect(wrapper.attributes('aria-label'), locale).toBe(label)
      expect(wrapper.get(`#${wrapper.attributes('id')}-Today .sapUiUnifiedLegendDescription`).text(), locale).toBe(today)
      wrapper.unmount()
    }
  })

  it('filters Calendar special dates while a custom legend item has focus and restores them on focus leave', async () => {
    const dateTypeRanges = [
      { startDate: new Date(2026, 3, 17), type: 'Type03' as const },
      { startDate: new Date(2026, 3, 18), type: 'Type04' as const },
    ]
    const Fixture = defineComponent({
      setup() {
        return () => h('div', [
          h(Ui5Calendar, { id: 'calendar-with-legend', locale: 'en-US', modelValue: new Date(2026, 3, 15), specialDates: dateTypeRanges, legend: 'calendar-legend-filter' }),
          h(Ui5CalendarLegend, {
            id: 'calendar-legend-filter',
            standardItems: [],
            items: [{ text: 'Release', type: 'Type03' }, { text: 'Maintenance', type: 'Type04' }],
          }),
        ])
      },
    })
    const wrapper = mount(Fixture, { attachTo: document.body })
    await nextTick()
    const calendar = wrapper.get('#calendar-with-legend')
    expect(calendar.get('[data-date="2026-04-17"]').classes()).toContain('sapUiCalItemType03')
    expect(calendar.get('[data-date="2026-04-18"]').classes()).toContain('sapUiCalItemType04')
    expect(calendar.get('[data-date="2026-04-17"]').attributes('aria-label')).toContain('; Release')
    expect(calendar.get('[data-date="2026-04-18"]').attributes('aria-label')).toContain('; Maintenance')

    ;(wrapper.get('#calendar-legend-filter-item-0').element as HTMLElement).focus()
    await nextTick()
    expect(calendar.get('[data-date="2026-04-17"]').classes()).toContain('sapUiCalItemType03')
    expect(calendar.get('[data-date="2026-04-18"]').classes()).not.toContain('sapUiCalItemType04')

    await wrapper.get('#calendar-legend-filter-item-0').trigger('keydown', { key: 'ArrowDown' })
    await nextTick()
    expect(wrapper.get('#calendar-legend-filter-item-1').element).toBe(document.activeElement)
    expect(calendar.get('[data-date="2026-04-17"]').classes()).not.toContain('sapUiCalItemType03')
    expect(calendar.get('[data-date="2026-04-18"]').classes()).toContain('sapUiCalItemType04')

    await wrapper.get('#calendar-legend-filter-item-1').trigger('focusout', { relatedTarget: document.body })
    await nextTick()
    expect(calendar.get('[data-date="2026-04-17"]').classes()).toContain('sapUiCalItemType03')
    expect(calendar.get('[data-date="2026-04-18"]').classes()).toContain('sapUiCalItemType04')
    wrapper.unmount()
  })

  it('filters overlapping date types independently while preserving marker and first-type CustomData', async () => {
    const Fixture = defineComponent({
      setup() {
        return () => h('div', [
          h(Ui5Calendar, {
            id: 'calendar-overlapping-legend',
            locale: 'en-US',
            initialFocusedDate: new Date(2026, 3, 15),
            legend: 'calendar-overlapping-legend-control',
            specialDates: [
              { startDate: new Date(2026, 3, 17), type: 'NonWorking', tooltip: 'Maintenance', customData: [{ key: 'origin', value: 'first', writeToDom: true }] },
              { startDate: new Date(2026, 3, 17), type: 'Type03', color: '#ff0000', tooltip: 'Release', ariaHasPopup: 'Dialog', customData: [{ key: 'origin', value: 'second', writeToDom: true }] },
            ],
          }),
          h(Ui5CalendarLegend, {
            id: 'calendar-overlapping-legend-control',
            standardItems: [],
            items: [{ text: 'Release', type: 'Type03', color: '#ff0000' }],
          }),
        ])
      },
    })
    const wrapper = mount(Fixture, { attachTo: document.body })
    await nextTick()
    const calendar = wrapper.get('#calendar-overlapping-legend')
    const date = () => calendar.get('[data-date="2026-04-17"]')

    expect(date().attributes('aria-haspopup')).toBe('dialog')
    expect(date().attributes('data-origin')).toBe('first')
    expect(date().attributes('title')).toContain('Maintenance')
    expect(date().attributes('title')).toContain('Release')

    ;(wrapper.get('#calendar-overlapping-legend-control-item-0').element as HTMLElement).focus()
    await nextTick()
    expect(date().classes()).not.toContain('sapUiCalItemTypeNonWorking')
    expect(date().attributes('aria-label')).toContain('; Release')
    expect(date().attributes('aria-haspopup')).toBe('dialog')
    expect(date().attributes('data-origin')).toBe('first')
    expect(date().attributes('title')).toContain('Release')
    expect(date().attributes('title')).toContain('Non-Working Day')
    expect(date().find('.sapUiCalSpecialDate').exists()).toBe(true)
    wrapper.unmount()
  })

  it('exposes the chainable CalendarLegend properties and item aggregation API', () => {
    const wrapper = mount(Ui5CalendarLegend, { props: { id: 'calendar-legend-api' } })
    const api = wrapper.vm as unknown as Ui5CalendarLegendPublicApi
    const release = { text: 'Release', type: 'Type20' as const }

    expect(api.isA(['sap.ui.unified.CalendarLegend', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getMetadata()).toBe(ui5CalendarLegendMetadata)
    expect(api.getStandardItems()).toEqual(['Today', 'Selected', 'WorkingDay', 'NonWorkingDay'])
    expect(api.setColumnWidth('160px').getColumnWidth()).toBe('160px')
    expect(api.addItem(release).getItems()).toEqual([release])
    const inserted = { text: 'Maintenance', type: 'Type19' as const }
    expect(api.insertItem(inserted, 0).indexOfItem(inserted)).toBe(0)
    expect(api.removeItem(release)).toEqual(release)
    expect(api.removeAllItems()).toEqual([inserted])
    wrapper.unmount()
  })
})
