import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5MonthlyRecurrenceRule from '../../packages/ui5-vue/src/Ui5MonthlyRecurrenceRule.vue'
import { assertUi5DayOfWeek, getUi5OccurrencesInRange, hasUi5OccurrenceOnDate, normalizeUi5RecurrenceDays, parseUi5TimeRangeValue } from '../../packages/ui5-vue/src/ui5RecurrenceRule'
import Ui5RecurrenceRule from '../../packages/ui5-vue/src/Ui5RecurrenceRule.vue'
import Ui5TimeRange from '../../packages/ui5-vue/src/Ui5TimeRange.vue'
import Ui5WeeklyRecurrenceRule from '../../packages/ui5-vue/src/Ui5WeeklyRecurrenceRule.vue'

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day)
const days = (list: Date[]) => list.map(x => `${x.getMonth() + 1}/${x.getDate()}`)

describe('sap.ui.unified recurrence rules', () => {
  it('normalizes the weekdays like RecurrenceRule#setDays', () => {
    expect(normalizeUi5RecurrenceDays([5, 1, 1, 9, -1, 3])).toEqual([1, 3, 5])
    expect(normalizeUi5RecurrenceDays(2)).toEqual([2])
    expect(normalizeUi5RecurrenceDays(null)).toEqual([])
  })
  it('validates MonthlyRecurrenceRule#setDayOfWeek', () => {
    expect(assertUi5DayOfWeek(6)).toBe(6)
    expect(() => assertUi5DayOfWeek(7)).toThrow('dayOfWeek must be between 0 (Sunday) and 6 (Saturday)')
  })
  it('daily: every n days from the start, bounded by the end date', () => {
    const item = { startDate: d(2026, 1, 1), recurrenceType: 'Daily' as const, recurrencePattern: 3, recurrenceEndDate: d(2026, 1, 10) }
    expect(days(getUi5OccurrencesInRange(item, d(2026, 1, 1), d(2026, 1, 31)))).toEqual(['1/1', '1/4', '1/7', '1/10'])
    expect(hasUi5OccurrenceOnDate(item, d(2026, 1, 5))).toBe(false)
    expect(hasUi5OccurrenceOnDate(item, d(2026, 1, 13))).toBe(false)
    expect(days(getUi5OccurrencesInRange(item, d(2026, 1, 5), d(2026, 1, 8)))).toEqual(['1/7'])
  })
  it('weekly: the selected days every n ISO weeks, else the start weekday', () => {
    const rule = { days: [1, 3] }
    const item = { startDate: d(2026, 1, 5), recurrenceType: 'Weekly' as const, recurrencePattern: 2, recurrenceRule: rule }
    expect(days(getUi5OccurrencesInRange(item, d(2026, 1, 5), d(2026, 1, 25)))).toEqual(['1/5', '1/7', '1/19', '1/21'])
    const plain = { startDate: d(2026, 1, 7), recurrenceType: 'Weekly' as const }
    expect(days(getUi5OccurrencesInRange(plain, d(2026, 1, 1), d(2026, 1, 21)))).toEqual(['1/7', '1/14', '1/21'])
  })
  it('monthly day 31 skips shorter months like hasOccurrenceOnDate', () => {
    const item = { startDate: d(2026, 1, 31), recurrenceType: 'Monthly' as const, recurrenceRule: { type: 'DayOfMonth' as const, dayOfMonth: 31 } }
    expect(days(getUi5OccurrencesInRange(item, d(2026, 1, 1), d(2026, 4, 30)))).toEqual(['1/31', '3/31'])
  })
  it('monthly week order: second Tuesday and last Friday', () => {
    const second = { startDate: d(2026, 1, 1), recurrenceType: 'Monthly' as const, recurrenceRule: { type: 'DayOfWeek' as const, weekOfMonth: 'Second' as const, dayOfWeek: 2 } }
    expect(days(getUi5OccurrencesInRange(second, d(2026, 1, 1), d(2026, 3, 31)))).toEqual(['1/13', '2/10', '3/10'])
    const last = { startDate: d(2026, 1, 1), recurrenceType: 'Monthly' as const, recurrenceRule: { type: 'DayOfWeek' as const, weekOfMonth: 'Last' as const, dayOfWeek: 5 } }
    expect(days(getUi5OccurrencesInRange(last, d(2026, 1, 1), d(2026, 2, 28)))).toEqual(['1/30', '2/27'])
  })
  it('yearly: rule month or the start date, every n years', () => {
    const item = { startDate: d(2024, 2, 29), recurrenceType: 'Yearly' as const }
    expect(hasUi5OccurrenceOnDate(item, d(2028, 2, 29))).toBe(true)
    expect(hasUi5OccurrenceOnDate(item, d(2025, 2, 28))).toBe(false)
    const rule = { startDate: d(2026, 5, 4), recurrenceType: 'Yearly' as const, recurrenceRule: { type: 'DayOfMonth' as const, dayOfMonth: 12, month: 0 } }
    expect(days(getUi5OccurrencesInRange(rule, d(2026, 1, 1), d(2028, 12, 31)))).toEqual(['1/12', '1/12'])
  })
  it('returns nothing when the range ends before the start', () => {
    expect(getUi5OccurrencesInRange({ startDate: d(2026, 6, 1), recurrenceType: 'Daily' }, d(2026, 1, 1), d(2026, 5, 31))).toEqual([])
  })
  it('parses TimeRange values', () => {
    expect(parseUi5TimeRangeValue('09:30')?.getHours()).toBe(9)
    expect(parseUi5TimeRangeValue('25:00')).toBeNull()
    expect(parseUi5TimeRangeValue(null)).toBeNull()
  })
  it('data elements render nothing', () => {
    for (const component of [Ui5RecurrenceRule, Ui5WeeklyRecurrenceRule, Ui5MonthlyRecurrenceRule, Ui5TimeRange])
      expect(mount(component).html()).toBe('<!--v-if-->')
  })
})
