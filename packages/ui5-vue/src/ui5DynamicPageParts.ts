import type { InjectionKey, Ref } from 'vue'
import type { Ui5DynamicPageLandmarkInfo } from './ui5DynamicPage'

export type Ui5DynamicPagePartBackground = 'Solid' | 'Translucent' | 'Transparent'
export type Ui5DynamicPageTitleArea = 'Begin' | 'Middle'

export interface Ui5DynamicPageTitleProps {
  id?: string
  primaryArea?: Ui5DynamicPageTitleArea
  areaShrinkRatio?: string
  backgroundDesign?: Ui5DynamicPagePartBackground | null
  ariaDescribedBy?: readonly string[]
  /** Enable standalone title toggling. The page owns this setting when used in its title slot. */
  toggleEnabled?: boolean
  ariaControls?: string
}

export interface Ui5DynamicPageHeaderProps {
  id?: string
  pinnable?: boolean
  backgroundDesign?: Ui5DynamicPagePartBackground | null
  /** Show the standalone collapse button when the header is expanded. */
  collapsible?: boolean
  label?: string
}

export type Ui5DynamicPageAccessibleLandmarkInfoProps = Pick<Ui5DynamicPageLandmarkInfo, 'rootRole' | 'rootLabel' | 'headerRole' | 'headerLabel' | 'contentRole' | 'contentLabel' | 'footerRole' | 'footerLabel' | 'headerContentLabel'>

export interface Ui5DynamicPageTitleStateChangeEvent {
  type: 'stateChange'
  parameters: Readonly<{ isExpanded: boolean }>
  getParameter: (name: 'isExpanded') => boolean
  getParameters: () => Readonly<{ isExpanded: boolean }>
}

export interface Ui5DynamicPagePartsContext {
  titleId: Readonly<Ref<string>>
  headerId: Readonly<Ref<string>>
  expanded: Readonly<Ref<boolean>>
  pinned: Readonly<Ref<boolean>>
  pinnable: Readonly<Ref<boolean>>
  toggleEnabled: Readonly<Ref<boolean>>
  phone: Readonly<Ref<boolean>>
  headerLabel: Readonly<Ref<string>>
  headerHidden: Readonly<Ref<boolean>>
  toggle: (source: 'title' | 'indicator') => void
  hoverIndicator: (hovered: boolean) => void
}

export const ui5DynamicPagePartsKey: InjectionKey<Ui5DynamicPagePartsContext> = Symbol('ui5DynamicPageParts')

export function ui5DynamicPageTitleShrinkFactors(value: string | undefined, primary: Ui5DynamicPageTitleArea | undefined) {
  const fallback = primary === 'Middle' ? [1.6, 1, 1.6] : [1, 1.6, 1.6]
  const pieces = value?.split(':')
  if (pieces?.length !== 3 || pieces.some(piece => !piece.trim()))
    return fallback
  const ratios = pieces.map(Number)
  if (ratios.some(ratio => !Number.isFinite(ratio) || ratio < 0))
    return fallback
  const minimum = Math.min(...ratios)
  return minimum > 1 ? ratios.map(ratio => ratio / minimum) : ratios
}
