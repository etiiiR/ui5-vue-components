let baseFontSize: number | undefined

const screenSizes: Record<string, number> = {
  phone: 240,
  tablet: 600,
  desktop: 1024,
  xxsmall: 240,
  xsmall: 320,
  small: 480,
  medium: 560,
  large: 768,
  xlarge: 960,
  xxlarge: 1120,
}

/** Matches the lazy, library-scoped sap.m.library.BaseFontSize cache. */
export function getUi5ColumnBaseFontSize() {
  baseFontSize ??= typeof document === 'undefined'
    ? 16
    : Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  return baseFontSize
}

/** Resolves sap.m.Column minScreenWidth using the pinned library breakpoints and units. */
export function getUi5ColumnMinScreenWidth(value: string | null | undefined) {
  if (!value)
    return 0

  const normalized = value.toLowerCase()
  const namedSize = screenSizes[normalized]
  if (namedSize !== undefined)
    return namedSize

  const match = normalized.match(/^(\d+(?:\.\d+)?)(px|em|rem)$/)
  if (!match)
    throw new Error('invalid CSS size("px", "em", "rem" required) or sap.m.ScreenSize enumeration for property "minScreenWidth"')

  const size = Number(match[1])
  return match[2] === 'px' ? size : size * getUi5ColumnBaseFontSize()
}

/** Resolves sap.m.Table contextualWidth; only named breakpoints and pixel values are valid. */
export function getUi5TableContextualWidth(value: string | number) {
  if (typeof value === 'number')
    return value
  if (!value)
    return 'inherit'

  const normalized = value.toLowerCase()
  if (normalized === 'auto' || normalized === 'inherit')
    return normalized

  const namedSize = screenSizes[normalized]
  if (namedSize !== undefined)
    return namedSize

  const match = normalized.match(/^(\d+(?:\.\d+)?)(px)$/)
  if (!match)
    throw new Error('invalid CSS size("px", "Auto", "auto", Inherit", "inherit" required) or sap.m.ScreenSize enumeration for property "contextualWidth"')

  return Number(match[1])
}
