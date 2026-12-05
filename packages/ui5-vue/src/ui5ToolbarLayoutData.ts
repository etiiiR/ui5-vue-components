import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { createMetadata, ui5ElementMetadata } from './ui5InputBaseMetadata'

export interface Ui5ToolbarLayoutDataSettings {
  id?: string
  shrinkable?: boolean
  minWidth?: string | null
  maxWidth?: string | null
}

export interface Ui5ToolbarLayoutDataParent {
  getDomRef?: () => HTMLElement | null
}

const ui5LayoutDataMetadata = createMetadata(
  'sap.ui.core.LayoutData',
  'sap.ui.core',
  ui5ElementMetadata,
  {},
  {},
  {},
  {},
  {},
  ['invalidate', 'setLayoutData'],
  { stereotype: 'element', abstract: true },
)

export const ui5ToolbarLayoutDataMetadata = createMetadata(
  'sap.m.ToolbarLayoutData',
  'sap.m',
  ui5LayoutDataMetadata,
  {
    shrinkable: { name: 'shrinkable', type: 'boolean', defaultValue: false, group: 'Behavior' },
    minWidth: { name: 'minWidth', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    maxWidth: { name: 'maxWidth', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
  },
  {},
  {},
  {},
  {},
  ['getParentStyle', 'applyProperties'],
  { stereotype: 'element' },
)

let generatedId = 0

/** Vue-native layout data matching sap.m.ToolbarLayoutData. */
export class Ui5ToolbarLayoutData {
  private readonly id: string
  private shrinkable: boolean
  private minWidth: string | null
  private maxWidth: string | null
  private parent: Ui5ToolbarLayoutDataParent | null = null

  constructor(settings: Ui5ToolbarLayoutDataSettings = {}) {
    this.id = settings.id ?? `ui5-toolbar-layout-data-${++generatedId}`
    this.shrinkable = settings.shrinkable ?? false
    this.minWidth = settings.minWidth ?? null
    this.maxWidth = settings.maxWidth ?? null
  }

  getId() { return this.id }
  getParent() { return this.parent }
  getMetadata(): Ui5ManagedObjectMetadata { return ui5ToolbarLayoutDataMetadata }
  toString() { return `Element sap.m.ToolbarLayoutData#${this.id}` }
  isA(name: string | string[]) {
    const names = Array.isArray(name) ? name : [name]
    return names.some(candidate => candidate === 'sap.m.ToolbarLayoutData' || candidate === 'sap.ui.core.LayoutData' || candidate === 'sap.ui.core.Element')
  }

  getShrinkable() { return this.shrinkable }

  setShrinkable(value: boolean) {
    this.shrinkable = value
    return this
  }

  getMinWidth(): string | null { return this.minWidth }

  setMinWidth(value: string | null) {
    this.minWidth = value
    return this
  }

  getMaxWidth(): string | null { return this.maxWidth }

  setMaxWidth(value: string | null) {
    this.maxWidth = value
    return this
  }

  getProperty(name: 'shrinkable' | 'minWidth' | 'maxWidth'): boolean | string | null {
    return name === 'shrinkable' ? this.shrinkable : name === 'minWidth' ? this.minWidth : this.maxWidth
  }

  setProperty(name: 'shrinkable' | 'minWidth' | 'maxWidth', value: boolean | string | null) {
    if (name === 'shrinkable')
      return this.setShrinkable(Boolean(value))
    return name === 'minWidth' ? this.setMinWidth(typeof value === 'string' ? value : null) : this.setMaxWidth(typeof value === 'string' ? value : null)
  }

  setParent(parent: Ui5ToolbarLayoutDataParent | null) {
    this.parent = parent
    return this
  }

  getParentStyle(): CSSStyleDeclaration | Record<string, never> {
    const element = this.parent?.getDomRef?.()
    return element?.style ?? {}
  }

  applyProperties() {
    const style = this.getParentStyle()
    style.minWidth = this.minWidth as string
    style.maxWidth = this.maxWidth as string
    return this
  }
}
