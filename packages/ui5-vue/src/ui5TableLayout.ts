export function measureHorizontalScrollbarHeight(element: HTMLElement, overlayScrollbarFallback = 0): number {
  if (element.scrollWidth <= element.clientWidth + 1)
    return 0

  const style = element.ownerDocument.defaultView?.getComputedStyle(element)
  const borderTop = Number.parseFloat(style?.borderTopWidth ?? '') || 0
  const borderBottom = Number.parseFloat(style?.borderBottomWidth ?? '') || 0
  const measuredHeight = Math.max(0, element.offsetHeight - element.clientHeight - borderTop - borderBottom)
  return Math.max(measuredHeight, overlayScrollbarFallback)
}
