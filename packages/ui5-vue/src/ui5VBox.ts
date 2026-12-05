import type { Ui5FlexBoxProps, Ui5FlexBoxPublicApi } from './ui5FlexBox'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5VBoxProps = Ui5FlexBoxProps
export type Ui5VBoxPublicApi = Omit<Ui5FlexBoxPublicApi, 'getMetadata' | 'isA' | 'toString'> & {
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
}
