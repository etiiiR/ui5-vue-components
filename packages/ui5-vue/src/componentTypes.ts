/**
 * Convenience types the package has always declared (props, listener and exposed-API shapes of single components).
 * They are derived from the components themselves, so they follow every change to a component's props, events
 * and `defineExpose` without being maintained by hand.
 */
import type { AllowedComponentProps, VNodeProps } from 'vue'
import type { Ui5ButtonPublicApi } from './ui5Button'
import type { Ui5ColumnProps } from './ui5Column'
import type Ui5Column from './Ui5Column.vue'
import type Ui5ColumnAIAction from './Ui5ColumnAIAction.vue'
import type Ui5ComboBoxTextField from './Ui5ComboBoxTextField.vue'
import type Ui5DatePicker from './Ui5DatePicker.vue'
import type Ui5FioriListReport from './Ui5FioriListReport.vue'
import type Ui5IntegrationCard from './Ui5IntegrationCard.vue'
import type Ui5List from './Ui5List.vue'
import type Ui5ListBase from './Ui5ListBase.vue'
import type Ui5MessageView from './Ui5MessageView.vue'
import type Ui5MultiComboBox from './Ui5MultiComboBox.vue'
import type Ui5Select from './Ui5Select.vue'
import type Ui5SmartLink from './Ui5SmartLink.vue'
import type Ui5TimePicker from './Ui5TimePicker.vue'

type Instance<C> = C extends abstract new (...args: never[]) => infer I ? I : never
type PropsOf<C> = Omit<Instance<C> extends { $props: infer P } ? P : never, keyof VNodeProps | keyof AllowedComponentProps>
type ListenersOf<C> = { [K in keyof PropsOf<C> as K extends `on${string}` ? K : never]: PropsOf<C>[K] }
type InputsOf<C> = { [K in keyof PropsOf<C> as K extends `on${string}` ? never : K]: PropsOf<C>[K] }

/** What a Button press event reports as its source. */
export type Ui5ButtonEventSource = Pick<Ui5ButtonPublicApi, 'getId' | 'getDomRef' | 'getText' | 'getEnabled'>

export type Ui5ColumnPropertyName = Exclude<keyof Ui5ColumnProps, 'id' | 'header' | 'footer' | 'headerMenu'>
export type Ui5ColumnEventListeners = ListenersOf<typeof Ui5Column>
export type Ui5ColumnAIActionProps = InputsOf<typeof Ui5ColumnAIAction>

export type Ui5ComboBoxTextFieldEventListeners = ListenersOf<typeof Ui5ComboBoxTextField>
export type Ui5DatePickerEventListeners = ListenersOf<typeof Ui5DatePicker>
export type Ui5TimePickerEventListeners = ListenersOf<typeof Ui5TimePicker>
export type Ui5MultiComboBoxEventListeners = ListenersOf<typeof Ui5MultiComboBox>
export type Ui5SelectProps = InputsOf<typeof Ui5Select>
export type Ui5SelectEventListeners = ListenersOf<typeof Ui5Select>

export type Ui5ListBaseEventListeners = ListenersOf<typeof Ui5ListBase>
export type Ui5ListEventListeners = ListenersOf<typeof Ui5List>
export type Ui5MessageViewEventListeners = ListenersOf<typeof Ui5MessageView>

export type Ui5IntegrationCardProps = PropsOf<typeof Ui5IntegrationCard>
/** The scope of the ListReport slots (filters, table, actions, ...). */
export type Ui5FioriListReportSlotContext = Parameters<NonNullable<Instance<typeof Ui5FioriListReport>['$slots']['default']>>[0]
/** The semantic-object navigation of a SmartLink. */
export type Ui5SmartLinkNavigation = NonNullable<InputsOf<typeof Ui5SmartLink>['navigation']>
