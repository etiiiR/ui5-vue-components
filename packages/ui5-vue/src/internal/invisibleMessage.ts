import { ref } from 'vue'

/** sap.ui.core.InvisibleMessageMode */
export type Ui5InvisibleMessageMode = 'Polite' | 'Assertive'

/** Texts of the polite/assertive live regions rendered once by Ui5InvisibleMessage (sap.ui.core.InvisibleMessage). */
export const invisibleMessageTexts = {
  Polite: ref(''),
  Assertive: ref(''),
}

let owner = 0
let nextConsumer = 0
const activeOwner = ref(0)
const consumers: number[] = []

/** Registers a consumer; the first registered one renders the live regions (single static-area instance). */
export function registerInvisibleMessageConsumer(): number {
  const id = ++nextConsumer
  consumers.push(id)
  if (!owner)
    activeOwner.value = owner = id
  return id
}

export function unregisterInvisibleMessageConsumer(id: number) {
  consumers.splice(consumers.indexOf(id), 1)
  if (owner === id)
    activeOwner.value = owner = consumers[0] ?? 0
}

export function isInvisibleMessageOwner(id: number) {
  return activeOwner.value === id
}

/** InvisibleMessage#announce: invalid modes fall back to Polite; the text is cleared after 3s if unchanged. */
export function announce(text: string, mode: Ui5InvisibleMessageMode = 'Polite') {
  const region = invisibleMessageTexts[mode === 'Assertive' ? 'Assertive' : 'Polite']
  region.value = ''
  region.value = text
  setTimeout(() => {
    if (region.value === text)
      region.value = ''
  }, 3000)
}
