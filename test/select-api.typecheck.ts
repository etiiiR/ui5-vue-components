import type { Ui5SelectBindingInfo as PublishedSelectBindingInfo, Ui5SelectPublicApi as PublishedSelectPublicApi } from '../packages/ui5-vue/src/index'
import type { Ui5SelectPublicApi as SourceSelectPublicApi } from '../packages/ui5-vue/src/ui5Select'

type Equal<Left, Right> = (<Value>() => Value extends Left ? 1 : 2) extends (<Value>() => Value extends Right ? 1 : 2) ? true : false
type Expect<Value extends true> = Value

type PublishedMetadataName = Expect<Equal<ReturnType<PublishedSelectPublicApi['getMetadata']>['getName'], () => string>>
type PublishedIsA = Expect<Equal<ReturnType<PublishedSelectPublicApi['isA']>, boolean>>
type SourceIsBoundParameters = Expect<Equal<Parameters<SourceSelectPublicApi['isBound']>, [string]>>
type PublishedIsBoundParameters = Expect<Equal<Parameters<PublishedSelectPublicApi['isBound']>, [string]>>
type PublishedHasContent = Expect<Equal<ReturnType<PublishedSelectPublicApi['hasContent']>, boolean>>
type PublishedBindItems = Expect<Equal<ReturnType<PublishedSelectPublicApi['bindItems']>, PublishedSelectPublicApi>>
type PublishedGetBinding = Expect<Equal<ReturnType<PublishedSelectPublicApi['getBinding']>, import('../packages/ui5-vue/src/index').Ui5BindingHandle | undefined>>

declare const select: SourceSelectPublicApi
const metadata: PublishedSelectPublicApi['getMetadata'] = select.getMetadata
const isA: PublishedSelectPublicApi['isA'] = select.isA
const hasContent: PublishedSelectPublicApi['hasContent'] = select.hasContent
const bindItems: PublishedSelectPublicApi['bindItems'] = select.bindItems
const getBinding: PublishedSelectPublicApi['getBinding'] = select.getBinding
const sorterBinding: PublishedSelectBindingInfo = {
  path: '/Products',
  startIndex: 3,
  length: 4,
  sorter: [{ path: 'Name', descending: true }],
  boundFilters: [{ path: 'ID', operator: 'EQ', value1: 'P-2' }],
  template: { key: '{ID}', text: '{Name}' },
}

void metadata
void isA
void (undefined as unknown as SourceIsBoundParameters)
void (undefined as unknown as PublishedIsBoundParameters)
void hasContent
void bindItems
void getBinding
void sorterBinding
void (undefined as unknown as PublishedMetadataName)
void (undefined as unknown as PublishedIsA)
void (undefined as unknown as PublishedHasContent)
void (undefined as unknown as PublishedBindItems)
void (undefined as unknown as PublishedGetBinding)
