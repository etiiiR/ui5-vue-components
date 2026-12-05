import { describe, expect, it } from 'vitest'
import { ui5BreadcrumbsMessages } from '../../packages/ui5-vue/src/ui5BreadcrumbsMessages'
import { ui5ComboBoxLabelsMessages } from '../../packages/ui5-vue/src/ui5ComboBoxLabelsMessages'
import { ui5FlexibleColumnLayoutMessages } from '../../packages/ui5-vue/src/ui5FlexibleColumnLayoutMessages'
import { ui5MenuButtonMessages } from '../../packages/ui5-vue/src/ui5MenuButtonMessages'
import { ui5NotificationListMessages } from '../../packages/ui5-vue/src/ui5NotificationListMessages'
import { ui5ObjectHeaderIconMessages } from '../../packages/ui5-vue/src/ui5ObjectHeaderIconMessages'
import { ui5PdfViewerMessages } from '../../packages/ui5-vue/src/ui5PdfViewerMessages'
import { ui5SinglePlanningCalendarMessages } from '../../packages/ui5-vue/src/ui5SinglePlanningCalendarMessages'
import { ui5StepInputMessages } from '../../packages/ui5-vue/src/ui5StepInputMessages'

const languages = ['en', 'de', 'fr', 'it'] as const
const placeholders = (text: string) => [...text.matchAll(/\{(\d+)\}/g)].map(match => match[1]).sort()

const allBundles = {
  ui5BreadcrumbsMessages,
  ui5ComboBoxLabelsMessages,
  ui5FlexibleColumnLayoutMessages,
  ui5MenuButtonMessages,
  ui5NotificationListMessages,
  ui5ObjectHeaderIconMessages,
  ui5PdfViewerMessages,
  ui5SinglePlanningCalendarMessages,
  ui5StepInputMessages,
} as const

describe.each(Object.entries(allBundles))('%s', (_name, bundles) => {
  const typed = bundles as Record<(typeof languages)[number], Record<string, string>>

  it('provides the same keys in all four languages without empty strings', () => {
    const keys = Object.keys(typed.en).sort()
    for (const language of languages) {
      expect(Object.keys(typed[language]).sort()).toEqual(keys)
      for (const value of Object.values(typed[language]))
        expect(value.trim()).not.toBe('')
    }
  })

  it('keeps the same {n} placeholders in every language', () => {
    for (const key of Object.keys(typed.en)) {
      for (const language of languages)
        expect(placeholders(typed[language][key]!)).toEqual(placeholders(typed.en[key]!))
    }
  })
})

describe('english texts stay as rendered before', () => {
  it('keeps the English wording of the moved defaults', () => {
    expect(ui5FlexibleColumnLayoutMessages.en).toMatchObject({ beginColumn: 'Begin column', midColumn: 'Middle column', endColumn: 'End column', expandFollowing: 'Expand following column', expandPreceding: 'Expand preceding column' })
    expect(ui5MenuButtonMessages.en).toEqual({ arrowLabel: '{0} menu', arrowLabelWithoutText: 'Menu menu' })
    expect(ui5SinglePlanningCalendarMessages.en).toEqual({ day: 'Day', workWeek: 'Work Week', week: 'Week', month: 'Month' })
    expect(ui5BreadcrumbsMessages.en.label).toBe('Breadcrumbs')
    expect(ui5ComboBoxLabelsMessages.en).toEqual({ options: 'Options', select: 'Select' })
    expect(ui5StepInputMessages.en).toEqual({ decrease: 'Decrease', increase: 'Increase' })
    expect(ui5ObjectHeaderIconMessages.en.iconAlt).toBe('Icon')
    expect(ui5NotificationListMessages.en).toEqual({ type: 'Notification List', notifications: 'Notifications' })
    expect(ui5PdfViewerMessages.en.nonTrustedSubtitle).toBe('Download the file to view it.')
  })
})
