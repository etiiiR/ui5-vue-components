import { ui5DateFormatLocaleData } from '@ui5-vue/core/ui5DateFormatLocaleData'

interface FlexibleDayPeriodData {
  flexibleDayPeriods: Partial<Record<'abbreviated' | 'wide' | 'narrow', Record<string, string>>> | null
  dayPeriodRules: Record<string, { _at?: string, _from?: string, _before?: string }> | null
}

function getFlexibleDayPeriodData(locale?: string): FlexibleDayPeriodData | undefined {
  const localeData = ui5DateFormatLocaleData as unknown as Record<string, FlexibleDayPeriodData>
  const parts = (locale || 'en').replaceAll('_', '-').split('-').map((part, index) => {
    if (index === 0)
      return part.toLowerCase()
    if (part.length === 4)
      return `${part[0]!.toUpperCase()}${part.slice(1).toLowerCase()}`
    if (part.length === 2 || part.length === 3)
      return part.toUpperCase()
    return part.toLowerCase()
  })
  for (let length = parts.length; length > 0; length--) {
    const data = localeData[parts.slice(0, length).join('_')]
    if (data?.flexibleDayPeriods && data.dayPeriodRules)
      return data
  }
  const english = localeData.en
  return english?.flexibleDayPeriods && english.dayPeriodRules ? english : undefined
}

function getFlexibleDayPeriodKey(hour: number, minute: number, rules: FlexibleDayPeriodData['dayPeriodRules']) {
  if (!rules)
    return undefined
  const absoluteMinutes = ((hour * 60 + minute) % 1440 + 1440) % 1440
  const toMinutes = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number)
    return hours! * 60 + minutes!
  }
  const exact = Object.entries(rules).find(([, rule]) => rule._at && toMinutes(rule._at) === absoluteMinutes)
  if (exact)
    return exact[0]
  return Object.entries(rules).find(([, rule]) => {
    if (rule._at || !rule._from || !rule._before)
      return false
    const from = toMinutes(rule._from)
    const before = toMinutes(rule._before)
    return from > before ? absoluteMinutes >= from || absoluteMinutes < before : absoluteMinutes >= from && absoluteMinutes < before
  })?.[0]
}

export function getUi5FlexibleDayPeriodName(hour: number, minute: number, token: string, locale?: string) {
  const data = getFlexibleDayPeriodData(locale)
  const key = getFlexibleDayPeriodKey(hour, minute, data?.dayPeriodRules ?? null)
  const width = token.length <= 3 ? 'abbreviated' : token.length === 4 ? 'wide' : 'narrow'
  const pinnedName = key ? data?.flexibleDayPeriods?.[width]?.[key] : undefined
  if (pinnedName)
    return pinnedName
  const dayPeriod = token.length <= 3 ? 'short' : token.length === 4 ? 'long' : 'narrow'
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: 'numeric', hourCycle: 'h12', dayPeriod })
    .formatToParts(new Date(2000, 0, 1, hour, minute))
    .find(part => part.type === 'dayPeriod')
    ?.value ?? ''
}
