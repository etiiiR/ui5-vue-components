import { createMetadata, ui5ElementMetadata } from './ui5InputBaseMetadata'

export interface Ui5DateRangeSettings {
  id?: string
  startDate?: Date | null
  endDate?: Date | null
}

let generatedDateRangeId = 0

export const ui5DateRangeMetadata = createMetadata(
  'sap.ui.unified.DateRange',
  'sap.ui.unified',
  ui5ElementMetadata,
  {
    startDate: { name: 'startDate', type: 'object', defaultValue: null },
    endDate: { name: 'endDate', type: 'object', defaultValue: null },
  },
  {},
  {},
  {},
  {},
  ['getStartDate', 'setStartDate', 'getEndDate', 'setEndDate'],
  { stereotype: 'element' },
)

/** Vue-native value for DateRange instances passed by Calendar weekNumberSelect. */
export class Ui5DateRange {
  startDate: Date | null
  endDate: Date | null
  private readonly id!: string
  private parent: unknown = null
  private readonly changeListeners!: Set<() => void>

  constructor(settings: Ui5DateRangeSettings = {}) {
    Object.defineProperty(this, 'id', { value: settings.id ?? ['ui5-date-range-', ++generatedDateRangeId].join(''), enumerable: false })
    Object.defineProperty(this, 'parent', { value: null, writable: true, enumerable: false })
    Object.defineProperty(this, 'changeListeners', { value: new Set<() => void>(), enumerable: false })
    this.startDate = validateDateRangeValue(settings.startDate ?? null, 'startDate')
    this.endDate = validateDateRangeValue(settings.endDate ?? null, 'endDate')
  }

  getId() { return this.id }
  getMetadata() { return ui5DateRangeMetadata }
  getParent() { return this.parent }
  getStartDate() { return this.startDate }
  getEndDate() { return this.endDate }

  setStartDate(value: Date | null | undefined, invalidate?: boolean) {
    const next = validateDateRangeValue(value, 'startDate')
    if (!sameDateValue(this.startDate, next)) {
      this.startDate = next
      if (invalidate !== true)
        this.notifyChange()
    }
    return this
  }

  setEndDate(value: Date | null | undefined, invalidate?: boolean) {
    const next = validateDateRangeValue(value, 'endDate')
    if (!sameDateValue(this.endDate, next)) {
      this.endDate = next
      if (invalidate !== true)
        this.notifyChange()
    }
    return this
  }

  onChange(listener: () => void) {
    this.changeListeners.add(listener)
    return () => this.changeListeners.delete(listener)
  }

  private notifyChange() {
    for (const listener of [...this.changeListeners])
      listener()
  }

  setParent(value: unknown) {
    if (value && this.parent && this.parent !== value)
      throw new Error(['DateRange#', this.id, ' already belongs to another parent'].join(''))
    this.parent = value
    return this
  }

  isA(name: string | string[]) {
    const names = Array.isArray(name) ? name : [name]
    return names.some(candidate => candidate === 'sap.ui.unified.DateRange' || candidate === 'sap.ui.core.Element')
  }

  destroy() {
    const parent = this.parent as { removeSelectedDate?: (value: Ui5DateRange) => unknown } | null
    parent?.removeSelectedDate?.(this)
    this.parent = null
    this.changeListeners.clear()
    return this
  }
}

function sameDateValue(left: Date | null, right: Date | null) {
  if (left === right)
    return true
  if (left === null || right === null || left.constructor !== right.constructor)
    return false
  return left.getTime() === right.getTime()
}

function validateDateRangeValue(value: Date | null | undefined, property: string) {
  if (value == null)
    return null
  if (!isDateObject(value) || Number.isNaN(value.getTime()))
    throw new TypeError(['DateRange ', property, ' must be a valid Date or null'].join(''))
  if (value.getFullYear() < 1 || value.getFullYear() > 9999)
    throw new RangeError(['DateRange ', property, ' year must be between 1 and 9999'].join(''))
  return value
}

function isDateObject(value: unknown): value is Date {
  return value !== null && typeof value === 'object' && Object.prototype.toString.call(value) === '[object Date]'
}
