import type { Ui5MenuItemPublicApi, Ui5MenuItemSettings } from './ui5MenuItem'

export interface Ui5MenuProps {
  id?: string
  title?: string | null
  items?: Ui5MenuItemSettings[]
  open?: boolean
  /** Internal composition hook for hosts that manage selection dismissal themselves. */
  keepOpenOnSelect?: boolean
}

export interface Ui5MenuEvent<TName extends string, TParameters extends Record<string, unknown> = Record<string, never>> {
  readonly type: TName
  readonly target: Ui5MenuPublicApi
  readonly parameters: Readonly<TParameters>
  getId: () => TName
  getSource: () => Ui5MenuPublicApi
  getParameter: <K extends keyof TParameters>(name: K) => TParameters[K]
  getParameters: () => Readonly<TParameters>
  preventDefault?: () => void
  isDefaultPrevented?: () => boolean
}

export interface Ui5MenuCloseEvent extends Ui5MenuEvent<'beforeClose', { item?: Ui5MenuItemPublicApi }> {
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export interface Ui5MenuPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getDomRefId: () => string
  getTitle: () => string
  setTitle: (value: string | null) => Ui5MenuPublicApi
  getItems: () => Ui5MenuItemSettings[]
  setItems: (value: Ui5MenuItemSettings[]) => Ui5MenuPublicApi
  addItem: (value: Ui5MenuItemSettings) => Ui5MenuPublicApi
  insertItem: (value: Ui5MenuItemSettings, index: number) => Ui5MenuPublicApi
  removeItem: (value: Ui5MenuItemSettings | number) => Ui5MenuItemSettings | null
  removeAllItems: () => Ui5MenuItemSettings[]
  indexOfItem: (value: Ui5MenuItemSettings) => number
  getSelectedItems: () => Ui5MenuItemSettings[]
  openBy: (opener?: HTMLElement | { getDomRef: () => HTMLElement | null } | null) => Ui5MenuPublicApi
  openAsContextMenu: (event: MouseEvent | KeyboardEvent | { clientX?: number, clientY?: number, offsetX?: number, offsetY?: number }, opener?: HTMLElement | { getDomRef: () => HTMLElement | null } | null) => Ui5MenuPublicApi
  close: (item?: Ui5MenuItemPublicApi) => Ui5MenuPublicApi
  isOpen: () => boolean
  getProperty: (name: 'title') => string
  setProperty: (name: 'title', value: string | null) => Ui5MenuPublicApi
  getAggregation: (name: 'items') => Ui5MenuItemSettings[]
  getMetadata: () => unknown
  isA: (name: string | string[]) => boolean
  toString: () => string
}

const ui5MenuInstances = new Map<string, Ui5MenuPublicApi>()

export function registerUi5MenuInstance(menu: Ui5MenuPublicApi) {
  const id = menu.getId()
  ui5MenuInstances.set(id, menu)
  return () => {
    if (ui5MenuInstances.get(id) === menu)
      ui5MenuInstances.delete(id)
  }
}

export function resolveUi5MenuInstance(id: string) {
  return ui5MenuInstances.get(id) ?? null
}
