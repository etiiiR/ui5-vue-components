import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5StepInputMessageKey = 'decrease' | 'increase'

/** sap.m STEP_INPUT_DECREASE_BTN / STEP_INPUT_INCREASE_BTN (SAPUI5 1.153.0): alt and tooltip of the step icons. */
export const ui5StepInputMessages: Ui5MessageBundles<Ui5StepInputMessageKey> = {
  en: { decrease: 'Decrease', increase: 'Increase' },
  de: { decrease: 'Verkleinern', increase: 'Vergrößern' },
  fr: { decrease: 'Diminuer', increase: 'Augmenter' },
  it: { decrease: 'Riduci', increase: 'Aumenta' },
}
