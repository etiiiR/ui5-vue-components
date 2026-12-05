/** sap.tnt.RenderMode */
export type Ui5InfoLabelRenderMode = 'Loose' | 'Narrow'

export interface Ui5InfoLabelProps {
  id?: string
  text?: string
  renderMode?: Ui5InfoLabelRenderMode
  colorScheme?: number
  width?: string
  displayOnly?: boolean
  textDirection?: 'Inherit' | 'LTR' | 'RTL'
  icon?: string
  tooltip?: string
}

/** InfoLabelRenderer: a colorScheme outside 1..10 falls back to the default 7. */
export function ui5InfoLabelColorScheme(colorScheme: number) {
  return colorScheme < 1 || colorScheme > 10 ? 7 : colorScheme
}
