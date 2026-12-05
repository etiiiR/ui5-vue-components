/** sap.f.HeroBannerActionsPlacement (SAPUI5 1.153): actions at the top end of the header, or below the heading. */
export type Ui5HeroBannerActionsPlacement = 'TopEnd' | 'BottomStart'
/** sap.f.HeroBannerColumnsRatio (SAPUI5 1.153): takes effect only with end content. */
export type Ui5HeroBannerColumnsRatio = 'FirstWider' | 'Equal'
/** sap.f.HeroBannerHeaderBlockPlacement (SAPUI5 1.153): Bottom pushes the header down when there is only end content. */
export type Ui5HeroBannerHeaderBlockPlacement = 'Top' | 'Bottom'

/** The grid columns of the banner blocks for a columns ratio (ui5-banner-columns-first-wider / -equal). */
export function ui5HeroBannerColumns(ratio: Ui5HeroBannerColumnsRatio): string {
  return ratio === 'Equal' ? '1fr 1fr' : '2fr 1fr'
}

/**
 * HeroBanner#backgroundImage takes any CSS background-image value (`url("…")`, a gradient); a bare image path is
 * wrapped in url() for compatibility.
 */
export function ui5HeroBannerBackgroundImage(value: string): string | undefined {
  const trimmed = value.trim()
  if (!trimmed)
    return undefined
  return /^(?:url|image-set|(?:repeating-)?(?:linear|radial|conic)-gradient|var)\(|^none$|^inherit$|^initial$/i.test(trimmed) ? trimmed : `url("${trimmed.replace(/"/g, '\\"')}")`
}
