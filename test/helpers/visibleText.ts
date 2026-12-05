/**
 * The text a user sees: SAPUI5 controls also render accessibility texts (e.g. a Button tooltip as "-tooltip"
 * sapUiInvisibleText), which textContent includes.
 */
export function visibleText(target: Element | { element: Element } | null | undefined): string {
  const element = target && 'element' in target ? target.element : target
  if (!element)
    return ''
  const clone = element.cloneNode(true) as Element
  clone.querySelectorAll('.sapUiInvisibleText').forEach(node => node.remove())
  return clone.textContent?.trim() ?? ''
}
