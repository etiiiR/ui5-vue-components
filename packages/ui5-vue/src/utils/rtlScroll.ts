export type RtlScrollModel = 'negative' | 'reverse' | 'default'

let cachedRtlScrollModel: RtlScrollModel | undefined

export function detectRtlScrollModel(): RtlScrollModel {
  if (cachedRtlScrollModel)
    return cachedRtlScrollModel
  if (typeof document === 'undefined' || !document.body)
    return 'negative'

  const viewport = document.createElement('div')
  const content = document.createElement('div')
  viewport.dir = 'rtl'
  viewport.style.cssText = 'position:absolute;left:-10000px;top:-10000px;width:4px;height:1px;overflow:scroll'
  content.style.cssText = 'width:8px;height:1px'
  viewport.appendChild(content)
  document.body.appendChild(viewport)

  if (viewport.scrollLeft > 0) {
    cachedRtlScrollModel = 'default'
  }
  else {
    viewport.scrollLeft = 1
    cachedRtlScrollModel = viewport.scrollLeft === 0 ? 'negative' : 'reverse'
  }

  viewport.remove()
  return cachedRtlScrollModel
}

/** Returns normalized distances from the left and right edges of an RTL scroller. */
export function getRtlScrollPositions(element: Pick<HTMLElement, 'scrollLeft' | 'scrollWidth' | 'clientWidth'>, model = detectRtlScrollModel()) {
  const maximum = Math.max(0, element.scrollWidth - element.clientWidth)
  let left: number

  switch (model) {
    case 'negative':
      left = maximum + element.scrollLeft
      break
    case 'reverse':
      left = maximum - element.scrollLeft
      break
    default:
      left = element.scrollLeft
  }

  left = Math.min(maximum, Math.max(0, left))
  return { left, right: maximum - left }
}
