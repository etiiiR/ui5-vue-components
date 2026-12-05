/** sap.ui.core.Popup z-index counter: every opened popup takes the next value (steps of 10, starting above 0). */
let lastZIndex = 0

/** Popup.setInitialZIndex: popups start at least at the given z-index. */
export function setUi5PopupInitialZIndex(initialZIndex: number) {
  lastZIndex = Math.max(initialZIndex, lastZIndex)
}

/** Popup.getLastZIndex */
export function getUi5PopupLastZIndex() {
  return lastZIndex
}

/** Popup.getNextZIndex */
export function getUi5PopupNextZIndex() {
  lastZIndex += 10
  return lastZIndex
}
