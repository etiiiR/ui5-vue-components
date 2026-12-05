import type { Ui5PopoverProps, Ui5PopoverPublicApi } from './ui5Popover'
import { createApp } from 'vue'
import Ui5Popover from './Ui5Popover.vue'

export interface Ui5PopoverMount {
  control: Ui5PopoverPublicApi
  unmount: () => void
}

/** Native Vue hosting counterpart of constructing a Popover and calling placeAt. */
export function mountUi5Popover(target: string | Element, props: Ui5PopoverProps = {}): Ui5PopoverMount {
  const element = typeof target === 'string' ? document.getElementById(target) ?? document.querySelector(target) : target
  if (!element)
    throw new Error(`Popover mount target does not exist: ${target}`)
  const app = createApp(Ui5Popover, { ...props })
  const control = app.mount(element) as unknown as Ui5PopoverPublicApi
  return { control, unmount: () => app.unmount() }
}
