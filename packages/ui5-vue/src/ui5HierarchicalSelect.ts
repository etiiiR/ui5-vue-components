import type { Ui5SelectItem, Ui5SelectSeparatorItem } from './ui5Select'

type Ui5SelectOptionItem = Exclude<Ui5SelectItem, string | Ui5SelectSeparatorItem>

/** An item of the sap.uxap.HierarchicalSelect: secondLevel mirrors the item's "secondLevel" custom data. */
export type Ui5HierarchicalSelectItem = string | Ui5SelectSeparatorItem | (Ui5SelectOptionItem & { secondLevel?: boolean })

/** HierarchicalSelect#_applyHierarchyLevelClasses: picker items are first level unless marked as second level. */
export function ui5HierarchicalSelectItems(items: readonly Ui5HierarchicalSelectItem[]): Ui5SelectItem[] {
  return items.map((item) => {
    if (typeof item === 'string')
      return { key: item, text: item, styleClass: 'sapUxAPHierarchicalSelectFirstLevel' }
    if (item.type === 'Separator')
      return item
    const { secondLevel, ...rest } = item
    return { ...rest, styleClass: [rest.styleClass, secondLevel === true ? 'sapUxAPHierarchicalSelectSecondLevel' : 'sapUxAPHierarchicalSelectFirstLevel'].filter(Boolean).join(' ') }
  })
}
