import type { Ui5NonWorkingPeriod } from './ui5NonWorkingPeriod'
import type { Ui5PlanningCalendarAppointment } from './ui5PlanningCalendar'

export type Ui5SinglePlanningCalendarViewKey = 'Day' | 'WorkWeek' | 'Week' | 'Month'

/** sap.ui.unified.DateTypeRange as used by SinglePlanningCalendar#specialDates (Working / NonWorking override the weekend). */
export interface Ui5SinglePlanningCalendarSpecialDate {
  startDate: Date | string
  endDate?: Date | string | null
  type?: string
  secondaryType?: string
}

/** SinglePlanningCalendarGrid#_isNonWorkingDay: NonWorking special dates, or weekend days without a Working special date. */
export function isUi5SinglePlanningCalendarNonWorkingDay(date: Date, specialDates: readonly Ui5SinglePlanningCalendarSpecialDate[] = []): boolean {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const toDay = (value: Date | string) => {
    const parsed = new Date(value)
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime()
  }
  const match = specialDates.find(range => range.endDate ? toDay(range.startDate) <= day && day <= toDay(range.endDate) : toDay(range.startDate) === day)
  const isWeekend = date.getDay() === 0 || date.getDay() === 6
  return match?.type === 'NonWorking' || match?.secondaryType === 'NonWorking'
    || (isWeekend && match?.type !== 'Working' && match?.secondaryType !== 'Working')
}

/** SinglePlanningCalendarGrid#_isVisibleHour: hours outside startHour..endHour get sapMSinglePCNonWorkingRow. */
export function isUi5SinglePlanningCalendarVisibleHour(hour: number, startHour: number, endHour: number): boolean {
  const start = startHour || 0
  const end = endHour || 24
  return start > end ? start <= hour || hour < end : start <= hour && hour < end
}

export interface Ui5SinglePlanningCalendarProps {
  id?: string
  title?: string
  startDate?: Date | string
  viewKey?: Ui5SinglePlanningCalendarViewKey
  startHour?: number
  endHour?: number
  fullDay?: boolean
  appointments?: Ui5PlanningCalendarAppointment[]
  specialDates?: Ui5SinglePlanningCalendarSpecialDate[]
  /** SinglePlanningCalendar#nonWorkingPeriods (sap.ui.unified.NonWorkingPeriod / RecurringNonWorkingPeriod): non-working parts of hours. */
  nonWorkingPeriods?: Ui5NonWorkingPeriod[]
  ariaLabelledBy?: string[]
  /** enableAppointmentsDragAndDrop / enableAppointmentsResize / enableAppointmentsCreate (SinglePlanningCalendarGrid DnD). */
  enableAppointmentsDragAndDrop?: boolean
  enableAppointmentsResize?: boolean
  enableAppointmentsCreate?: boolean
}

export interface Ui5SinglePlanningCalendarEvent {
  readonly type: string
  readonly target: Ui5SinglePlanningCalendarPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5SinglePlanningCalendarPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
}

export interface Ui5SinglePlanningCalendarPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => import('./ui5InputBaseMetadata').Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getTitle: () => string
  setTitle: (value: string) => Ui5SinglePlanningCalendarPublicApi
  getStartDate: () => Date
  setStartDate: (value: Date | string) => Ui5SinglePlanningCalendarPublicApi
  getViewKey: () => Ui5SinglePlanningCalendarViewKey
  setViewKey: (value: Ui5SinglePlanningCalendarViewKey) => Ui5SinglePlanningCalendarPublicApi
  getStartHour: () => number
  setStartHour: (value: number) => Ui5SinglePlanningCalendarPublicApi
  getEndHour: () => number
  setEndHour: (value: number) => Ui5SinglePlanningCalendarPublicApi
  getFullDay: () => boolean
  setFullDay: (value: boolean) => Ui5SinglePlanningCalendarPublicApi
  getEnableAppointmentsDragAndDrop: () => boolean
  setEnableAppointmentsDragAndDrop: (value: boolean) => Ui5SinglePlanningCalendarPublicApi
  getEnableAppointmentsResize: () => boolean
  setEnableAppointmentsResize: (value: boolean) => Ui5SinglePlanningCalendarPublicApi
  getEnableAppointmentsCreate: () => boolean
  setEnableAppointmentsCreate: (value: boolean) => Ui5SinglePlanningCalendarPublicApi
  getAppointments: () => Ui5PlanningCalendarAppointment[]
  setAppointments: (value: Ui5PlanningCalendarAppointment[]) => Ui5SinglePlanningCalendarPublicApi
  addAppointment: (appointment: Ui5PlanningCalendarAppointment) => Ui5SinglePlanningCalendarPublicApi
  insertAppointment: (appointment: Ui5PlanningCalendarAppointment, index: number) => Ui5SinglePlanningCalendarPublicApi
  removeAppointment: (appointment: Ui5PlanningCalendarAppointment | number | string) => Ui5PlanningCalendarAppointment | null
  removeAllAppointments: () => Ui5PlanningCalendarAppointment[]
  destroyAppointments: () => Ui5SinglePlanningCalendarPublicApi
  getSelectedAppointments: () => Ui5PlanningCalendarAppointment[]
  getFirstDayOfWeek: () => number
  setFirstDayOfWeek: (value: number) => Ui5SinglePlanningCalendarPublicApi | undefined
  getCalendarWeekNumbering: () => string
  setCalendarWeekNumbering: (value: string | null) => Ui5SinglePlanningCalendarPublicApi
  setHeaderTitle: (text: string) => Ui5SinglePlanningCalendarPublicApi
  getViewByKey: (key: string) => { getKey?: () => string } | null
  nextPage: () => Ui5SinglePlanningCalendarPublicApi
  previousPage: () => Ui5SinglePlanningCalendarPublicApi
}
