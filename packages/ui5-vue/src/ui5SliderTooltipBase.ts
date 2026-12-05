import type { InjectionKey, Ref } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

/** sap.m.SliderTooltipBase#getLabel: optional formatter a custom tooltip offers its parent slider. */
export type Ui5SliderTooltipLabelFormatter = (value: number | string, slider: unknown) => string | number

export interface Ui5SliderTooltipBaseProps {
  id?: string
  modelValue?: number
  visible?: boolean
  getLabel?: Ui5SliderTooltipLabelFormatter | null
}

export interface Ui5SliderTooltipBasePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getValue: () => number
  setValue: (value: number) => Ui5SliderTooltipBasePublicApi
  sliderValueChanged: (value: number) => void
}

/** Provided by Ui5Slider to the tooltips rendered in its customTooltips slot (the customTooltips aggregation). */
export interface Ui5SliderTooltipParent {
  /** Registers a tooltip in slot order and returns the slider-driven value for it. */
  register: (tooltip: { getLabel: () => Ui5SliderTooltipLabelFormatter | null | undefined }) => { value: Readonly<Ref<number>>, unregister: () => void }
}

export const ui5SliderTooltipParentKey: InjectionKey<Ui5SliderTooltipParent> = Symbol('ui5SliderTooltipParent')
