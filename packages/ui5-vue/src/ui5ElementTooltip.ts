export interface Ui5TooltipBaseLike {
  getText: () => string | null | undefined
  destroy?: () => unknown
}

export type Ui5ElementTooltip = string | Ui5TooltipBaseLike | null

export function getTooltipAsString(tooltip: Ui5ElementTooltip | undefined): string | undefined {
  return typeof tooltip === 'string' ? tooltip : undefined
}

export function getTooltipText(tooltip: Ui5ElementTooltip | undefined): string | null | undefined {
  return tooltip && typeof tooltip !== 'string' ? tooltip.getText() : tooltip
}
