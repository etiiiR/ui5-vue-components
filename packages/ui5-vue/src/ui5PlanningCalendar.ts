import type { Ui5NonWorkingPeriod } from './ui5NonWorkingPeriod'
import type { Ui5CalendarAppointmentOccurrence, Ui5RecurringCalendarAppointmentSettings } from './ui5RecurringCalendarAppointment'

export type Ui5PlanningCalendarViewKey = 'Hour' | 'Day' | 'Week' | 'OneMonth' | 'Month'
export type Ui5PlanningCalendarIntervalType = 'Hour' | 'Day' | 'Week' | 'OneMonth' | 'Month'

export interface Ui5PlanningCalendarAppointment extends Ui5RecurringCalendarAppointmentSettings {
  occurrence?: Ui5CalendarAppointmentOccurrence
  id?: string
  title?: string
  text?: string
  startDate: Date | string
  endDate: Date | string
  type?: string
  tooltip?: string
  selected?: boolean
}

export interface Ui5PlanningCalendarRow {
  id?: string
  key?: string
  title?: string
  text?: string
  icon?: string | null
  selected?: boolean
  appointments?: Ui5PlanningCalendarAppointment[]
  intervalHeaders?: Ui5PlanningCalendarAppointment[]
  /** PlanningCalendarRow#nonWorkingDays (0 = Sunday); unset uses the locale weekend. */
  nonWorkingDays?: number[] | null
  /** PlanningCalendarRow#nonWorkingHours (0-23), shown in the Hour view. */
  nonWorkingHours?: number[] | null
  /** PlanningCalendarRow#nonWorkingPeriods (sap.ui.unified.NonWorkingPeriod): non-working parts of hours in the Hour view. */
  nonWorkingPeriods?: Ui5NonWorkingPeriod[]
  /** PlanningCalendarRow#enableAppointmentsDragAndDrop / enableAppointmentsResize / enableAppointmentsCreate. */
  enableAppointmentsDragAndDrop?: boolean
  enableAppointmentsResize?: boolean
  enableAppointmentsCreate?: boolean
  /** PlanningCalendarRow#noAppointmentsText: the empty text of the OneMonth day list on sizes S/M. */
  noAppointmentsText?: string
}

/** sap.m.PlanningCalendarView: a custom view (key, interval type, description, intervals per size, sub-intervals). */
export interface Ui5PlanningCalendarView {
  key: string
  intervalType: Ui5PlanningCalendarViewKey
  description: string
  /** Visible intervals on phone / tablet / desktop sizes (SAPUI5 defaults 6 / 8 / 12). */
  intervalsS?: number
  intervalsM?: number
  intervalsL?: number
  /** PlanningCalendarView#showSubIntervals: CalendarRow sub-intervals (Hour: 4 quarters, Day/Week/OneMonth: 24 hours, Month: days). */
  showSubIntervals?: boolean
}
export interface Ui5PlanningCalendarProps {
  id?: string
  startDate?: Date | string
  /** A built-in view key (Hour, Day, Week, OneMonth, Month) or the key of one of the custom views. */
  viewKey?: Ui5PlanningCalendarViewKey | (string & Record<never, never>)
  /** PlanningCalendar#views: custom views replacing the built-in ones. */
  views?: Ui5PlanningCalendarView[]
  rows?: Ui5PlanningCalendarRow[]
  singleSelection?: boolean
  /** PlanningCalendar#stickyHeader: the header and the interval row stay visible while scrolling. */
  stickyHeader?: boolean
  width?: string | null
  height?: string | null
  showRowHeaders?: boolean
  showIntervalHeaders?: boolean
  showEmptyIntervalHeaders?: boolean
  noDataText?: string | null
  minDate?: Date | string | null
  maxDate?: Date | string | null
  showDayNamesLine?: boolean
  showWeekNumbers?: boolean
  ariaLabelledBy?: string[]
}

export interface Ui5PlanningCalendarEvent {
  readonly type: string
  readonly target: Ui5PlanningCalendarPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5PlanningCalendarPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  /** appointmentDragEnter: rejects the drop target (sap.ui.base.Event#preventDefault). */
  preventDefault?: () => void
}

export interface Ui5PlanningCalendarPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => import('./ui5InputBaseMetadata').Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getStartDate: () => Date
  setStartDate: (value: Date | string) => Ui5PlanningCalendarPublicApi
  getViewKey: () => string
  setViewKey: (value: string) => Ui5PlanningCalendarPublicApi
  getRows: () => Ui5PlanningCalendarRow[]
  setRows: (value: Ui5PlanningCalendarRow[]) => Ui5PlanningCalendarPublicApi
  addRow: (row: Ui5PlanningCalendarRow) => Ui5PlanningCalendarPublicApi
  insertRow: (row: Ui5PlanningCalendarRow, index: number) => Ui5PlanningCalendarPublicApi
  removeRow: (row: Ui5PlanningCalendarRow | number | string) => Ui5PlanningCalendarRow | null
  removeAllRows: () => Ui5PlanningCalendarRow[]
  destroyRows: () => Ui5PlanningCalendarPublicApi
  getSelectedRows: () => Ui5PlanningCalendarRow[]
  selectAllRows: (select: boolean) => Ui5PlanningCalendarPublicApi
  getSelectedAppointments: () => Ui5PlanningCalendarAppointment[]
  nextPage: () => Ui5PlanningCalendarPublicApi
  previousPage: () => Ui5PlanningCalendarPublicApi
  fireRowHeaderPress: (row: Ui5PlanningCalendarRow) => Ui5PlanningCalendarPublicApi
  fireAppointmentSelect: (row: Ui5PlanningCalendarRow, appointment: Ui5PlanningCalendarAppointment) => Ui5PlanningCalendarPublicApi
}

export interface Ui5PlanningCalendarInterval {
  date: Date
  label: string
  ariaLabel: string
}

export function toPlanningCalendarDate(value: Date | string | null | undefined, fallback = new Date()): Date {
  if (value instanceof Date && Number.isFinite(value.getTime()))
    return new Date(value.getTime())
  if (typeof value === 'string') {
    const parsed = new Date(value)
    if (Number.isFinite(parsed.getTime()))
      return parsed
  }
  return new Date(fallback.getTime())
}

/** PlanningCalendar size by container width (determineSize: SAP_STANDARD_EXTENDED breakpoints 600 / 1024): 0 phone, 1 tablet, 2 desktop. */
export type Ui5PlanningCalendarSize = 0 | 1 | 2
export function getPlanningCalendarSize(width: number): Ui5PlanningCalendarSize {
  return width < 600 ? 0 : width < 1024 ? 1 : 2
}
/** Built-in view intervals (PlanningCalendar#_getIntervals: intervalsS / intervalsM / intervalsL). */
const builtInIntervals: Record<Exclude<Ui5PlanningCalendarViewKey, 'OneMonth'>, [number, number, number]> = {
  Hour: [6, 6, 12],
  Day: [7, 7, 14],
  Month: [3, 6, 12],
  Week: [7, 7, 7],
}
export function getPlanningCalendarIntervalCount(viewKey: Ui5PlanningCalendarViewKey, startDate = new Date(), size: Ui5PlanningCalendarSize = 2, override?: number): number {
  if (override !== undefined)
    return override
  if (viewKey === 'OneMonth')
    return new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0).getDate()
  return builtInIntervals[viewKey][size]
}

export function getPlanningCalendarIntervalType(viewKey: Ui5PlanningCalendarViewKey): Ui5PlanningCalendarIntervalType {
  return viewKey
}

export function buildPlanningCalendarIntervals(startDate: Date, viewKey: Ui5PlanningCalendarViewKey, locale = 'en', size: Ui5PlanningCalendarSize = 2, countOverride?: number): Ui5PlanningCalendarInterval[] {
  const type = getPlanningCalendarIntervalType(viewKey)
  const count = getPlanningCalendarIntervalCount(viewKey, startDate, size, countOverride)
  const start = new Date(startDate.getTime())
  if (type === 'Hour')
    start.setMinutes(0, 0, 0)
  else if (type !== 'Month')
    start.setHours(0, 0, 0, 0)
  // PlanningCalendar#_shiftStartDate: the OneMonth view starts on the first day of the month.
  if (type === 'OneMonth')
    start.setDate(1)
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start.getTime())
    if (type === 'Hour')
      date.setHours(start.getHours() + index)
    else if (type === 'Month')
      date.setMonth(start.getMonth() + index, 1)
    else
      date.setDate(start.getDate() + index)
    const options: Intl.DateTimeFormatOptions = type === 'Hour'
      ? { hour: 'numeric' }
      : type === 'Month'
        ? { month: 'short', year: 'numeric' }
        : { weekday: 'short', day: 'numeric', month: 'short' }
    const label = new Intl.DateTimeFormat(locale, options).format(date)
    const ariaLabel = new Intl.DateTimeFormat(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', ...(type === 'Hour' ? { hour: 'numeric' } : {}) }).format(date)
    return { date, label, ariaLabel }
  })
}

/** PlanningCalendar#_applyArrowsLogic: the arrows move by the view's visible interval count (one month in OneMonth). */
export function shiftPlanningCalendarDate(value: Date, viewKey: Ui5PlanningCalendarViewKey, direction: -1 | 1, size: Ui5PlanningCalendarSize = 2, countOverride?: number): Date {
  const next = new Date(value.getTime())
  const count = getPlanningCalendarIntervalCount(viewKey, value, size, countOverride)
  if (viewKey === 'Hour')
    next.setHours(next.getHours() + count * direction)
  else if (viewKey === 'Month')
    next.setMonth(next.getMonth() + count * direction)
  else if (viewKey === 'OneMonth')
    next.setMonth(next.getMonth() + direction)
  else
    next.setDate(next.getDate() + count * direction)
  return next
}

export function getPlanningCalendarAppointmentRange(appointment: Ui5PlanningCalendarAppointment, start: Date, viewKey: Ui5PlanningCalendarViewKey) {
  const appStart = toPlanningCalendarDate(appointment.startDate, start)
  const appEnd = toPlanningCalendarDate(appointment.endDate, appStart)
  const unitMs = viewKey === 'Hour' ? 3_600_000 : viewKey === 'Month' || viewKey === 'OneMonth' ? 86_400_000 : 86_400_000
  const origin = viewKey === 'Hour'
    ? new Date(start.getFullYear(), start.getMonth(), start.getDate(), start.getHours()).getTime()
    : viewKey === 'Month' || viewKey === 'OneMonth'
      ? new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime()
      : new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime()
  const offset = (appStart.getTime() - origin) / unitMs
  const span = Math.max(1, (appEnd.getTime() - appStart.getTime()) / unitMs)
  const count = getPlanningCalendarIntervalCount(viewKey, start)
  const first = Math.max(0, Math.floor(offset))
  const last = Math.min(count, Math.ceil(offset + span))
  return { start: first + 1, span: Math.max(1, last - first), visible: offset < count && offset + span > 0 }
}

/**
 * PlanningCalendar drag & drop date math (_calcNew*AppPos, _calcResizeNew*AppPos, _calcCreateNewApp*): placeholders are
 * 15-minute steps from the full hour of the row start (Hour), days (Day / Week / OneMonth) or months (Month).
 */
type Ui5PlanningCalendarDndScale = 'Hour' | 'Day' | 'Month'
export function planningCalendarDndScale(intervalType: string): Ui5PlanningCalendarDndScale {
  return intervalType === 'Hour' ? 'Hour' : intervalType === 'Month' ? 'Month' : 'Day'
}
const QUARTER = 15 * 60_000
function fullHour(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours())
}
function dateOnly(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}
export function planningCalendarDropPosition(scale: Ui5PlanningCalendarDndScale, rowStart: Date, appStart: Date, appEnd: Date, index: number) {
  const delta = appEnd.getTime() - appStart.getTime()
  let startDate: Date
  if (scale === 'Hour')
    startDate = new Date(fullHour(rowStart).getTime() + index * QUARTER)
  else if (scale === 'Day')
    startDate = new Date(rowStart.getFullYear(), rowStart.getMonth(), rowStart.getDate() + index, appStart.getHours(), appStart.getMinutes(), appStart.getSeconds(), appStart.getMilliseconds())
  else
    startDate = new Date(rowStart.getFullYear(), rowStart.getMonth() + index, appStart.getDate(), appStart.getHours(), appStart.getMinutes(), appStart.getSeconds(), appStart.getMilliseconds())
  return { startDate, endDate: new Date(startDate.getTime() + delta) }
}
export function planningCalendarResizePosition(scale: Ui5PlanningCalendarDndScale, rowStart: Date, appStart: Date, index: number) {
  if (scale === 'Hour') {
    let endDate = new Date(fullHour(rowStart).getTime() + (index + 1) * QUARTER)
    if (endDate <= appStart)
      endDate = new Date(appStart.getTime() + QUARTER)
    return { startDate: new Date(appStart), endDate }
  }
  if (scale === 'Day') {
    let endDate = new Date(rowStart.getFullYear(), rowStart.getMonth(), rowStart.getDate() + index + 1)
    // As SAPUI5: an end before the start becomes the day after the start, set on the end's month (setUTCDate).
    if (endDate <= dateOnly(appStart))
      endDate = new Date(endDate.getFullYear(), endDate.getMonth(), appStart.getDate() + 1)
    return { startDate: new Date(appStart), endDate }
  }
  let endDate = new Date(rowStart.getFullYear(), rowStart.getMonth() + index + 1, 1)
  if ((endDate.getFullYear() - appStart.getFullYear()) * 12 + endDate.getMonth() - appStart.getMonth() < 0)
    endDate = new Date(appStart.getFullYear(), appStart.getMonth() + 1, 1)
  return { startDate: new Date(appStart), endDate }
}
export function planningCalendarCreatePosition(scale: Ui5PlanningCalendarDndScale, rowStart: Date, firstIndex: number, secondIndex: number) {
  const start = Math.min(firstIndex, secondIndex)
  const end = Math.max(firstIndex, secondIndex) + 1
  if (scale === 'Hour')
    return { startDate: new Date(fullHour(rowStart).getTime() + start * QUARTER), endDate: new Date(fullHour(rowStart).getTime() + end * QUARTER) }
  if (scale === 'Day')
    return { startDate: new Date(rowStart.getFullYear(), rowStart.getMonth(), rowStart.getDate() + start), endDate: new Date(rowStart.getFullYear(), rowStart.getMonth(), rowStart.getDate() + end) }
  return { startDate: new Date(rowStart.getFullYear(), rowStart.getMonth() + start, 1), endDate: new Date(rowStart.getFullYear(), rowStart.getMonth() + end, 1) }
}
