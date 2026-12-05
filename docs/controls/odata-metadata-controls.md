# OData metadata controls

Use `useODataControlMetadata` to iterate over RAP annotations from a Vue 3 setup script. The resolver returns typed descriptors, with diagnostics for unsupported records such as annotated actions. Each table keeps its own rendering and behavior.

```vue
<script setup lang="ts">
import type { ODataContext, ODataV4Model } from '@ui5-vue/components'
import {
  toResponsiveTableColumn,
  Ui5ResponsiveTable,
  useODataControlMetadata,
} from '@ui5-vue/components'
import { computed, onScopeDispose } from 'vue'

const props = defineProps<{ model: ODataV4Model, order: ODataContext }>()
const { fields, diagnostics, loading, error } = useODataControlMetadata(
  () => ({ version: 4, model: props.model, context: props.order, path: '_Items' }),
  { overrides: { NetAmount: { label: 'Net amount' } } },
)
const list = props.model.bindList(`/${props.order.getPath().replace(/^\/+/, '')}/_Items`, { pageSize: 20 })
onScopeDispose(() => list.destroy())
const columns = computed(() => fields.value.map(field =>
  toResponsiveTableColumn(field, field.key === 'NetAmount' ? { width: '9rem', hAlign: 'End' } : {}),
))
</script>

<template>
  <Ui5ResponsiveTable :binding="list" :columns="columns" auto-popin-mode growing :growing-threshold="20" />
</template>
```

Use `toGridTableColumn` with the existing `Ui5GridTable` and its `columnDefinitions`. Pass the OData list through `binding` to keep grid scrolling, fixed columns, resize and the row window. Grid columns enable sorting and filtering when the service capabilities permit those operations. The `cell` slot on both tables receives its OData row context.

Use `toResponsiveTableColumn` with `Ui5ResponsiveTable`. Its `growing` control requests the next page from the OData list binding. Set `demandPopin`, `minScreenWidth` and `popinDisplay` on individual columns, or use `autoPopinMode` to read the mapped importance. Both tables place the sort indicator in the normal SAPUI5 column header.

Use `useODataTableSettings` to hold sort, filter and column preferences. Feed its sorters and filters to the list binding's `applyQuery`. The `Ui5MetadataTableSettings` template ref exposes the column popover, filter popover, sort dialog and show, hide and reorder dialog. Pass descriptors from `UI.SelectionFields` as `filterFields` for the filter popover. The **Grid Table** and **Responsive Table** stories show the setup script and both native table templates.

An explicit `fields` list replaces annotation resolution entirely, including an empty list. Otherwise application defaults and per-key overrides apply in that order. Column settings passed to the adapter are applied last. The screen controls its read projection and must fetch the properties and navigation data that its cells render.

Call `resolveODataControlMetadata` directly when you need the protocol version, resolved data path and originating context path in addition to fields and diagnostics. A V2 model can load external vocabulary annotations through its `annotationURI` option. Use `{ version: 2, model, path: '/Products' }` to read those line items and inherited properties. Supply `properties: ['ProductId', 'Name']` when the service has no line item. Collection-valued paths and unsupported annotation records produce diagnostics.

For an edit screen, use `Ui5MetadataForm` or iterate over `Ui5MdcField` directly. Select `term: 'FieldGroup'` with a qualifier, `term: 'Identification'`, or supply an explicit list of property paths. Pass `layout` to configure the shared ColumnLayout and `groups` to arrange fields by descriptor key. The default slot can replace the layout, and the `field` slot can replace individual editors. The field also accepts a manual value or an existing property binding. `Ui5MdcFilterField` models a single condition and keeps empty strings and null distinct from clearing the condition. `Ui5MdcMultiValueField` uses the existing token control.

Pass `metadata` directly to the form to generate fields. When `metadata.path` is empty, the form can display `metadata.context` itself. Pass `context` separately when the metadata source is a collection or an ancestor of the item. For a nested draft form, pass that exact item context together with the root draft session. An explicit `fields` prop takes precedence over generation.

`Common.ValueList` supplies configuration for the value help request. Pass lookup items as `options` or provide a `delegate.fetchOptions` callback that reads them through your service. The delegate receives the field descriptor, exact context, query and an abort signal. The field's `valueHelp` slot can host a custom picker and call `commit` with the selected value. Use the `edit` and `display` slots to customize each mode independently.

`Ui5MdcFieldBaseProps` describes the shared configuration for Field, FilterField and MultiValueField. The Vue slots supply editor and wrapper composition. The pinned SAPUI5 inventory defines FieldBase as abstract and lists the concrete field controls as the public entry points. [SAPUI5 1.153.0 MDC API inventory](https://sapui5.hana.ondemand.com/1.153.0/test-resources/sap/ui/mdc/designtime/api.json)

For RAP editing, create one `useODataDraftSession` at the business object root. Bind child lists relative to the current draft context and pass the exact child context and the root session to editable cells or forms. The session tracks those writes when preparing or activating the draft. Rebind the list when the root context changes between active and draft. Bind editable fields directly to the entity that owns the property. A column may display a value from a navigation path such as `_Product/Name`. Use the session's lock state, owner, and explicit actions for lock and save UX. OData V2 consumers select `version: 2` and keep their own binding and transaction behavior.

The **Grid Draft**, **Responsive Draft Popin** and **Draft Form** stories use the existing CAP project in `cap/`. Run `pnpm cap:install` and then `pnpm storybook` in the default CAP mode. Start an edit as Alice, switch to Bob and try editing the same category. CAP rejects Bob's request and reports Alice as the owner. Switch back to Alice to update a child action line, save it, or discard the draft. The draft service uses OData V4, the existing planning schema, and the CAP project's CSRF middleware. The demo uses CAP's development identities and in-memory SQLite database.
