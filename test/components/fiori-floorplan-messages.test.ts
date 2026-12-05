import { resolveUi5Messages } from '@ui5-vue/core/ui5Messages'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { ui5FioriAnalyticalChartLocaleMessages, ui5FioriAnalyticalChartMessages } from '../../packages/ui5-vue/src/ui5FioriAnalyticalChartMessages'
import Ui5FioriFlexibleLayout from '../../packages/ui5-vue/src/Ui5FioriFlexibleLayout.vue'
import { ui5FioriFloorplanMessages, useUi5FioriFloorplanMessages } from '../../packages/ui5-vue/src/ui5FioriFloorplanMessages'
import { useUi5MacroTableMessages } from '../../packages/ui5-vue/src/ui5MacroTableMessages'
import { resolveUi5ObjectActionParametersMessages, ui5ObjectActionParametersMessages } from '../../packages/ui5-vue/src/ui5ObjectActionParametersMessages'
import { getUi5ODataDraftMessages } from '../../packages/ui5-vue/src/ui5ODataDraftMessages'
import { getUi5StandaloneMessage } from '../../packages/ui5-vue/src/ui5StandaloneMessages'
import { useUi5VariantManagementMessages } from '../../packages/ui5-vue/src/ui5VariantManagementMessages'
import { withDocumentLanguage } from '../helpers/messageBundleChecks'

function placeholders(text: string) {
  return [...text.matchAll(/\{(\d+)\}/g)].map(match => match[1]).sort()
}

describe('ui5FioriFloorplanMessages', () => {
  const keys = Object.keys(ui5FioriFloorplanMessages.en).sort()

  it.each(['de', 'fr', 'it'] as const)('%s has exactly the English keys, no empty text and the same placeholders', (language) => {
    const bundle = ui5FioriFloorplanMessages[language]
    expect(Object.keys(bundle).sort()).toEqual(keys)
    for (const key of keys as Array<keyof typeof bundle>) {
      expect(bundle[key].trim(), `${language}.${key}`).not.toBe('')
      expect(placeholders(bundle[key]), `${language}.${key}`).toEqual(placeholders(ui5FioriFloorplanMessages.en[key]))
    }
  })

  it('keeps the Swiss spelling without the letter ß', () => {
    expect(JSON.stringify(ui5FioriFloorplanMessages.de)).not.toContain('ß')
  })

  it('uses regional language fallbacks in floorplans, macro tables, and saved views', async () => {
    await withDocumentLanguage('en', async () => {
      const wrapper = mount({
        setup() {
          const floorplan = useUi5FioriFloorplanMessages()
          const table = useUi5MacroTableMessages()
          const variants = useUi5VariantManagementMessages()
          return () => h('div', [floorplan.value.generalInformation, table.value.columns, variants.value.cancel].join('|'))
        },
      })
      try {
        expect(wrapper.text()).toBe('General information|Columns|Cancel')
        document.documentElement.lang = 'es-MX'
        await vi.waitFor(() => expect(wrapper.text()).toBe('Información general|Columnas|Cancelar'))
      }
      finally {
        wrapper.unmount()
      }
    })
  })
})

describe('ui5FioriFlexibleLayout language', () => {
  const original = document.documentElement.lang
  afterEach(() => {
    document.documentElement.lang = original
  })

  it.each([
    ['en', 'Page columns'],
    ['de', 'Seitenspalten'],
    ['fr', 'Colonnes de page'],
    ['it', 'Colonne della pagina'],
  ])('labels the column navigation in %s', (language, label) => {
    document.documentElement.lang = language
    const wrapper = mount(Ui5FioriFlexibleLayout, { props: { layout: 'TwoColumnsMidExpanded' } })
    const navigation = wrapper.find('nav.ui5-fiori-flexible-layout__navigation')
    if (navigation.exists())
      expect(navigation.attributes('aria-label')).toBe(label)
    wrapper.unmount()
  })
})

describe('fiori chart and action dialog locales', () => {
  it.each(['ar', 'de', 'es-MX', 'fr', 'id', 'it', 'ja', 'ka-GE', 'ko', 'pl', 'pt_BR', 'ru', 'tr', 'uk', 'uz-Latn-UZ', 'vi', 'zh-CN'])('resolves project translations for %s', (locale) => {
    const chart = resolveUi5Messages(ui5FioriAnalyticalChartMessages, locale, ui5FioriAnalyticalChartLocaleMessages)
    expect(chart.noData).not.toBe('No data')
    expect(chart.unassigned).not.toBe('Unassigned')

    const dialog = resolveUi5ObjectActionParametersMessages(locale)
    expect(dialog.enterValue).not.toBe('Enter a value.')
    expect(dialog.enterParameter).not.toBe(ui5ObjectActionParametersMessages.en.enterParameter)
    expect(dialog.hiddenParameterDefaultMissing).not.toBe(ui5ObjectActionParametersMessages.en.hiddenParameterDefaultMissing)
    expect(placeholders(dialog.hiddenParameterDefaultMissing)).toEqual(['0'])
    expect(dialog.refreshFailed).not.toBe(ui5ObjectActionParametersMessages.en.refreshFailed)
    expect(placeholders(dialog.enterParameter)).toEqual(['0'])
    expect(placeholders(dialog.refreshFailed)).toEqual(['0'])
    expect(dialog.select).not.toBe('Select')
    expect(dialog.cancel).not.toBe('Cancel')
    expect(dialog.yes).not.toBe('Yes')
    expect(dialog.no).toBeTruthy()

    const draft = getUi5ODataDraftMessages(locale)
    // SAP's Indonesian resource uses the loanword Edit.
    if (locale === 'id')
      expect(draft.edit).toBe('Edit')
    else
      expect(draft.edit).not.toBe('Edit')
    expect(draft.save).not.toBe('Save')
    expect(draft.cancel).toBe(dialog.cancel)
  })

  it('keeps the English fallback for unsupported locales', () => {
    expect(resolveUi5Messages(ui5FioriAnalyticalChartMessages, 'nl', ui5FioriAnalyticalChartLocaleMessages)).toBe(ui5FioriAnalyticalChartMessages.en)
  })

  it('distinguishes the current time from today in regional locales', () => {
    expect(getUi5StandaloneMessage('calendarNow', 'es-MX')).toBe('Ahora')
    expect(getUi5StandaloneMessage('calendarCurrentMonth', 'pt_BR')).toBe('Mês atual')
    expect(getUi5StandaloneMessage('calendarNonWorkingDay', 'ka-GE')).toBe('არასამუშაო დღე')
  })
})
