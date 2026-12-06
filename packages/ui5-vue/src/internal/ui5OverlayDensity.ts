export function hasLocalUi5CompactDensity(source: Element | null | undefined): boolean {
  const scope = source?.closest('.sapUiSizeCompact')
  // The teleported overlay already inherits the document density.
  return Boolean(scope && scope !== scope.ownerDocument.body && scope !== scope.ownerDocument.documentElement)
}
