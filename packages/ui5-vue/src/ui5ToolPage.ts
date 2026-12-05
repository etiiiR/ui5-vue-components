import type { InjectionKey, Ref } from 'vue'

/** sap.m.PageBackgroundDesign */
export type Ui5ToolPageBackgroundDesign = 'Standard' | 'Solid' | 'List' | 'Transparent'

/** ToolPage TP_RANGE_SET: S below 600px window width, else M (phones are always S). */
export type Ui5ToolPageMediaRange = 'S' | 'M'
export const UI5_TOOL_PAGE_BREAKPOINT = 600

export function ui5ToolPageMediaRange(windowWidth: number, phone = false): Ui5ToolPageMediaRange {
  return phone || windowWidth < UI5_TOOL_PAGE_BREAKPOINT ? 'S' : 'M'
}

/** Provided by Ui5ToolPage to its sideContent (sap.tnt.SideNavigation): expanded state and the item-select hook. */
export interface Ui5ToolPageContext {
  sideExpanded: Readonly<Ref<boolean>>
  /** ToolPage#_onSideNavigationItemSelect: on the S layout the side content collapses after a selection. */
  onSideNavigationItemSelect: () => void
}

export const ui5ToolPageKey: InjectionKey<Ui5ToolPageContext> = Symbol('ui5ToolPage')
