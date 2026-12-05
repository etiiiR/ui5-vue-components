import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { createMetadata, ui5ElementMetadata } from './ui5InputBaseMetadata'

export type Ui5BadgeAnimationType = 'Full' | 'Update'

export interface Ui5BadgeCustomDataSettings {
  id?: string
  value?: string | number | null
  visible?: boolean
  animation?: Ui5BadgeAnimationType
}

export interface Ui5BadgeParent {
  updateBadgeValue: (value: string) => unknown
  updateBadgeVisibility: (visible: boolean) => unknown
  updateBadgeAnimation: (animation: Ui5BadgeAnimationType) => unknown
}

type BadgeChangeListener = (property: 'value' | 'visible' | 'animation') => void
let generatedBadgeCustomDataId = 0

const ui5CoreCustomDataMetadata = createMetadata(
  'sap.ui.core.CustomData',
  'sap.ui.core',
  ui5ElementMetadata,
  {
    key: { name: 'key', type: 'string', defaultValue: '' },
    value: { name: 'value', type: 'any', defaultValue: null },
    writeToDom: { name: 'writeToDom', type: 'boolean', defaultValue: false },
  },
)

export const ui5BadgeCustomDataMetadata = createMetadata(
  'sap.m.BadgeCustomData',
  'sap.m',
  ui5CoreCustomDataMetadata,
  {
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance' },
    animation: { name: 'animation', type: 'sap.m.BadgeAnimationType', defaultValue: 'Full', group: 'Appearance', since: '1.87.0' },
  },
  {},
  {},
  {},
  {},
  ['getParent', 'getId', 'getMetadata', 'isA'],
  { stereotype: 'element' },
)

/** Vue-native counterpart of `sap.m.BadgeCustomData` from OpenUI5 1.153.0. */
export class Ui5BadgeCustomData {
  private readonly id: string
  private value: string
  private visible: boolean
  private animation: Ui5BadgeAnimationType
  private writeToDom = false
  private parent: Ui5BadgeParent | null = null
  private readonly listeners = new Set<BadgeChangeListener>()

  constructor(settings: Ui5BadgeCustomDataSettings = {}) {
    this.id = settings.id ?? `ui5-badge-custom-data-${++generatedBadgeCustomDataId}`
    this.value = settings.value == null ? '' : String(settings.value)
    this.visible = settings.visible ?? true
    this.animation = settings.animation ?? 'Full'
  }

  getId() { return this.id }
  getKey() { return 'badge' }
  setKey(_key: string) { return this }
  getValue() { return this.value }
  getWriteToDom() { return this.writeToDom }
  getVisible() { return this.visible }
  getAnimation() { return this.animation }
  getParent() { return this.parent }
  getMetadata(): Ui5ManagedObjectMetadata { return ui5BadgeCustomDataMetadata }

  isA(name: string | string[]) {
    const names = Array.isArray(name) ? name : [name]
    return names.some(candidate => candidate === 'sap.m.BadgeCustomData' || candidate === 'sap.ui.core.CustomData' || candidate === 'sap.ui.core.Element')
  }

  setValue(value: string | number | null | undefined) {
    const next = value == null ? '' : String(value)
    if (next === this.value)
      return this
    this.value = next
    this.parent?.updateBadgeValue(next)
    this.notify('value')
    return this
  }

  setWriteToDom(writeToDom: boolean) {
    this.writeToDom = writeToDom
    return this
  }

  setVisible(visible: boolean) {
    if (visible === this.visible)
      return this
    this.visible = visible
    this.parent?.updateBadgeVisibility(visible)
    this.notify('visible')
    return this
  }

  setAnimation(animation: Ui5BadgeAnimationType) {
    if (animation === this.animation)
      return this
    this.animation = animation
    this.parent?.updateBadgeAnimation(animation)
    this.notify('animation')
    return this
  }

  /** @internal */
  setParent(parent: Ui5BadgeParent | null) {
    this.parent = parent
    return this
  }

  /** @internal */
  onChange(listener: BadgeChangeListener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify(property: 'value' | 'visible' | 'animation') {
    for (const listener of [...this.listeners])
      listener(property)
  }
}
