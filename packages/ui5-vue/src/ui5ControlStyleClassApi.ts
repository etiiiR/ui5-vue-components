export interface Ui5ControlStyleClassApi<TApi> {
  addStyleClass: (styleClass: string | null | undefined) => TApi
  removeStyleClass: (styleClass: string | null | undefined) => TApi
  toggleStyleClass: (styleClass: string | null | undefined, add?: boolean) => TApi
  hasStyleClass: (styleClass: string | null | undefined) => boolean
}

function splitStyleClasses(styleClass: string | null | undefined): string[] {
  if (!styleClass || /["']/.test(styleClass))
    return []
  return styleClass.trim().split(/\s+/).filter(Boolean)
}

export function createUi5ControlStyleClassApi<TApi>(
  getStyleClasses: () => string[],
  setStyleClasses: (styleClasses: string[]) => void,
  getDomRef: () => Element | null,
  getApi: () => TApi,
): Ui5ControlStyleClassApi<TApi> {
  function updateStyleClasses(next: Set<string>) {
    const previous = new Set(getStyleClasses())
    const classes = [...next]
    setStyleClasses(classes)
    const domRef = getDomRef()
    if (domRef) {
      for (const name of previous) {
        if (!next.has(name))
          domRef.classList.remove(name)
      }
      for (const name of next) {
        if (!previous.has(name))
          domRef.classList.add(name)
      }
    }
  }

  function addStyleClass(styleClass: string | null | undefined) {
    const next = new Set(getStyleClasses())
    for (const name of splitStyleClasses(styleClass))
      next.add(name)
    updateStyleClasses(next)
    return getApi()
  }

  function removeStyleClass(styleClass: string | null | undefined) {
    const removed = new Set(splitStyleClasses(styleClass))
    updateStyleClasses(new Set(getStyleClasses().filter(name => !removed.has(name))))
    return getApi()
  }

  function toggleStyleClass(styleClass: string | null | undefined, add?: boolean) {
    const next = new Set(getStyleClasses())
    for (const name of splitStyleClasses(styleClass)) {
      if (add === true || (add === undefined && !next.has(name)))
        next.add(name)
      else
        next.delete(name)
    }
    updateStyleClasses(next)
    return getApi()
  }

  function hasStyleClass(styleClass: string | null | undefined) {
    const current = new Set(getStyleClasses())
    const names = splitStyleClasses(styleClass)
    return names.length > 0 && names.every(name => current.has(name))
  }

  return { addStyleClass, removeStyleClass, toggleStyleClass, hasStyleClass }
}
