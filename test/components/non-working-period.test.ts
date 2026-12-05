import type { Ui5NonWorkingPeriod } from '../../packages/ui5-vue/src/ui5NonWorkingPeriod'
import { describe, expect, it } from 'vitest'
import { hasNonWorkingPeriodOnDate, nonWorkingPeriodDuration, nonWorkingPeriodsForCell, workingAndNonWorkingSegments } from '../../packages/ui5-vue/src/ui5NonWorkingPeriod'

const lunch: Ui5NonWorkingPeriod = { date: new Date(2026, 9, 19), timeRange: { start: '12:00', end: '13:30' } }
const evening: Ui5NonWorkingPeriod = { date: new Date(2026, 9, 20), timeRange: { start: '17:30', end: '18:15' }, recurrenceType: 'Daily', recurrenceEndDate: new Date(2026, 9, 22) }
const segments = (date: Date, periods: Ui5NonWorkingPeriod[]) => workingAndNonWorkingSegments(date, nonWorkingPeriodsForCell(periods, date)).map(part => `${part.type === 'nonWorking' ? 'N' : 'W'}${part.duration}`)

describe('sap.ui.unified.NonWorkingPeriod (SAPUI5 1.153 RecurrenceUtils)', () => {
  it('computes the TimeRange duration and the dates of single and recurring periods', () => {
    expect(nonWorkingPeriodDuration(lunch)).toBe(90)
    expect(hasNonWorkingPeriodOnDate(lunch, new Date(2026, 9, 19, 8))).toBe(true)
    expect(hasNonWorkingPeriodOnDate(lunch, new Date(2026, 9, 20))).toBe(false)
    expect([19, 20, 21, 22, 23].map(day => hasNonWorkingPeriodOnDate(evening, new Date(2026, 9, day)))).toEqual([false, true, true, true, false])
    const weekly: Ui5NonWorkingPeriod = { date: new Date(2026, 9, 19), timeRange: { start: '08:00', end: '09:00' }, recurrenceType: 'Weekly', recurrencePattern: 2 }
    expect([19, 26, 2].map((day, index) => hasNonWorkingPeriodOnDate(weekly, new Date(2026, index === 2 ? 10 : 9, day)))).toEqual([true, false, true])
  })

  it('splits hour cells into working and non-working minutes like getWorkingAndNonWorkingSegments', () => {
    // The first hour of a period gets its whole duration (150% when it runs past the hour), the next hour the rest.
    expect(segments(new Date(2026, 9, 19, 12), [lunch])).toEqual(['N90'])
    expect(segments(new Date(2026, 9, 19, 13), [lunch])).toEqual(['N30', 'W30'])
    expect(segments(new Date(2026, 9, 21, 17), [evening])).toEqual(['W30', 'N30'])
    expect(segments(new Date(2026, 9, 21, 18), [evening])).toEqual(['N15', 'W45'])
    expect(nonWorkingPeriodsForCell([lunch], new Date(2026, 9, 19, 14))).toEqual([])
  })
})
