import type { ODataControlDescriptor, ODataControlMetadataRequest, ODataControlOverrides } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext } from '@ui5-vue/odata/model'
import type { ODataDraftSession } from '@ui5-vue/odata/v4'
import type { Ui5ColumnContainerData, Ui5ColumnElementData, Ui5ColumnLayout } from './ui5Form'

export interface Ui5MetadataFormProps {
  fields?: readonly ODataControlDescriptor[]
  metadata?: ODataControlMetadataRequest
  defaults?: ODataControlOverrides['defaults']
  overrides?: ODataControlOverrides['overrides']
  context?: ODataContext
  draft?: ODataDraftSession
  legend?: string
  readonly?: boolean
  display?: boolean
  autoValueHelp?: boolean
  layout?: Ui5ColumnLayout
  fieldLayout?: Readonly<Record<string, Ui5ColumnElementData>>
  groups?: readonly { key: string, title?: string, fields: readonly string[], layoutData?: Ui5ColumnContainerData }[]
}
