import { createMetadata, ui5ElementMetadata } from './ui5InputBaseMetadata'

export interface Ui5CustomDataSettings {
  id?: string
  key?: string | null
  value?: unknown
  writeToDom?: boolean
}

type Ui5CustomDataListener = () => void
let generatedCustomDataId = 0

export const ui5CustomDataMetadata = createMetadata(
  'sap.ui.core.CustomData',
  'sap.ui.core',
  ui5ElementMetadata,
  {
    key: { name: 'key', type: 'string', defaultValue: null },
    value: { name: 'value', type: 'any', defaultValue: null },
    writeToDom: { name: 'writeToDom', type: 'boolean', defaultValue: false, since: '1.9.0' },
  },
  {},
  {},
  {},
  {},
  ['getKey', 'setKey', 'getValue', 'setValue', 'getWriteToDom', 'setWriteToDom'],
  { stereotype: 'element' },
)

/** Vue-native `sap.ui.core.CustomData` value for Element customData aggregations. */
export class Ui5CustomData {
  private readonly id: string
  private key: string | null
  private value: unknown
  private writeToDom: boolean
  private parent: unknown = null
  private readonly listeners = new Set<Ui5CustomDataListener>()

  constructor(settings: Ui5CustomDataSettings = {}) {
    this.id = settings.id ?? `ui5-custom-data-${++generatedCustomDataId}`
    this.key = settings.key ?? null
    this.value = settings.value ?? null
    this.writeToDom = settings.writeToDom ?? false
    if (this.key !== null && typeof this.key !== 'string')
      throw new TypeError(`CustomData key must be a string or null, received ${typeof this.key}`)
    if (typeof this.writeToDom !== 'boolean')
      throw new TypeError(`CustomData writeToDom must be boolean, received ${typeof this.writeToDom}`)
  }

  getId() { return this.id }
  getKey() { return this.key }
  getValue() { return this.value }
  getWriteToDom() { return this.writeToDom }
  getParent() { return this.parent }
  getMetadata() { return ui5CustomDataMetadata }

  isA(name: string | string[]) {
    const names = Array.isArray(name) ? name : [name]
    return names.some(candidate => candidate === 'sap.ui.core.CustomData' || candidate === 'sap.ui.core.Element')
  }

  setKey(value: string | null) {
    if (value !== null && typeof value !== 'string')
      throw new TypeError(`CustomData key must be a string or null, received ${typeof value}`)
    if (value === this.key)
      return this
    this.key = value
    this.notify()
    return this
  }

  setValue(value: unknown) {
    if (Object.is(value, this.value))
      return this
    this.value = value
    this.notify()
    return this
  }

  setWriteToDom(value: boolean) {
    if (typeof value !== 'boolean')
      throw new TypeError(`CustomData writeToDom must be boolean, received ${typeof value}`)
    if (value === this.writeToDom)
      return this
    this.writeToDom = value
    this.notify()
    return this
  }

  /** @internal */
  setParent(value: unknown) {
    if (value && this.parent && this.parent !== value)
      throw new Error(`CustomData#${this.id} already belongs to another parent`)
    this.parent = value
    return this
  }

  /** @internal */
  onChange(listener: Ui5CustomDataListener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  destroy() {
    const parent = this.parent as { removeCustomData?: (value: Ui5CustomData) => unknown } | null
    parent?.removeCustomData?.(this)
    this.parent = null
    this.listeners.clear()
    return this
  }

  private notify() {
    for (const listener of [...this.listeners])
      listener()
  }
}
