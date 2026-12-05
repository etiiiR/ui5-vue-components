import type { Ui5NotificationListPublicApi } from '../../packages/ui5-vue/src/ui5NotificationList'
import type { Ui5SelectDialogPublicApi } from '../../packages/ui5-vue/src/ui5SelectDialog'
import type { Ui5TableSelectDialogPublicApi } from '../../packages/ui5-vue/src/ui5TableSelectDialog'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5Breadcrumbs from '../../packages/ui5-vue/src/Ui5Breadcrumbs.vue'
import Ui5FlexibleColumnLayout from '../../packages/ui5-vue/src/Ui5FlexibleColumnLayout.vue'
import Ui5LocalBusyIndicator from '../../packages/ui5-vue/src/Ui5LocalBusyIndicator.vue'
import Ui5MenuButton from '../../packages/ui5-vue/src/Ui5MenuButton.vue'
import Ui5NotificationList from '../../packages/ui5-vue/src/Ui5NotificationList.vue'
import Ui5ObjectHeader from '../../packages/ui5-vue/src/Ui5ObjectHeader.vue'
import Ui5PdfViewer from '../../packages/ui5-vue/src/Ui5PdfViewer.vue'
import Ui5PlanningCalendar from '../../packages/ui5-vue/src/Ui5PlanningCalendar.vue'
import Ui5SelectDialog from '../../packages/ui5-vue/src/Ui5SelectDialog.vue'
import Ui5SinglePlanningCalendar from '../../packages/ui5-vue/src/Ui5SinglePlanningCalendar.vue'
import Ui5StepInput from '../../packages/ui5-vue/src/Ui5StepInput.vue'
import Ui5TableSelectDialog from '../../packages/ui5-vue/src/Ui5TableSelectDialog.vue'

const originalLanguage = document.documentElement.lang

async function switchLanguage(language: string) {
  document.documentElement.lang = language
  // The locale ref follows <html lang> through a MutationObserver.
  await new Promise(resolve => setTimeout(resolve, 0))
  await nextTick()
}

afterEach(() => {
  document.documentElement.lang = originalLanguage
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('texts of script defaults follow <html lang>', () => {
  it('ui5Breadcrumbs labels the navigation (an explicit ariaLabel still wins)', async () => {
    document.documentElement.lang = 'en'
    const wrapper = mount(Ui5Breadcrumbs, { props: { id: 'bc', links: [{ id: 'a', text: 'Home', href: '#' }] } })
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Breadcrumbs')
    await switchLanguage('de')
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Navigationspfad')
    await switchLanguage('fr')
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Chemin de navigation')
    await wrapper.setProps({ ariaLabel: 'Trail' })
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Trail')
    wrapper.unmount()
  })

  it('ui5FlexibleColumnLayout names the column landmarks and separator arrows', async () => {
    const labelsOf = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('[role="region"]').map(region => region.attributes('aria-label'))
    document.documentElement.lang = 'en'
    const english = mount(Ui5FlexibleColumnLayout, { props: { layout: 'ThreeColumnsMidExpanded' } })
    expect(labelsOf(english)).toEqual(['Begin column', 'Middle column', 'End column'])
    expect(english.findAll('[aria-label]').map(node => node.attributes('aria-label'))).toEqual(expect.arrayContaining(['Expand following column']))
    english.unmount()

    document.documentElement.lang = 'de'
    const german = mount(Ui5FlexibleColumnLayout, { props: { layout: 'ThreeColumnsMidExpanded', landmarkInfo: { lastColumnLabel: 'Positionen' } } })
    expect(labelsOf(german)).toEqual(['Erste Spalte', 'Mittlere Spalte', 'Positionen'])
    german.unmount()
  })

  it('ui5MenuButton names the arrow button of a split button', async () => {
    document.documentElement.lang = 'en'
    const english = mount(Ui5MenuButton, { attachTo: document.body, props: { id: 'mb-en', text: 'Save', buttonMode: 'Split', menu: { items: [{ text: 'Open' }] } } })
    expect(english.get('.sapMSBInner > .sapMBtn:last-child').attributes('aria-label')).toBe('Save menu')
    english.unmount()
    const englishWithoutText = mount(Ui5MenuButton, { attachTo: document.body, props: { id: 'mb-en2', buttonMode: 'Split', menu: { items: [{ text: 'Open' }] } } })
    expect(englishWithoutText.get('.sapMSBInner > .sapMBtn:last-child').attributes('aria-label')).toBe('Menu menu')
    englishWithoutText.unmount()

    document.documentElement.lang = 'de'
    const german = mount(Ui5MenuButton, { attachTo: document.body, props: { id: 'mb-de', text: 'Sichern', buttonMode: 'Split', menu: { items: [{ text: 'Open' }] } } })
    expect(german.get('.sapMSBInner > .sapMBtn:last-child').attributes('aria-label')).toBe('Menü Sichern')
    german.unmount()
  })

  it('ui5SinglePlanningCalendar titles the built-in views', async () => {
    const titles = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('#spc-Header-ViewSwitch [role="option"]').map(option => option.text())
    document.documentElement.lang = 'en'
    const wrapper = mount(Ui5SinglePlanningCalendar, { props: { id: 'spc', viewKey: 'Week' } })
    expect(titles(wrapper)).toEqual(['Day', 'Work Week', 'Week', 'Month'])
    await switchLanguage('de')
    expect(titles(wrapper)).toEqual(['Tag', 'Arbeitswoche', 'Woche', 'Monat'])
    await switchLanguage('it')
    expect(titles(wrapper)).toEqual(['Giorno', 'Settimana lavorativa', 'Settimana', 'Mese'])
    wrapper.unmount()
  })

  it('ui5StepInput labels the step icons and follows a language switch', async () => {
    document.documentElement.lang = 'en'
    const wrapper = mount(Ui5StepInput, { attachTo: document.body, props: { id: 'step' } })
    await flushPromises()
    const decrement = () => document.querySelector('#step-decrementBtn .sapUiIconTitle')!
    const increment = () => document.querySelector('#step-incrementBtn .sapUiIconTitle')!
    expect(decrement().getAttribute('title')).toBe('Decrease')
    expect(increment().getAttribute('title')).toBe('Increase')
    await switchLanguage('de')
    await flushPromises()
    expect(decrement().getAttribute('title')).toBe('Verkleinern')
    expect(increment().getAttribute('title')).toBe('Vergrößern')
    wrapper.unmount()
  })

  it('ui5ObjectHeader falls back to a localized icon alt text', async () => {
    document.documentElement.lang = 'en'
    const english = mount(Ui5ObjectHeader, { props: { title: 'Order', icon: '/order.png' } })
    expect(english.get('.sapMImg').attributes('alt')).toBe('Icon')
    english.unmount()
    document.documentElement.lang = 'de'
    const german = mount(Ui5ObjectHeader, { props: { title: 'Order', icon: '/order.png' } })
    expect(german.get('.sapMImg').attributes('alt')).toBe('Symbol')
    await german.setProps({ iconAlt: 'Auftrag' })
    expect(german.get('.sapMImg').attributes('alt')).toBe('Auftrag')
    german.unmount()
  })

  it('ui5ObjectHeader localizes the title arrow tooltip when the language switches', async () => {
    document.documentElement.lang = 'en'
    const wrapper = mount(Ui5ObjectHeader, { props: { title: 'Order', showTitleSelector: true } })
    const english = wrapper.get('.sapMOHTitleArrow .sapUiIconTitle').attributes('title')
    await switchLanguage('de')
    expect(wrapper.get('.sapMOHTitleArrow .sapUiIconTitle').attributes('title')).not.toBe(english)
    wrapper.unmount()
  })

  it('ui5PdfViewer announces its labels', async () => {
    document.documentElement.lang = 'en'
    const wrapper = mount(Ui5PdfViewer, { props: { id: 'pdf', source: '/a.pdf' } })
    expect(wrapper.get('#pdf').attributes('aria-label')).toBe('PDF Viewer')
    await switchLanguage('fr')
    expect(wrapper.get('#pdf').attributes('aria-label')).toBe('Visualiseur PDF')
    wrapper.unmount()
  })

  it('ui5NotificationList reports localized accessibility info', async () => {
    document.documentElement.lang = 'en'
    const wrapper = mount(Ui5NotificationList, { props: { items: [] } })
    const api = wrapper.vm as unknown as Ui5NotificationListPublicApi
    expect(api.getAccessibilityInfo()).toMatchObject({ type: 'Notification List', description: 'Notifications' })
    await switchLanguage('de')
    expect(api.getAccessibilityInfo()).toMatchObject({ type: 'Benachrichtigungsliste', description: 'Benachrichtigungen' })
    await wrapper.setProps({ headerText: 'Inbox' })
    expect(api.getAccessibilityInfo()).toMatchObject({ description: 'Inbox' })
    wrapper.unmount()
  })

  it('ui5LocalBusyIndicator defaults its label and value text to the localized busy text', async () => {
    document.documentElement.lang = 'en'
    const wrapper = mount(Ui5LocalBusyIndicator)
    expect(wrapper.attributes('aria-label')).toBe('Busy')
    expect(wrapper.attributes('aria-valuetext')).toBe('Busy')
    await switchLanguage('de')
    expect(wrapper.attributes('aria-label')).toBe('Beschäftigt')
    expect(wrapper.attributes('aria-valuetext')).toBe('Beschäftigt')
    await wrapper.setProps({ label: 'Loading', valueText: 'Wait' })
    expect(wrapper.attributes('aria-label')).toBe('Loading')
    expect(wrapper.attributes('aria-valuetext')).toBe('Wait')
    wrapper.unmount()
  })

  it('ui5PlanningCalendar localizes the empty-rows text', async () => {
    const language = vi.spyOn(navigator, 'language', 'get')
    language.mockReturnValue('en-US')
    const english = mount(Ui5PlanningCalendar, { props: { startDate: new Date(2026, 9, 20, 8), rows: [] } })
    expect(english.text()).toContain('No data')
    english.unmount()
    language.mockReturnValue('de-DE')
    const german = mount(Ui5PlanningCalendar, { props: { startDate: new Date(2026, 9, 20, 8), rows: [] } })
    expect(german.text()).toContain('Keine Daten')
    german.unmount()
    language.mockReturnValue('fr-FR')
    const french = mount(Ui5PlanningCalendar, { props: { startDate: new Date(2026, 9, 20, 8), rows: [] } })
    expect(french.text()).toContain('Aucune donnée')
    french.unmount()
  })

  it('ui5SelectDialog localizes the search placeholder and the no-data text (explicit props win)', async () => {
    document.documentElement.lang = 'en'
    const english = mount(Ui5SelectDialog, { props: { title: 'Choose', items: [], open: true } })
    await flushPromises()
    const englishApi = english.vm as unknown as Ui5SelectDialogPublicApi
    expect(englishApi.getNoDataText()).toBe('No data')
    expect(document.body.querySelector('input[type="search"], .sapMSF input')?.getAttribute('placeholder')).toBe('Search')
    english.unmount()
    document.body.innerHTML = ''

    document.documentElement.lang = 'de'
    const german = mount(Ui5SelectDialog, { props: { title: 'Wählen', items: [], open: true } })
    await flushPromises()
    const germanApi = german.vm as unknown as Ui5SelectDialogPublicApi
    expect(germanApi.getNoDataText()).toBe('Keine Daten')
    expect(document.body.querySelector('.sapMSF input')?.getAttribute('placeholder')).toBe('Suche')
    expect(document.body.textContent).toContain('Keine Daten')
    await german.setProps({ noDataText: 'Leer', searchPlaceholder: 'Finden' })
    expect(germanApi.getNoDataText()).toBe('Leer')
    expect(document.body.querySelector('.sapMSF input')?.getAttribute('placeholder')).toBe('Finden')
    german.unmount()
  })

  it('ui5TableSelectDialog localizes the no-data text', async () => {
    document.documentElement.lang = 'en'
    const english = mount(Ui5TableSelectDialog, { props: { title: 'Choose', columns: [{ key: 'name', label: 'Name' }], items: [], open: true } })
    expect((english.vm as unknown as Ui5TableSelectDialogPublicApi).getNoDataText()).toBe('No data')
    english.unmount()
    document.documentElement.lang = 'it'
    const italian = mount(Ui5TableSelectDialog, { props: { title: 'Scegli', columns: [{ key: 'name', label: 'Name' }], items: [], open: true } })
    expect((italian.vm as unknown as Ui5TableSelectDialogPublicApi).getNoDataText()).toBe('Nessun dato')
    italian.unmount()
  })
})
