import type { Ui5DynamicDateRangeValue } from './ui5DynamicDateRange'

/** sap.ui.core.date.UniversalDateUtils (Gregorian) ranges used by StandardDynamicDateOption#toDates. */
type Unit = 'MINUTE' | 'HOUR' | 'DAY' | 'WEEK' | 'MONTH' | 'QUARTER' | 'YEAR'

function startOfDay(date: Date) {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}
function endOfDay(date: Date) {
  const result = new Date(date)
  result.setHours(23, 59, 59, 999)
  return result
}

export function getUi5FirstDayOfWeek(locale: string) {
  try {
    const info = new Intl.Locale(locale) as unknown as { weekInfo?: { firstDay: number }, getWeekInfo?: () => { firstDay: number } }
    const weekInfo = info.getWeekInfo?.() ?? info.weekInfo
    if (weekInfo)
      return weekInfo.firstDay % 7
  }
  catch {}
  return /^(?:en-US|en-CA|ja|zh|ko)/i.test(locale) ? 0 : 1
}

function unitStart(date: Date, unit: Unit, firstDayOfWeek: number) {
  const result = startOfDay(date)
  if (unit === 'WEEK')
    result.setDate(result.getDate() - result.getDay() + firstDayOfWeek)
  else if (unit === 'MONTH')
    result.setDate(1)
  else if (unit === 'QUARTER')
    result.setMonth(Math.floor(result.getMonth() / 3) * 3, 1)
  else if (unit === 'YEAR')
    result.setMonth(0, 1)
  return result
}

function addUnits(date: Date, unit: Unit, amount: number) {
  const result = new Date(date)
  if (unit === 'MINUTE')
    result.setMinutes(result.getMinutes() + amount)
  else if (unit === 'HOUR')
    result.setHours(result.getHours() + amount)
  else if (unit === 'DAY')
    result.setDate(result.getDate() + amount)
  else if (unit === 'WEEK')
    result.setDate(result.getDate() + amount * 7)
  else if (unit === 'MONTH')
    result.setMonth(result.getMonth() + amount)
  else if (unit === 'QUARTER')
    result.setMonth(result.getMonth() + amount * 3)
  else
    result.setFullYear(result.getFullYear() + amount)
  return result
}

// UniversalDateUtils.getRange
export function getUi5DateRange(duration: number, unit: Unit, firstDayOfWeek: number, baseDate = new Date()): [Date, Date] {
  const amount = Math.trunc(duration)
  let start = unit === 'MINUTE' || unit === 'HOUR' ? new Date(baseDate) : unitStart(baseDate, unit, firstDayOfWeek)
  if (amount > 0 && unit !== 'MINUTE' && unit !== 'HOUR')
    start = addUnits(start, unit, 1)
  let end = addUnits(start, unit, amount === 0 && unit !== 'MINUTE' && unit !== 'HOUR' ? 1 : amount)
  if (end.getTime() < start.getTime())
    [start, end] = [end, start]
  if (unit === 'MINUTE' || unit === 'HOUR')
    return [start, end]
  end.setDate(end.getDate() - 1)
  return [startOfDay(start), endOfDay(end)]
}

const lastNextUnits: Record<string, Unit> = { MINUTES: 'MINUTE', HOURS: 'HOUR', DAYS: 'DAY', WEEKS: 'WEEK', MONTHS: 'MONTH', QUARTERS: 'QUARTER', YEARS: 'YEAR' }
const singleRanges: Record<string, [number, Unit]> = {
  TODAY: [0, 'DAY'],
  YESTERDAY: [-1, 'DAY'],
  TOMORROW: [1, 'DAY'],
  THISWEEK: [0, 'WEEK'],
  LASTWEEK: [-1, 'WEEK'],
  NEXTWEEK: [1, 'WEEK'],
  THISMONTH: [0, 'MONTH'],
  LASTMONTH: [-1, 'MONTH'],
  NEXTMONTH: [1, 'MONTH'],
  THISQUARTER: [0, 'QUARTER'],
  LASTQUARTER: [-1, 'QUARTER'],
  NEXTQUARTER: [1, 'QUARTER'],
  THISYEAR: [0, 'YEAR'],
  LASTYEAR: [-1, 'YEAR'],
  NEXTYEAR: [1, 'YEAR'],
}

function asDate(value: unknown) {
  return value instanceof Date ? new Date(value) : new Date(Number.NaN)
}

// StandardDynamicDateOption#toDates
export function ui5DynamicDateRangeToDates(value: Ui5DynamicDateRangeValue | null, firstDayOfWeek: number): Date[] {
  if (!value)
    return []
  const key = value.operator
  const count = Number(value.values[0]) || 0
  const range = (duration: number, unit: Unit) => getUi5DateRange(duration, unit, firstDayOfWeek)
  if (singleRanges[key])
    return range(...singleRanges[key])
  const lastNext = /^(LAST|NEXT)(MINUTES|HOURS|DAYS|WEEKS|MONTHS|QUARTERS|YEARS)(INCLUDED)?$/.exec(key)
  if (lastNext) {
    const unit = lastNextUnits[lastNext[2]!]!
    const sign = lastNext[1] === 'LAST' ? -1 : 1
    if (!lastNext[3])
      return range(sign * count, unit)
    const result = range(sign * (count - 1), unit)
    if (unit === 'MINUTE')
      result[sign < 0 ? 0 : 1].setSeconds(sign < 0 ? 0 : 59)
    else if (unit === 'HOUR')
      result[sign < 0 ? 0 : 1].setMinutes(sign < 0 ? 0 : 59, sign < 0 ? 0 : 59)
    else
      result[sign < 0 ? 1 : 0] = new Date()
    return result
  }
  const today = new Date()
  switch (key) {
    case 'DATE':
      return [startOfDay(asDate(value.values[0])), endOfDay(asDate(value.values[0]))]
    case 'DATETIME':
      return [asDate(value.values[0]), asDate(value.values[0])]
    case 'DATERANGE':
      return [startOfDay(asDate(value.values[0])), endOfDay(asDate(value.values[1]))]
    case 'DATETIMERANGE':
      return [asDate(value.values[0]), asDate(value.values[1])]
    case 'FROM':
    case 'TO':
    case 'FROMDATETIME':
    case 'TODATETIME':
      return [asDate(value.values[0])]
    case 'SPECIFICMONTH':
    case 'SPECIFICMONTHINYEAR': {
      const base = new Date(key === 'SPECIFICMONTHINYEAR' ? Number(value.values[1]) : today.getFullYear(), Number(value.values[0]), 1)
      return getUi5DateRange(0, 'MONTH', firstDayOfWeek, base)
    }
    case 'FIRSTDAYWEEK':
    case 'LASTDAYWEEK': {
      const [start, end] = range(0, 'WEEK')
      return key === 'FIRSTDAYWEEK' ? [start, endOfDay(start)] : [startOfDay(end), end]
    }
    case 'FIRSTDAYMONTH':
    case 'LASTDAYMONTH':
    case 'FIRSTDAYQUARTER':
    case 'LASTDAYQUARTER':
    case 'FIRSTDAYYEAR':
    case 'LASTDAYYEAR': {
      const [start, end] = range(0, key.endsWith('MONTH') ? 'MONTH' : key.endsWith('QUARTER') ? 'QUARTER' : 'YEAR')
      return key.startsWith('FIRST') ? [start, endOfDay(start)] : [startOfDay(end), end]
    }
    case 'YEARTODATE':
      return [range(0, 'YEAR')[0], endOfDay(today)]
    case 'DATETOYEAR':
      return [startOfDay(today), range(0, 'YEAR')[1]]
    case 'TODAYFROMTO': {
      const start = startOfDay(today)
      start.setDate(start.getDate() - count)
      const end = endOfDay(today)
      end.setDate(end.getDate() + (Number(value.values[1]) || 0))
      return start.getTime() > end.getTime() ? [startOfDay(end), endOfDay(start)] : [start, end]
    }
    case 'QUARTER1':
    case 'QUARTER2':
    case 'QUARTER3':
    case 'QUARTER4':
      return getUi5DateRange(0, 'QUARTER', firstDayOfWeek, new Date(today.getFullYear(), (Number(key.at(-1)) - 1) * 3, 1))
    default:
      return value.values.filter((item): item is Date => item instanceof Date)
  }
}
