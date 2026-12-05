import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5DynamicDateRangeValue {
  operator: string
  values: unknown[]
}

export interface Ui5DynamicDateRangeOption {
  key: string
  text?: string
  group?: string
  values?: unknown[]
}

export type Ui5DynamicDateRangeValueState = 'None' | 'Error' | 'Warning' | 'Success' | 'Information'

export interface Ui5DynamicDateRangeProps {
  id?: string
  value?: Ui5DynamicDateRangeValue | null
  options?: Ui5DynamicDateRangeOption[]
  standardOptions?: string[]
  width?: string | null
  enabled?: boolean
  editable?: boolean
  required?: boolean
  placeholder?: string | null
  valueState?: Ui5DynamicDateRangeValueState
  valueStateText?: string | null
  hideInput?: boolean
  showClearIcon?: boolean
  enableGroupHeaders?: boolean
  name?: string | null
}

export interface Ui5DynamicDateRangeEvent<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly type: 'change' | 'liveChange'
  readonly target: Ui5DynamicDateRangePublicApi
  readonly parameters: Readonly<T>
  getId: () => Ui5DynamicDateRangeEvent['type']
  getSource: () => Ui5DynamicDateRangePublicApi
  getParameter: (name: keyof T) => T[keyof T] | undefined
  getParameters: () => Readonly<T>
}

export interface Ui5DynamicDateRangePublicApi {
  getDomRef: () => HTMLElement | null
  getValue: () => Ui5DynamicDateRangeValue | null
  getFormatter: () => { format: (value: Ui5DynamicDateRangeValue) => string } | null
  setFormatter: (formatter: { format: (value: Ui5DynamicDateRangeValue) => string } | null) => Ui5DynamicDateRangePublicApi
  setValue: (value: Ui5DynamicDateRangeValue | null) => Ui5DynamicDateRangePublicApi
  getOption: (key: string) => Ui5DynamicDateRangeOption | null
  addStandardOption: (key: string) => Ui5DynamicDateRangePublicApi
  addGroup: (name: string, header?: string) => Ui5DynamicDateRangePublicApi
  setGroupHeader: (name: string, header: string) => Ui5DynamicDateRangePublicApi
  removeCustomGroups: () => Ui5DynamicDateRangePublicApi
  toDates: (value?: Ui5DynamicDateRangeValue | null) => Date[]
  open: (opener?: HTMLElement) => Ui5DynamicDateRangePublicApi
  close: () => Ui5DynamicDateRangePublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
}

export const ui5DynamicDateRangeStandardOptions = Object.freeze([
  'DATE',
  'TODAY',
  'YESTERDAY',
  'TOMORROW',
  'FIRSTDAYWEEK',
  'LASTDAYWEEK',
  'FIRSTDAYMONTH',
  'LASTDAYMONTH',
  'FIRSTDAYQUARTER',
  'LASTDAYQUARTER',
  'FIRSTDAYYEAR',
  'LASTDAYYEAR',
  'DATERANGE',
  'DATETIMERANGE',
  'FROM',
  'TO',
  'FROMDATETIME',
  'TODATETIME',
  'YEARTODATE',
  'DATETOYEAR',
  'LASTMINUTES',
  'LASTHOURS',
  'LASTDAYS',
  'LASTWEEKS',
  'LASTMONTHS',
  'LASTQUARTERS',
  'LASTYEARS',
  'LASTMINUTESINCLUDED',
  'LASTHOURSINCLUDED',
  'LASTDAYSINCLUDED',
  'LASTWEEKSINCLUDED',
  'LASTMONTHSINCLUDED',
  'LASTQUARTERSINCLUDED',
  'LASTYEARSINCLUDED',
  'NEXTMINUTES',
  'NEXTHOURS',
  'NEXTDAYS',
  'NEXTWEEKS',
  'NEXTMONTHS',
  'NEXTQUARTERS',
  'NEXTYEARS',
  'NEXTMINUTESINCLUDED',
  'NEXTHOURSINCLUDED',
  'NEXTDAYSINCLUDED',
  'NEXTWEEKSINCLUDED',
  'NEXTMONTHSINCLUDED',
  'NEXTQUARTERSINCLUDED',
  'NEXTYEARSINCLUDED',
  'TODAYFROMTO',
  'THISWEEK',
  'LASTWEEK',
  'NEXTWEEK',
  'SPECIFICMONTH',
  'SPECIFICMONTHINYEAR',
  'THISMONTH',
  'LASTMONTH',
  'NEXTMONTH',
  'THISQUARTER',
  'LASTQUARTER',
  'NEXTQUARTER',
  'QUARTER1',
  'QUARTER2',
  'QUARTER3',
  'QUARTER4',
  'THISYEAR',
  'LASTYEAR',
  'NEXTYEAR',
  'DATETIME',
])

export const ui5DynamicDateRangeDefaultOptions = Object.freeze([
  'DATE',
  'TODAY',
  'YESTERDAY',
  'TOMORROW',
  'FIRSTDAYWEEK',
  'LASTDAYWEEK',
  'FIRSTDAYMONTH',
  'LASTDAYMONTH',
  'FIRSTDAYQUARTER',
  'LASTDAYQUARTER',
  'FIRSTDAYYEAR',
  'LASTDAYYEAR',
  'DATERANGE',
  'DATETIMERANGE',
  'FROM',
  'TO',
  'FROMDATETIME',
  'TODATETIME',
  'YEARTODATE',
  'DATETOYEAR',
  'LASTMINUTES',
  'LASTHOURS',
  'LASTDAYS',
  'LASTWEEKS',
  'LASTMONTHS',
  'LASTQUARTERS',
  'LASTYEARS',
  'LASTMINUTESINCLUDED',
  'LASTHOURSINCLUDED',
  'LASTDAYSINCLUDED',
  'LASTWEEKSINCLUDED',
  'LASTMONTHSINCLUDED',
  'LASTQUARTERSINCLUDED',
  'LASTYEARSINCLUDED',
  'NEXTMINUTES',
  'NEXTHOURS',
  'NEXTDAYS',
  'NEXTWEEKS',
  'NEXTMONTHS',
  'NEXTQUARTERS',
  'NEXTYEARS',
  'NEXTMINUTESINCLUDED',
  'NEXTHOURSINCLUDED',
  'NEXTDAYSINCLUDED',
  'NEXTWEEKSINCLUDED',
  'NEXTMONTHSINCLUDED',
  'NEXTQUARTERSINCLUDED',
  'NEXTYEARSINCLUDED',
  'TODAYFROMTO',
  'THISWEEK',
  'LASTWEEK',
  'NEXTWEEK',
  'SPECIFICMONTH',
  'SPECIFICMONTHINYEAR',
  'THISMONTH',
  'LASTMONTH',
  'NEXTMONTH',
  'THISQUARTER',
  'LASTQUARTER',
  'NEXTQUARTER',
  'QUARTER1',
  'QUARTER2',
  'QUARTER3',
  'QUARTER4',
  'THISYEAR',
  'LASTYEAR',
  'NEXTYEAR',
  'DATETIME',
])
