export type Ui5ListItemType = 'Inactive' | 'Active' | 'Navigation' | 'Detail' | 'DetailAndActive'
export type Ui5ListItemHighlight = 'None' | 'Error' | 'Warning' | 'Success' | 'Information' | `Indication${string}`
export type Ui5ListItemTextDirection = 'Inherit' | 'LTR' | 'RTL'

export interface Ui5ListItemBaseProps {
  id?: string
  visible?: boolean
  type?: Ui5ListItemType
  unread?: boolean
  selected?: boolean
  counter?: number | null
  highlight?: Ui5ListItemHighlight
  highlightText?: string
  navigated?: boolean
  ariaLabelledBy?: string[]
}
