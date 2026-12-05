import type { Ui5InputBasePublicApi } from '../packages/ui5-vue/src/index'
import type { Ui5InputBasePublicApi as SourceInputBasePublicApi } from '../packages/ui5-vue/src/ui5InputBase'

type Equal<Left, Right> = (<Value>() => Value extends Left ? 1 : 2) extends (<Value>() => Value extends Right ? 1 : 2) ? true : false
type Expect<Value extends true> = Value
type PublishedDestroyReturnsVoid = Expect<Equal<ReturnType<Ui5InputBasePublicApi['destroy']>, void>>
type SourceDestroyReturnsVoid = Expect<Equal<ReturnType<SourceInputBasePublicApi['destroy']>, void>>

declare const inputBase: Ui5InputBasePublicApi
declare const sourceInputBase: SourceInputBasePublicApi

// Keep the published npm API structurally aligned with the component API.
const publishedApi: Ui5InputBasePublicApi = sourceInputBase
const sourceApi: SourceInputBasePublicApi = inputBase
void publishedApi
void sourceApi
void (undefined as unknown as PublishedDestroyReturnsVoid)
void (undefined as unknown as SourceDestroyReturnsVoid)

const aggregationChild: unknown = {}
inputBase.insertCustomData(aggregationChild, 0)
inputBase.insertDependent(aggregationChild, 0)
inputBase.insertDragDropConfig(aggregationChild, 0)
const removedAssociation: string | null = inputBase.removeAssociation('ariaLabelledBy', 'missing')
const removedLabel: string | null = inputBase.removeAriaLabelledBy('missing')
const removedDescription: string | null = inputBase.removeAriaDescribedBy('missing')
const removedLabels: string[] = inputBase.removeAllAriaLabelledBy()
const removedDescriptions: string[] = inputBase.removeAllAriaDescribedBy()
void removedAssociation
void removedLabel
void removedDescription
void removedLabels
void removedDescriptions
// @ts-expect-error SAP generated aggregation methods take the object before its index.
inputBase.insertCustomData(0, aggregationChild)

inputBase.selectText(0, 1)

// The SAP InputBase API requires both selection endpoints.
// @ts-expect-error start and end are required
inputBase.selectText()
// @ts-expect-error end is required when a start is provided
inputBase.selectText(0)
