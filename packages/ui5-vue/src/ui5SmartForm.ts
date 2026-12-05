import type { Ui5ColumnContainerData, Ui5ColumnElementData, Ui5ColumnLayout } from './ui5Form'
import type { Ui5SmartFieldProps } from './ui5SmartField'

export interface Ui5SmartFormGroupElement {
  /** An ordered row of SmartFields that share a form label. */
  fields: readonly string[]
  label?: string
  layoutData?: Ui5ColumnElementData
}

export interface Ui5SmartFormGroup {
  key: string
  title?: string
  elements: readonly Ui5SmartFormGroupElement[]
  layoutData?: Ui5ColumnContainerData
}

export interface Ui5SmartFormProps extends Pick<Ui5SmartFieldProps, 'model' | 'entitySet' | 'context'> {
  groups: readonly Ui5SmartFormGroup[]
  title?: string
  editable?: boolean
  editTogglable?: boolean
  checkButton?: boolean
  layout?: Ui5ColumnLayout
}
