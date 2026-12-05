import type { CSSProperties } from 'vue'

function isCssColor(value: string) {
  const css = (globalThis as { CSS?: { supports?: (property: string, value: string) => boolean } }).CSS
  return typeof css?.supports !== 'function' || css.supports('color', value)
}

function encodeCssUrl(value: string) {
  return value.replace(/["\\\n\r]/g, char => `\\${char.charCodeAt(0).toString(16)} `)
}

/** sap.m.BackgroundHelper.addBackgroundColorStyles (1.153.0); the root also gets `sapUiGlobalBackgroundColor`. */
export function getUi5BackgroundColorStyles(color: string | null | undefined, imageUrl: string | null | undefined): CSSProperties {
  const validColor = color && isCssColor(color) ? color : ''
  if (!validColor && !imageUrl)
    return {}
  return { backgroundImage: 'none', filter: 'none', ...(validColor ? { backgroundColor: validColor } : {}) }
}

/** Inline style of sap.m.BackgroundHelper.renderBackgroundImageTag (1.153.0); the tag also gets `sapUiGlobalBackgroundImage`. */
export function getUi5BackgroundImageStyles(imageUrl: string | null | undefined, repeat: boolean, opacity: number): CSSProperties {
  const opacityStyle = opacity === 1 ? {} : { opacity: Math.min(opacity, 1) }
  if (!imageUrl)
    return opacityStyle
  return {
    display: 'block',
    backgroundImage: `url("${encodeCssUrl(imageUrl)}")`,
    backgroundRepeat: repeat ? 'repeat' : 'no-repeat',
    ...(repeat ? { backgroundPosition: 'left top' } : { backgroundSize: 'cover', backgroundPosition: 'center' }),
    ...opacityStyle,
  }
}
