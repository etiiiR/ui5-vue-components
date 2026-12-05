import type { InjectionKey } from 'vue'

export type Ui5RadioButtonValueState = 'None' | 'Error' | 'Warning' | 'Success' | 'Information'
export type Ui5RadioButtonTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5RadioButtonTextAlign = 'Begin' | 'Center' | 'End' | 'Left' | 'Right'
export type Ui5RadioButtonWrappingType = 'Hyphenated' | 'Normal'

export interface Ui5RadioButtonProps {
  id?: string
  selected?: boolean
  groupName?: string
  text?: string | null
  enabled?: boolean
  editable?: boolean
  width?: string
  useEntireWidth?: boolean
  activeHandling?: boolean
  valueState?: Ui5RadioButtonValueState
  textAlign?: Ui5RadioButtonTextAlign
  textDirection?: Ui5RadioButtonTextDirection
  wrapping?: boolean
  wrappingType?: Ui5RadioButtonWrappingType
  tooltip?: string
  valueStateText?: string
  ariaLabel?: string
  ariaLabelledBy?: string[]
  ariaDescribedBy?: string[]
  tabIndex?: number
}

export interface Ui5RadioButtonSelectEvent {
  type: 'select'
  parameters: Readonly<{ selected: boolean }>
  getId: () => 'select'
  getParameter: (name: 'selected') => boolean
  getParameters: () => Readonly<{ selected: boolean }>
}

export type Ui5RadioButtonGroupMember = (selected: false) => void
const radioButtonGroups = new Map<string, Set<Ui5RadioButtonGroupMember>>()

export function registerUi5RadioButton(groupName: string, member: Ui5RadioButtonGroupMember) {
  let members = radioButtonGroups.get(groupName)
  if (!members) {
    members = new Set()
    radioButtonGroups.set(groupName, members)
  }
  members.add(member)
  return () => {
    members?.delete(member)
    if (members?.size === 0)
      radioButtonGroups.delete(groupName)
  }
}

export function deselectUi5RadioButtonGroup(groupName: string, selectedMember: Ui5RadioButtonGroupMember) {
  for (const member of radioButtonGroups.get(groupName) ?? []) {
    if (member !== selectedMember)
      member(false)
  }
}

/** Provided by Ui5RadioButtonGroup: its ItemNavigation owns arrow-key handling, like SAP's group parent check. */
export const ui5RadioButtonGroupParentKey: InjectionKey<true> = Symbol('ui5RadioButtonGroupParent')
