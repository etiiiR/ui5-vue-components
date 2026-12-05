import type { Ui5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import type { InjectionKey } from 'vue'

export type Ui5ListBaseItemActionPressHandler = (action: unknown, listItem: unknown) => void

export interface Ui5ListBaseActionContext {
  getItemActionCount: () => number
  itemActionPress: Ui5ListBaseItemActionPressHandler
}

export const ui5ListBaseItemActionPressKey: InjectionKey<Ui5ListBaseActionContext> = Symbol('ui5-listbase-item-action-press')

export interface Ui5ListBaseListItemContext {
  getModelContext?: () => Ui5ModelContext
  getItemsModelName?: () => string | undefined
  getMode: () => string
  getIncludeItemInSelection: () => boolean
  getShowUnread: () => boolean
  getAriaRole: () => string | undefined
  /** ListBase#_hasNestedGrouping (sap.m.List with role "list"). */
  getNestedGrouping?: () => boolean
  /** ListItemBase#_getDeleteControl press: fires the list's delete event for a slotted item. */
  deleteItem?: (itemId: string) => void
  onItemBindingContextChange?: (item: {
    getBindingContextPath: (modelName?: string) => string | undefined
    getSelected: () => boolean
    isSelectable: () => boolean
    setSelected: (selected: boolean) => unknown
  }) => void
}

export const ui5ListBaseListItemContextKey: InjectionKey<Ui5ListBaseListItemContext> = Symbol('ui5-listbase-list-item')
