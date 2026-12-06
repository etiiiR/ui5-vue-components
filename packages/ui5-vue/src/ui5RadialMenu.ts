export interface Ui5RadialMenuItem {
  /** Unique among items in the same menu level. */
  id: string
  label: string
  /** A SAP icon name or sap-icon:// URI. */
  icon?: string
  disabled?: boolean
  children?: readonly Ui5RadialMenuItem[]
}

export type Ui5RadialMenuDensity = 'Inherit' | 'Cozy' | 'Compact'

export interface Ui5RadialMenuProps {
  items: readonly Ui5RadialMenuItem[]
  label?: string
  triggerLabel?: string
  backLabel?: string
  closeLabel?: string
  /** Popup density. Inherit uses the nearest UI5 density class when the menu opens. */
  density?: Ui5RadialMenuDensity
}

export interface Ui5RadialMenuPoint {
  x: number
  y: number
}

export interface Ui5RadialMenuSelectEvent {
  item: Ui5RadialMenuItem
  /** Item IDs from the top level through the selected action. */
  path: string[]
}

export interface Ui5RadialMenuPublicApi {
  /** Open at client coordinates, optionally returning focus to the given element. */
  openAt: (point: Ui5RadialMenuPoint, opener?: HTMLElement) => void
  openBy: (opener: HTMLElement) => void
  openContextMenu: (event: MouseEvent) => void
  close: () => void
}

function polarPoint(radius: number, angle: number) {
  const radians = angle * Math.PI / 180
  return {
    x: 50 + radius * Math.cos(radians),
    y: 50 + radius * Math.sin(radians),
  }
}

export function getUi5RadialSector(index: number, count: number) {
  const step = 360 / count
  const angle = index * step - 90
  const start = angle - step / 2 + 1.2
  const end = angle + step / 2 - 1.2
  const segments = Math.ceil((end - start) / 6)
  const arc = (radius: number, from: number, to: number) => Array.from({ length: segments + 1 }, (_, index) => {
    const { x, y } = polarPoint(radius, from + (to - from) * index / segments)
    return `${x.toFixed(2)}% ${y.toFixed(2)}%`
  })
  return {
    label: polarPoint(36, angle),
    clipPath: `polygon(${[...arc(49, start, end), ...arc(23, end, start)].join(', ')})`,
  }
}
