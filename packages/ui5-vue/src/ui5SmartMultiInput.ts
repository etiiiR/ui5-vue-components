import type { ODataContext, ODataEntity } from '@ui5-vue/odata/model'
import type { Ui5SmartFieldProps } from './ui5SmartField'
import type { Ui5TokenizerToken } from './ui5Tokenizer'

export interface Ui5SmartMultiInputToken extends Ui5TokenizerToken {
  key: string
  value: unknown
}

export interface Ui5SmartMultiInputProps extends Pick<Ui5SmartFieldProps, 'context' | 'entitySet' | 'model' | 'editable' | 'enabled' | 'showValueHelp' | 'textLabel'> {
  /** A property in entitySet or a collection navigation and its property, for example Tags/Code. */
  property: string
  tokens?: readonly Ui5SmartMultiInputToken[]
  initialTokens?: readonly Ui5SmartMultiInputToken[]
  supportMultiSelect?: boolean
  pageSize?: number
  groupId?: string
}

export interface Ui5SmartMultiInputCreateEvent {
  token: Ui5SmartMultiInputToken
  properties: ODataEntity
  preventDefault: () => void
}

export interface Ui5SmartMultiInputRemoveEvent {
  token: Ui5SmartMultiInputToken
  context?: ODataContext
  preventDefault: () => void
}

export interface Ui5SmartMultiInputTokenUpdate {
  addedTokens: Ui5SmartMultiInputToken[]
  removedTokens: Ui5SmartMultiInputToken[]
}
