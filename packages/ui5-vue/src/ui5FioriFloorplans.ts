import type { ODataControlMetadataRequest, ODataControlOverrides } from '@ui5-vue/odata/controlMetadata'
import type { ODataDraftEditor } from '@ui5-vue/odata/draftEditor'
import type { ODataContext, ODataModel } from '@ui5-vue/odata/model'
import type { ODataDraftSessionState } from '@ui5-vue/odata/v4'
import type { Ui5DynamicPageProps } from './ui5DynamicPage'
import type { Ui5FioriEntityActionOptions, Ui5FioriEntityActionScope } from './ui5FioriEntityActions'
import type { Ui5FlexibleColumn, Ui5FlexibleColumnLayoutType } from './ui5FlexibleColumnLayout'
import type { Ui5MacroTableProps } from './ui5MacroTable'
import type { Ui5MetadataFormProps } from './ui5MetadataForm'
import type { Ui5ObjectPageLayoutProps } from './ui5ObjectPage'
import type { Ui5ODataDraftCreateConfig } from './ui5ODataDraftCreate'
import type { ODataTableVariantCollection } from './ui5ODataTableVariants'

export interface Ui5FioriListReportProps {
  title: string
  subtitle?: string
  metadata: ODataControlMetadataRequest
  model: ODataModel
  overrides?: ODataControlOverrides
  table?: Omit<Ui5MacroTableProps, 'metadata' | 'model' | 'overrides' | 'settings' | 'resultSearch' | 'searchText'>
  showFilters?: boolean
  showResults?: boolean
  liveMode?: boolean
  basicSearch?: boolean
  adaptFilters?: boolean
  /** Apply the service's filter defaults to the Standard view. */
  useAnnotatedFilters?: boolean
  draftEditingStatus?: boolean
  variantManagement?: boolean
  /** False while the views of the page variant are still loading (a back end persistence such as the flex LRep). */
  variantsReady?: boolean
  /** Save View offers Public (shared views). */
  variantsPublic?: boolean
  /** The key of a new view (a back end persistence passes its file names). */
  createVariantKey?: () => string
  createDraft?: Ui5ODataDraftCreateConfig
  pageOptions?: Partial<Ui5DynamicPageProps> & Record<string, unknown>
}

export type Ui5FioriAnalyticalViewMode = 'hybrid' | 'chart' | 'table'

export interface Ui5FioriV2AnalyticalChartConfig {
  path: string
  dimension: string
  /** The service aggregates this measure using its declared aggregation rule. */
  measure: { path: string }
  title: string
  chartType?: string
}

export function resolveAnalyticalViewMode(value: unknown, fallback: Ui5FioriAnalyticalViewMode): Ui5FioriAnalyticalViewMode {
  return value === 'hybrid' || value === 'chart' || value === 'table' ? value : fallback
}

export interface Ui5FioriAnalyticalViewSwitcherScope {
  mode: Ui5FioriAnalyticalViewMode
  select: (mode: Ui5FioriAnalyticalViewMode) => void
}

export interface Ui5FioriObjectSubSection {
  key: string
  title: string
  metadata?: ODataControlMetadataRequest
  table?: Omit<Ui5MacroTableProps, 'metadata' | 'model' | 'draft'>
  form?: Omit<Ui5MetadataFormProps, 'metadata' | 'context' | 'draft' | 'display'>
}

export interface Ui5FioriObjectSection extends Ui5FioriObjectSubSection {
  subSections?: readonly Ui5FioriObjectSubSection[]
}

export type Ui5FioriObjectPageAnchorOptions = Omit<Ui5ObjectPageLayoutProps, 'selectedSection' | 'useIconTabBar'>

export type Ui5FioriObjectSectionTransform = (
  sections: readonly Ui5FioriObjectSection[],
  scope: { area: 'body' | 'header', context?: ODataContext },
) => readonly Ui5FioriObjectSection[]

export interface Ui5FioriObjectPageProps extends Ui5FioriEntityActionOptions {
  title?: string
  titlePath?: string
  subtitle?: string
  context?: ODataContext
  metadata?: ODataControlMetadataRequest
  model?: ODataModel
  editor?: ODataDraftEditor
  sections?: readonly Ui5FioriObjectSection[]
  /** Extend or reorder visible facets before the page renders them. */
  transformSections?: Ui5FioriObjectSectionTransform
  /** Tabs render one section at a time. Anchors keep sections in one scrolling page. */
  sectionNavigation?: 'tabs' | 'anchors'
  anchorLayoutOptions?: Ui5FioriObjectPageAnchorOptions
  /** Enable saved views on section tables by default. */
  variantManagement?: boolean
  pageOptions?: Partial<Ui5DynamicPageProps>
}

export type Ui5FioriObjectTableVariants = Record<string, ODataTableVariantCollection>

export type Ui5FioriObjectDraftAction = 'edit' | 'activate' | 'discard' | 'submit' | 'reset'

export interface Ui5FioriObjectDraftScope {
  state: ODataDraftSessionState
  busy: boolean
  queued: number
  indicator: 'Saving' | 'Saved' | 'Clear'
  lockedBy?: string
  error?: Error
  labels: Readonly<Record<Ui5FioriObjectDraftAction, string>>
  canRun: (action: Ui5FioriObjectDraftAction) => boolean
  run: (action: Ui5FioriObjectDraftAction) => Promise<void>
}

export interface Ui5FioriObjectPageSlotContext extends Ui5FioriEntityActionScope {
  context?: ODataContext
  editor?: ODataDraftEditor
  editing: boolean
  draft?: Ui5FioriObjectDraftScope
  sections: readonly Ui5FioriObjectSection[]
  headerSections: readonly Ui5FioriObjectSection[]
}

export interface Ui5FioriWorklistView {
  key: string
  title: string
  filter?: string
}

export interface Ui5FioriOverviewCard {
  key: string
  title: string
  span?: 1 | 2 | 3
  table?: Ui5MacroTableProps
}

export type Ui5FioriColumn = Ui5FlexibleColumn
export type Ui5FioriColumnLayout = Ui5FlexibleColumnLayoutType
