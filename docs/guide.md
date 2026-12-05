# `@ui5-vue/components`

This is an independent open-source project. It is not affiliated with, sponsored by, or endorsed by SAP SE. SAP, SAPUI5, OpenUI5, UI5, and SAP Fiori are trademarks or registered trademarks of SAP SE in Germany and other countries and are used here only to describe compatibility.

Vue 3 components that follow the UI5 control API. The package includes reusable controls and the OpenUI5 Horizon themes. This repository contains their examples, Storybook, and demo data.

The [copyright review](docs/copyright-review.md) records the source provenance of the bundled material.

## Install after the npm release

```sh
pnpm add @ui5-vue/components @ui5-vue/core @ui5-vue/odata vue vue-router
```

The controls are split over three packages that are installed together:

| Package               | Contents                                                            |
| --------------------- | ------------------------------------------------------------------- |
| `@ui5-vue/core`       | Language, message bundles, date locale data and the JSON models     |
| `@ui5-vue/odata`      | OData V2/V4 models: batch, ETags, drafts, CSRF and backend messages |
| `@ui5-vue/components` | The `Ui5*` controls and OpenUI5 Horizon themes                      |

`@ui5-vue/odata` can be used without the controls, for example in a service layer:

```ts
import { createODataV4Model } from '@ui5-vue/odata/v4'
```

This checkout uses the built Core and OData packages in `vendor/` through local pnpm overrides. Storybook and the unit tests use the component sources in this repository.

Import the theme once in the application entry point:

```ts
import '@ui5-vue/components/style.css'
```

The default theme is OpenUI5 Horizon Light. Dark, high-contrast, and Modern Horizon variants use the existing theme IDs so saved settings continue to work. The stylesheet includes the licensed 72 and 72Mono fonts. [Theme and font sources](THIRDPARTY.md)

## Use Image

```vue
<script setup lang="ts">
import { Ui5Image } from '@ui5-vue/components'
import { ref } from 'vue'

const source = ref('/images/map.png')
function openMap() {
  window.open(source.value, '_blank', 'noopener')
}
</script>

<template>
  <Ui5Image
    v-model:src="source"
    alt="Map of the delivery area"
    :decorative="false"
    :density-aware="true"
    @press="openMap"
  />
</template>
```

`Ui5Image` maps the SAP `src`, `width`, `height`, `decorative`, `alt`, `useMap`, `densityAware`, `activeSrc`, `mode`, background, `lazyLoading`, and `ariaHasPopup` properties to Vue props and `getX()`/`setX()` ref methods. Setters emit `update:property`, so any property can use `v-model:property`. The `detailBox` aggregation accepts a LightBox-like control; `ariaLabelledBy`, `ariaDescribedBy`, and `ariaDetails` accept control IDs or objects with `getId()`. `press`, `load`, and `error` are the current Vue events; deprecated SAP `tap` is retained for API compatibility. Density-aware sources follow OpenUI5's 1x/1.5x/2x naming and fallback behavior. The ref also exposes the inherited UI5 Element, Control, and ManagedObject APIs.

## Use Calendar with its legend

```vue
<script setup lang="ts">
import { Ui5Calendar, Ui5CalendarLegend } from '@ui5-vue/components'
import { ref } from 'vue'

const selectedDate = ref<Date | null>(new Date(2026, 3, 15))
const specialDates = [
  { startDate: new Date(2026, 3, 17), type: 'Type03' as const },
  { startDate: new Date(2026, 3, 22), type: 'Type04' as const },
]
</script>

<template>
  <Ui5Calendar
    id="release-calendar"
    v-model="selectedDate"
    :special-dates="specialDates"
    legend="release-calendar-legend"
  />
  <Ui5CalendarLegend
    id="release-calendar-legend"
    :items="[
      { text: 'Release', type: 'Type03' },
      { text: 'Maintenance', type: 'Type04' },
    ]"
  />
</template>
```

CalendarLegend supports the four standard items, explicit or automatically assigned special-date types, column width, keyboard navigation, and filtering of the associated Calendar while a custom legend item has focus.

### Calendar API

`Ui5Calendar` maps `sap.ui.unified.Calendar` 1.153.0 to Vue props and a component ref. `v-model` is the selected start date (`Date | string | null`); `v-model:selected-dates` controls the full `DateRange[]` selection. Range objects use `{ startDate, endDate? }`. Bindable properties emit `update:<property>`, and their ref setters return the Calendar API for chaining.

| Property                                       | Vue prop                                                                     | Default                 |
| ---------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------- |
| Vue alias for selected date                    | `modelValue`                                                                 | `null`                  |
| `minDate`, `maxDate`                           | `Date \| string \| null`                                                     | `null`                  |
| `initialFocusedDate`                           | `Date \| string \| null`                                                     | `null`                  |
| `singleSelection`, `intervalSelection`         | `boolean`                                                                    | `true`, `false`         |
| `months`                                       | `number`                                                                     | `1`                     |
| `firstDayOfWeek`                               | `number`                                                                     | `-1` (locale default)   |
| `nonWorkingDays`                               | `number[] \| null`                                                           | `null` (locale default) |
| `showWeekNumbers`, `showWeekNumbersHeader`     | `boolean`                                                                    | `true`, `false`         |
| `showCurrentDateButton`                        | `boolean`                                                                    | `false`                 |
| `calendarWeekNumbering`                        | `'Default' \| 'ISO_8601' \| 'MiddleEastern' \| 'WesternTraditional' \| null` | `null`                  |
| `primaryCalendarType`, `secondaryCalendarType` | `'Gregorian' \| 'Islamic' \| 'Japanese' \| 'Persian' \| 'Buddhist' \| null`  | `null`                  |
| `width`                                        | `CSSSize \| null`                                                            | `null`                  |
| Vue-only                                       | `locale` (`string`)                                                          | browser locale          |

`selectedDates`, `disabledDates`, and `specialDates` map SAP aggregations to arrays of plain Vue date-range objects. Special dates also accept `type`, `secondaryType`, `color`, `ariaHasPopup`, `tooltip`, and `customData`. `legend` and `ariaLabelledBy` accept IDs or objects with `getId()`; use the CalendarLegend's ID to associate it. There are no date-cell slots.

Inherited `Control` props are `visible` (`true`), `blocked` (`false`, deprecated), `busy` (`false`), `busyIndicatorDelay` (`1000`), `busyIndicatorSize` (`'Medium'`), and `fieldGroupIds` (`[]`). Inherited `Element` props are `tooltip` (`null`), `fieldHelpDisplay` (`null`), `customData` (`[]`), `layoutData` (`null`), `dependents` (`[]`), and `dragDropConfig` (`[]`).

SAP events map to `@select`, `@cancel`, `@start-date-change`, and `@week-number-select`. The last event carries `weekNumber` and `weekDays` and supports `preventDefault()`. The ref exposes `displayDate`, `focusDate`, `getStartDate`, property and aggregation methods, plus the inherited `Ui5CalendarPublicApi` model/binding, event, lifecycle, focus, and style-class methods.

### DateRangeSelection API

`Ui5DateRangeSelection` maps `sap.m.DateRangeSelection` 1.153.0 and its DatePicker/InputBase APIs. Bind the formatted SAP `value` with `v-model`; `modelValue` and `update:modelValue` are its Vue names. `dateValue`, `secondDateValue`, and `delimiter` map to Vue props and `update:<property>` events, so they also support `v-model:date-value`, `v-model:second-date-value`, and `v-model:delimiter`. Other inherited properties use their camelCase prop and `update:<property>` event. A ref exposes the inherited DatePicker/InputBase methods, including generated `getX()`/`setX()` methods and ManagedObject model/binding APIs.

| SAP API                                                                                                   | Vue mapping                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `specialDates` aggregation                                                                                | `specialDates` array prop and `update:specialDates`; ref methods `getSpecialDates`, `addSpecialDate`, `insertSpecialDate`, `removeSpecialDate`, `removeAllSpecialDates`, and `destroySpecialDates` |
| `legend`, `ariaLabelledBy`, `ariaDescribedBy` associations                                                | IDs or objects with `getId()`; matching ref association methods are exposed                                                                                                                        |
| `input`, `liveChange`, `change`, `open`, `close`, `navigate`, `afterValueHelpOpen`, `afterValueHelpClose` | Vue events `@input`, `@live-change`, `@change`, `@open`, `@close`, `@navigate`, `@after-value-help-open`, and `@after-value-help-close`                                                            |
| `from`, `to`                                                                                              | Deprecated aliases for `dateValue` and `secondDateValue`; the corresponding ref methods remain available                                                                                           |
| `valueFormat`                                                                                             | Inherited API property retained for compatibility; OpenUI5 does not support it on DateRangeSelection and reports a warning when set                                                                |

The control has no content aggregation or slots. `DateInterval` model bindings continue to parse and format through `bindProperty('value', ...)`; Vue consumers can instead bind the string value and date properties directly.

## Use the grid table

```vue
<script setup lang="ts">
import { Ui5GridTable, Ui5TableColumn } from '@ui5-vue/components'
import { reactive } from 'vue'

const model = reactive({ ProductCollection: [{ ProductId: 'HT-1000', Name: 'Notebook' }] })
</script>

<template>
  <Ui5GridTable
    title="Products"
    :model="model"
    rows-path="/ProductCollection"
    row-key="ProductId"
    selection-mode="MultiToggle"
  >
    <Ui5TableColumn property="Name" label="Product Name" width="11rem">
      <template #default="{ row }">
        {{ row.Name }}
      </template>
    </Ui5TableColumn>
  </Ui5GridTable>
</template>
```

`Ui5LocalBusyIndicator` exports the shared SAPUI5 local busy-indicator overlay for controls and custom content. It uses the pinned Horizon three-dot animation and supports `Small`, `Medium`, `Large`, `Section`, and responsive `Auto` sizing. Controls that inherit `busy` can use this component for consistent animation, sizing, and progressbar accessibility. This is the reusable local overlay used by the core `Control` busy state, separate from the standalone `sap.m.BusyIndicator` control.

### Grid table API

`Ui5GridTable` exposes the `sap.ui.table.Table` properties as Vue props. Each table property also has `getX()` and `setX(value)` methods on a component ref; setters update the component immediately and emit the matching `update:property` event for `v-model:property` bindings. Vue-only data inputs are `rows`, `binding`, `bindingContexts`, `model`, `rowsPath`, `rowKey`, `columnDefinitions`, and `height`. Its inherited `tooltip` aggregation is stored and accessible through `getTooltip()`/`setTooltip()` and aggregation methods, but is not rendered, matching OpenUI5's table behavior; setting it logs the SAP warning.

The SAP table properties are `width`, `rowHeight`, `columnHeaderHeight`, `columnHeaderVisible`, `visibleRowCount`, `firstVisibleRow`, `selectionMode`, `selectionBehavior`, `selectedIndex`, `editable`, `navigationMode`, `threshold`, `scrollThreshold`, `showScrollHandle`, `enableColumnReordering`, `enableGrouping`, `showColumnVisibilityMenu`, `showNoData`, `visibleRowCountMode`, `minAutoRowCount`, `fixedColumnCount`, `fixedRowCount`, `fixedBottomRowCount`, `enableColumnFreeze`, `enableCellFilter`, `showOverlay`, `enableSelectAll`, `enableCustomFilter`, `enableBusyIndicator`, `rowActionCount`, and `alternateRowColors`. `navigationMode` is deprecated and always resolves to `Scrollbar`, including when the legacy `Paginator` value is supplied. `fixedRowCount` and `fixedBottomRowCount` are deprecated in OpenUI5; prefer `fixedTopRowCount` and `fixedBottomRowCount` on `rowMode`. The `title`, `footer`, `toolbar`, `extension`, and `noData` aggregations accept Vue `VNodeChild` content through their props, named slots, or the ref aggregation API. `title` and `footer` default to `null`, matching OpenUI5; `destroyTitle()` and `destroyFooter()` clear them back to `null`.

#### Props and defaults

The table accepts these inherited, SAP-compatible, and Vue setup props. `undefined` means the component does not supply a value and lets the binding/model or parent own it.

| Prop                                       | Type                                                                                                                                                   | Default                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| `id`                                       | `string`                                                                                                                                               | generated              |
| `visible`                                  | `boolean`                                                                                                                                              | `true`                 |
| `blocked`                                  | `boolean`                                                                                                                                              | `false`                |
| `fieldGroupIds`                            | `string[]`                                                                                                                                             | `[]`                   |
| `width`                                    | `string`                                                                                                                                               | `'auto'`               |
| `height` (Vue)                             | `string`                                                                                                                                               | `undefined`            |
| `rowHeight`                                | `number \| null`                                                                                                                                       | `null`                 |
| `columnHeaderHeight`                       | `number \| null`                                                                                                                                       | `null`                 |
| `columnHeaderVisible`                      | `boolean`                                                                                                                                              | `true`                 |
| `visibleRowCount`                          | `number`                                                                                                                                               | `10`                   |
| `firstVisibleRow`                          | `number`                                                                                                                                               | `0`                    |
| `selectionMode`                            | `'None' \| 'Single' \| 'MultiToggle' \| 'Multi'`                                                                                                       | `'MultiToggle'`        |
| `selectionBehavior`                        | `'Row' \| 'RowSelector' \| 'RowOnly'`                                                                                                                  | `'RowSelector'`        |
| `selectedIndex`                            | `number`                                                                                                                                               | `-1`                   |
| `editable`                                 | `boolean`                                                                                                                                              | `true`                 |
| `navigationMode`                           | `'Scrollbar' \| 'Paginator'`                                                                                                                           | `'Scrollbar'`          |
| `threshold`                                | `number`                                                                                                                                               | `100`                  |
| `scrollThreshold`                          | `number`                                                                                                                                               | `-1`                   |
| `showScrollHandle`                         | `'Default' \| 'On' \| 'Off'`                                                                                                                           | `'Default'`            |
| `enableColumnReordering`                   | `boolean`                                                                                                                                              | `true`                 |
| `enableGrouping`                           | `boolean`                                                                                                                                              | `false`                |
| `showColumnVisibilityMenu`                 | `boolean`                                                                                                                                              | `false`                |
| `showNoData`                               | `boolean`                                                                                                                                              | `true`                 |
| `visibleRowCountMode`                      | `'Fixed' \| 'Auto' \| 'Interactive'`                                                                                                                   | `'Fixed'`              |
| `minAutoRowCount`                          | `number`                                                                                                                                               | `5`                    |
| `fixedColumnCount`                         | `number`                                                                                                                                               | `0`                    |
| `fixedRowCount`                            | `number`                                                                                                                                               | `0`                    |
| `fixedBottomRowCount`                      | `number`                                                                                                                                               | `0`                    |
| `enableColumnFreeze`                       | `boolean`                                                                                                                                              | `false`                |
| `enableCellFilter`                         | `boolean`                                                                                                                                              | `false`                |
| `showOverlay`                              | `boolean`                                                                                                                                              | `false`                |
| `enableSelectAll`                          | `boolean`                                                                                                                                              | `true`                 |
| `enableCustomFilter`                       | `boolean`                                                                                                                                              | `false`                |
| `enableBusyIndicator`                      | `boolean`                                                                                                                                              | `false`                |
| `busy`                                     | `boolean`                                                                                                                                              | `false`                |
| `busyIndicatorDelay`                       | `number`                                                                                                                                               | `1000`                 |
| `busyIndicatorSize`                        | `Ui5BusyIndicatorSize`                                                                                                                                 | `'Medium'`             |
| `rowActionCount`                           | `number`                                                                                                                                               | `0`                    |
| `alternateRowColors`                       | `boolean`                                                                                                                                              | `false`                |
| `title`, `footer`, `noData`                | `VNodeChild \| null`                                                                                                                                   | `null`                 |
| `toolbar`, `extension`                     | `VNodeChild`                                                                                                                                           | `null`                 |
| `rowMode`                                  | `Ui5TableRowMode \| null`                                                                                                                              | `null`                 |
| `creationRow`                              | `VNodeChild \| null`                                                                                                                                   | `null`                 |
| `rowActionTemplate`                        | `(context) => VNodeChild \| null`                                                                                                                      | `null`                 |
| `rowSettingsTemplate`                      | `(context) => { class?: Record<string, boolean> \| string \| string[]; highlight?: string; highlightText?: string; navigated?: boolean } \| undefined` | `null`                 |
| `groupBy`                                  | `string \| Ui5TableColumnDefinition \| null`                                                                                                           | `null`                 |
| `tooltip`                                  | `string \| null`                                                                                                                                       | `undefined`            |
| `contextMenu`, `groupHeaderRowContextMenu` | `Ui5TableContextMenu \| null`                                                                                                                          | `undefined`            |
| `dragDropConfig`                           | `Ui5TableDragDropConfig[]`                                                                                                                             | `[]`                   |
| `plugins`                                  | `Ui5TablePluginAdapter[]`                                                                                                                              | `[]`                   |
| `ariaLabelledBy`                           | `string[]`                                                                                                                                             | `[]`                   |
| `rows` (Vue)                               | `Record<string, unknown>[]`                                                                                                                            | `undefined`            |
| `binding` (Vue)                            | `Ui5TableBindingLike`                                                                                                                                  | `undefined`            |
| `bindingContexts` (Vue)                    | `Ui5ModelBindingContext[]`                                                                                                                             | `undefined`            |
| `columnDefinitions` (Vue)                  | `Ui5TableColumnDefinition[]`                                                                                                                           | `[]`                   |
| `model` (Vue)                              | `object`                                                                                                                                               | `undefined`            |
| `rowsPath` (Vue)                           | `string`                                                                                                                                               | `'/ProductCollection'` |
| `rowKey` (Vue)                             | `string`                                                                                                                                               | `'ProductId'`          |

`rowMode` accepts a config object with `type: 'Fixed' | 'Auto' | 'Interactive'`; the type-specific options are documented in the row-mode section below. The row-action template context is `{ row, index, bindingContext }`. Row-settings templates return `{ class?, highlight?, highlightText?, navigated? }`.

Selection-plugin adapters may implement `onActivate(table)` and `onDeactivate(table)`. Their `Ui5TablePluginHost` exposes `getSelectionMode()` and `setSelectionModeFromPlugin(mode)` so plugins can apply and clear the mode they own, matching `sap.ui.table.plugins.MultiSelectionPlugin` activation behavior. The plugin's `showHeaderSelector` property controls the header selector and defaults to `true`; it takes precedence over the legacy `enableSelectAll` property. Application calls to the table ref's `setSelectionMode()` remain rejected while a selection plugin is attached.

#### Slots and events

| Slot                                                               | Content / scoped values                                     |
| ------------------------------------------------------------------ | ----------------------------------------------------------- |
| default                                                            | `Ui5TableColumn` declarations                               |
| `title`, `toolbar`, `extension`, `footer`, `noData`, `creationRow` | Vue content for the matching table aggregation              |
| `rowAction`                                                        | receives `{ row, index, bindingContext }` for each data row |
| `Ui5TableColumn` default                                           | receives `{ row, index, value, bindingContext? }`           |
| `Ui5TableColumn` `header`                                          | custom column header content                                |
| `Ui5TableColumn` `creationTemplate`                                | receives the creation-row cell context                      |

`update:<property>` emits the current typed value for that prop. `validateFieldGroup` emits the leaving field-group IDs (`string[]`). Additional Vue and SAP-style event payloads are:

| Event                    | Payload                                                                         |
| ------------------------ | ------------------------------------------------------------------------------- |
| `selectionChange`        | `(rows: Record<string, unknown>[], indices: number[])`                          |
| `rowSelectionChange`     | `{ rowIndex, rowContext, rowIndices, selectAll, userInteraction }`              |
| `columnSelect`           | `{ column, defaultPrevented, preventDefault() }`                                |
| `columnResize`           | `{ column, width, defaultPrevented, preventDefault() }`                         |
| `columnMove`             | `Ui5TableColumnMoveEvent`                                                       |
| `sort`                   | `{ column?, sortOrder, columnAdded, defaultPrevented, preventDefault() }`       |
| `filter`                 | `{ column, value, defaultPrevented, preventDefault() }`                         |
| `group`                  | `{ column, groupedColumns, type: 'group', defaultPrevented, preventDefault() }` |
| `columnVisibility`       | `{ column, newVisible, defaultPrevented, preventDefault() }`                    |
| `cellClick`              | `Ui5TableCellClickEvent`                                                        |
| `cellContextmenu`        | `Ui5TableCellContextMenuEvent`                                                  |
| `beforeOpenContextMenu`  | `Ui5BeforeOpenContextMenuEvent`                                                 |
| `columnFreeze`           | `{ column, defaultPrevented, preventDefault() }`                                |
| `customFilter`           | `{ column, value? }`                                                            |
| `firstVisibleRowChanged` | `{ firstVisibleRow: number }`                                                   |
| `busyStateChanged`       | `{ busy: boolean }`                                                             |
| `paste`                  | `Ui5TablePasteEvent`, with tabular clipboard data in `data`                     |
| `pasteText`              | plain clipboard text (`string`)                                                 |
| `rowsUpdated`            | empty event object                                                              |

The table ref exposes inherited element accessors `getId`, `getDomRef`, and `getFocusDomRef`, plus table methods `focus`, `getFocusInfo`, `applyFocusInfo`, `setTitle`, `setFooter`, `setSelectionMode`, `setFirstVisibleRow`, `setTooltip`, `setNavigationMode`, `autoResizeColumn`, `getSortedColumns`, `sort`, `filter`, `getContextByIndex`, `getSelectedIndex`, `setSelectedIndex`, `clearSelection`, `selectAll`, `getSelectedIndices`, `addSelectionInterval`, `setSelectionInterval`, `removeSelectionInterval`, `isIndexSelected`, `setGroupBy`, `getBinding`, `setEnableGrouping`, `setThreshold`, `setScrollThreshold`, and `exportData`. `focus()` accepts `Ui5TableFocusInfo`; when `targetInfo` is a SAP `Message` and the header is visible, focus moves to the first visible column header, as in OpenUI5. Overlay and no-data focus targets retain priority. `getRows()` returns the rendered row slots as stable row refs with `getIndex`, `getBindingContext`, `getCells`, `getDomRef`, and `getTable`; cell refs are DOM elements because cell content is rendered by Vue. Vue data helpers `getDataRows`, `getDataRow`, and `indexOfDataRow` provide the raw row objects. Column lookup helpers are `getColumns`, `getColumn`, and `indexOfColumn`; column collection helpers, `getCellControl`, aggregation and association helpers, row-mode helpers including `destroyRowMode`, and `getProperty`/`setProperty` are also exposed. The rows aggregation is table-managed as in OpenUI5: `addRow`, `insertRow`, `removeRow`, `removeAllRows`, `destroyRows`, and generic aggregation mutations log the SAP error and do not change bound or prop-supplied rows. Update `rows` or the model/list binding from Vue setup to change data.

`autoResizeColumn(visibleColumnIndex)` keeps SAP's deprecated table-level API: the index is relative to visible columns and resizing runs only when that column is both `resizable` and `autoResizable`. `Ui5TableColumn.autoResize()` is the direct column API and returns `void`.

Selection mutation methods return the table ref for chaining. `getSelectedIndex()` reports the SAP lead index (the interval's `to` index); in `Single` mode interval methods act on `to`. Changing `selectionMode` clears the selection, and selection methods do not select rows while the mode is `None`. Repeating an unchanged selection does not emit another `rowSelectionChange` event.

In `MultiToggle` mode, Up/Down moves the row-selector focus, Shift+Up/Down extends or retracts a contiguous selection range, and Space toggles the focused row on keyup. Ctrl+A toggles all rows; Ctrl+Shift+A clears the selection. Text inputs keep their native Ctrl+A behavior.

`rowMode` accepts a Vue config object with `type: 'Fixed' | 'Auto' | 'Interactive'`, `fixedTopRowCount`, and `fixedBottomRowCount`. Auto mode measures the available height; its default `minRowCount` is 5 and negative `maxRowCount` means no upper limit. When a nonnegative maximum is below the minimum, the maximum wins, as in OpenUI5. `hideEmptyRows` is the internal Fixed/Auto option used by `sap.ui.mdc.Table`; it suppresses filler rows and the NoData message while preserving the configured table viewport. A supplied row mode owns the visible row count, so `setVisibleRowCount()` only updates the deprecated property and does not change the rendered count. Fixed top rows remain at the start of the binding; fixed bottom rows remain at its end, while `firstVisibleRow` advances only through the scrollable rows. If fixed counts leave no scrollable row, OpenUI5's normalization is followed: bottom rows are reduced first, then top rows. OData bindings request fixed top, visible, and fixed bottom context ranges separately. Interactive mode supports its separator handle, pointer resizing, Arrow Up/Down, Home/End, double-click size cycling, and the four resizer context-menu actions; `getVisibleRowCount()` reports the actual resized count while the configured `rowMode.rowCount` remains unchanged.

The inherited collection APIs cover `dependents`, the deprecated table `plugins` aggregation (`getPlugins`, `addPlugin`, `insertPlugin`, `removePlugin`, `removeAllPlugin`, `destroyPlugin`) and the Control `dragDropConfig` aggregation (`getDragDropConfig`, `addDragDropConfig`, `insertDragDropConfig`, `removeDragDropConfig`, `removeAllDragDropConfig`, `destroyDragDropConfig`). All three are also reachable through `getAggregation`/`setAggregation` and the generic aggregation methods. The deprecated `getPlugin(sType)` lookup checks dependents before the legacy `plugins` aggregation, requires a fully qualified `sap.ui.table.plugins.*` type, and supports adapter `isA(type)` checks. `ariaLabelledBy` exposes set/add/remove/remove-all association helpers. Plugins can implement the Vue `Ui5TablePluginAdapter` lifecycle: `enabled` (boolean or Vue ref), `isApplicable(table)`, `onActivate(table)`, and `onDeactivate(table)`. Enabled adapters activate when added, deactivate when disabled or removed, and deactivate when the table unmounts. `Ui5DataStateIndicator` is the Vue setup equivalent for the table's opt-in `sap.m.plugins.DataStateIndicator`: it reads messages from an OData list binding, supports a message filter, summarizes multiple messages, and renders a dismissible Horizon MessageStrip.

```vue
<script setup lang="ts">
import { Ui5DataStateIndicator, Ui5GridTable, useODataList } from '@ui5-vue/components'

const products = useODataList(model, '/Products')
const dataStateIndicator = new Ui5DataStateIndicator()
</script>

<template>
  <Ui5GridTable :binding="products.binding" :plugins="[dataStateIndicator]" />
</template>
```

The indicator is inactive unless included in `plugins`. It exposes `getEnabled`/`setEnabled`, `getEnableFiltering`/`setEnableFiltering`, `getFilter`/`setFilter`, `showMessage`, `refresh`, `isFiltering`, and close listener methods. Enable message filtering with `dataStateIndicator.setEnableFiltering(true)`: the MessageStrip offers “Filter Items”, applies a filter derived from addressed OData V2/V4 entity key predicates, and provides “Clear Filter” to restore the prior application filters. Filtering is available only when the bound list implements the OData message-filter API; JSON bindings and messages without entity key predicates cannot provide a server filter.

Table events follow the SAP names: `rowSelectionChange`, `columnSelect`, `columnResize`, `columnMove`, `sort`, `filter`, `group`, `columnVisibility`, `cellClick`, `cellContextmenu`, `beforeOpenContextMenu`, `columnFreeze`, `customFilter`, `firstVisibleRowChanged`, `busyStateChanged`, `paste`, and `rowsUpdated`. Events with SAP's `allowPreventDefault` support expose `defaultPrevented` and `preventDefault()` on the event payload. The `paste` event payload contains the tabular data in `data`; selection also emits the Vue convenience event `selectionChange`. With component refs, use `useTemplateRef()` or `ref()` and the exported TypeScript declarations to access these methods.

`Ui5TableColumn` accepts the SAP column settings as props and a Vue `property` for the row field. `multiLabels` renders multiple header rows, while `headerSpan` accepts a number, comma-separated string, or per-header-row array to merge neighboring labels. Its ref exposes property getters/setters, `getIndex`, `sort`, `toggleSort`, `filter`, `autoResize`, `shouldRender`, `isSortableByMenu`, `isFilterableByMenu`, `isGroupableByMenu`, `getFieldHelpInfo`, and `getTemplate`/`setTemplate`/`destroyTemplate`. `autoResize()` measures currently rendered cell content and updates the column's `width`; it throws when the column is not rendered. The default slot renders the cell, `#header` renders its header, and `#creationTemplate` renders the creation-row cell. `columnDefinitions` can be used instead of child components when columns are data-driven.

`class` and `style` attributes are forwarded to each control's root element. Tailwind-compatible utilities can therefore override its outer layout, while SAPUI5 classes continue to provide the control's internal appearance.

### OverflowToolbar API

`Ui5OverflowToolbar` follows `sap.m.OverflowToolbar` 1.153.0 and inherits `sap.m.Toolbar` props, events, content aggregation, and ref API.

```vue
<script setup lang="ts">
import { Ui5Button, Ui5OverflowToolbar } from '@ui5-vue/components'
import { ref } from 'vue'

const width = ref<string | null>('100%')
const asyncMode = ref(false)
const isBusy = ref(false)
const toolbar = ref<InstanceType<typeof Ui5OverflowToolbar> | null>(null)
</script>

<template>
  <Ui5OverflowToolbar
    ref="toolbar"
    v-model:width="width"
    v-model:async-mode="asyncMode"
    :busy="isBusy"
    @press="isBusy = !isBusy"
    @update:busy="isBusy = $event"
  >
    <Ui5Button text="Save" overflow-priority="Low" />
    <Ui5Button text="Delete" />
  </Ui5OverflowToolbar>
</template>
```

The default slot maps to the SAP `content` aggregation. Programmatic `getContent`, `setContent`, `addContent`, `insertContent`, `indexOfContent`, `removeContent`, `removeAllContent`, and aggregation variants use the same overflow layout as slotted controls. The component ref exposes the inherited `Ui5ToolbarPublicApi` plus `getAsyncMode()`, `setAsyncMode(value)`, and `closeOverflow()`; it also exposes the pinned source's `_moveControlInSuitableCollection()` and `_removeContentFromControlsCollections()` methods. Setters for bindable props emit `update:<prop>` events.

| Prop                 | SAP type                                                | Default      |
| -------------------- | ------------------------------------------------------- | ------------ |
| `id`                 | `string`                                                | generated    |
| `visible`            | `boolean`                                               | `true`       |
| `blocked`            | `boolean`                                               | `false`      |
| `busy`               | `boolean`                                               | `false`      |
| `busyIndicatorDelay` | `number`                                                | `1000`       |
| `busyIndicatorSize`  | `'Small' \| 'Medium' \| 'Large' \| 'Auto' \| 'Section'` | `'Medium'`   |
| `fieldGroupIds`      | `string[]`                                              | `[]`         |
| `width`              | `CSSSize \| null`                                       | `null`       |
| `height`             | `CSSSize`                                               | `''`         |
| `active`             | `boolean`                                               | `false`      |
| `enabled`            | `boolean`                                               | `true`       |
| `design`             | `'Auto' \| 'Transparent' \| 'Info' \| 'Solid'`          | `'Auto'`     |
| `style`              | `'Standard' \| 'Clear'`                                 | `'Standard'` |
| `ariaHasPopup`       | `string \| null`                                        | `null`       |
| `ariaLabelledBy`     | `string[]` association IDs                              | `[]`         |
| `tooltip`            | `string \| Ui5TooltipBaseLike \| null`                  | `null`       |
| `asyncMode`          | `boolean`                                               | `false`      |

Bindable updates are `width`, `height`, `visible`, `blocked`, `busy`, `busyIndicatorDelay`, `busyIndicatorSize`, `fieldGroupIds`, `active`, `enabled`, `design`, `style`, `ariaHasPopup`, `tooltip`, and `asyncMode`. Inherited events are `press`, `validateFieldGroup`, `formatError`, `parseError`, `validationError`, `validationSuccess`, and `modelContextChange`.

The overflow trigger is a menu button: while open it uses pressed styling, exposes `aria-expanded` and `aria-controls`, and omits `aria-pressed`. `closeOverflow()` closes it after a child has opted out of automatic closing with `closeOverflowOnInteraction: false`.

## Use NumericContent

`Ui5NumericContent` maps `sap.m.NumericContent` 1.153.0 to Vue props and a component ref. Bind its SAP `value` with `v-model:value`; each property setter also emits `update:<property>`. It has no content slot. `press` maps to `@press` and to `attachPress`/`detachPress`/`firePress` on the ref.

```vue
<script setup lang="ts">
import { Ui5NumericContent } from '@ui5-vue/components'
import { ref } from 'vue'

const value = ref<string | null>('82.4')
function onPress() {
  // Handle activation.
}
</script>

<template>
  <Ui5NumericContent
    v-model:value="value"
    scale="%"
    value-color="Good"
    indicator="Up"
    @press="onPress"
  />
</template>
```

| SAP property        | Vue prop and type                                                  | Default                       |
| ------------------- | ------------------------------------------------------------------ | ----------------------------- |
| `animateTextChange` | `boolean`                                                          | `true`                        |
| `formatterValue`    | `boolean`                                                          | `false`                       |
| `icon`              | `string \| null`                                                   | `null`                        |
| `iconDescription`   | `string \| null`                                                   | `null`                        |
| `indicator`         | `'None' \| 'Up' \| 'Down'`                                         | `'None'`                      |
| `nullifyValue`      | `boolean`                                                          | `true`                        |
| `scale`             | `string \| null`                                                   | `null`                        |
| `size`              | `'Auto' \| 'XS' \| 'S' \| 'M' \| 'L' \| 'Responsive'` (deprecated) | `'Auto'`                      |
| `truncateValueTo`   | `number \| null`                                                   | `0` (adaptive limit when `0`) |
| `value`             | `string \| null`                                                   | `null`                        |
| `valueColor`        | `'Neutral' \| 'Good' \| 'Critical' \| 'Error' \| 'None'`           | `'Neutral'`                   |
| `width`             | `CSSSize \| null`                                                  | `null`                        |
| `withMargin`        | `boolean`                                                          | `true`                        |
| `state`             | `'Loading' \| 'Loaded' \| 'Failed' \| 'Disabled'`                  | `'Loaded'`                    |
| `adaptiveFontSize`  | `boolean`                                                          | `true`                        |

Inherited `Control` props are `visible` (`true`), `blocked` (`false`, deprecated), `busy` (`false`), `busyIndicatorDelay` (`1000`), `busyIndicatorSize` (`'Medium'`), and `fieldGroupIds` (`[]`). `Element` props are `tooltip` (`'{AltText}'`), `fieldHelpDisplay` (`null`), `customData` (`[]`), `layoutData` (`null`), `dependents` (`[]`), and `dragDropConfig` (`[]`). The ref exposes the SAP-style getters, setters, aggregation methods, model/binding methods, metadata, lifecycle, focus, style-class, event-delegate, and browser-event APIs through `Ui5NumericContentPublicApi`. `press` events include the source control `id`; inherited managed events remain available through the ref's attach/detach/fire methods.

## Use SAP-style input controls

`Ui5InputBase` is the shared input foundation for concrete field controls. It maps SAP's `value`, `width`, `enabled`, `valueState`, `name`, `placeholder`, `editable`, `valueStateText`, `showValueStateMessage`, `textAlign`, `textDirection`, and `required` properties to Vue props. `modelValue` is the Vue `v-model` alias for SAP's `value`. Label and description associations are supplied as `ariaLabelledBy` and `ariaDescribedBy` ID arrays or whitespace-separated strings. The Vue-only `formattedValueStateText` string prop is the text form of SAP's formatted aggregation; the slot can render rich content.

The base also maps inherited `sap.ui.core.Control` props (`visible`, `busy`, `busyIndicatorDelay`, `busyIndicatorSize`, deprecated `blocked`, and `fieldGroupIds`) plus the string `tooltip` aggregation. Its ref exposes the corresponding SAP-style property methods, field-group checks/validation, tooltip accessors, and inherited model methods (`getModel`, `setModel`, `hasModel`, `getOwnModels`). `provideUi5Models({ default: jsonModel, sales: odataModel })`, `useUi5Model('sales')`, and `useUi5ModelContext()` expose named/default models through Vue `provide`/`inject`; `useUi5Model` returns a reactive computed model reference, while `v-model` remains the idiomatic field binding. Imperative `bindProperty` supports paths on Vue-reactive JSON objects and model implementations exposing `getProperty`/`setProperty` or `bindProperty`; `bindObject`/`bindElement` establish a named object context for relative paths, and `getObjectBinding`/`getElementBinding` return the active adapter or native binding. The deprecated `bindContext`/`unbindContext` aliases delegate to `bindObject`/`unbindObject`. `getBindingContext`, `setBindingContext`, and `getBindingContextPath` expose the Vue-provided named context. One-way, two-way, one-time, static-value, and formatter bindings are supported. `bindAggregation` maps the string `tooltip` and `formattedValueStateText` settings; collection content is supplied through Vue slots and `v-for`. It also implements inherited `prop`/`getProperty`/`setProperty`, the single `layoutData` aggregation accessors, and Control's `attachBrowserEvent`/`detachBrowserEvent` against the Vue root element. Leaving a field group emits `validateFieldGroup`. The base emits `update:modelValue`, `update:value`, `input`, `change`, `focus`, `blur`, and `propertyChange` for imperative property setters. `change` only fires when the value differs from the last committed value. Its ref exposes property getters/setters, association add/remove methods, DOM and focus access, label linkage, form-content accessors, text selection, and `setPreferUserInteraction`; `getOriginInfo` returns `null` unless a value carries SAP origin metadata, and `isDestroyed` reflects the destroy lifecycle. Setters return the component API for chaining. The `beginIcon`, `endIcon`, and `formattedValueStateText` slots represent InputBase's icon and formatted value-state-message content. Value-state visuals and the focus popup use the pinned Horizon styles, while utility `class` and `style` attributes remain on the control root.

`Ui5Input` builds on `Ui5InputBase`. Its SAP properties map to Vue props: `type`, `maxLength`, `dateFormat`, `showValueHelp`, `valueHelpIconSrc`, `showSuggestion`, `valueHelpOnly`, `filterSuggests`, `maxSuggestionWidth`, `startSuggestion`, `showTableSuggestionValueHelp`, `description`, `descriptionAlign`, `fieldWidth`, `valueLiveUpdate`, `selectedKey`, `textFormatMode`, `textFormatter`, `suggestionRowValidator`, `enableSuggestionsHighlighting`, `enableTableAutoPopinMode`, `autocomplete`, and `showClearIcon`. The browser `list` attribute is also available. `v-model` binds SAP `value`; by default the managed value updates on change/commit, while `valueLiveUpdate` opts into updates on every keystroke.

Suggestion aggregations map to `suggestionItems`, `suggestionColumns`, and `suggestionRows` props (and `update:*` emits). Suggestion items accept item-like objects with `key`, `text`, `additionalText`, `enabled`, and `visible`; rows and columns accept the corresponding list/table control objects. The ref exposes the SAP aggregation methods, selection accessors (`getSelectedItem`/`setSelectedItem`, `getSelectedRow`/`setSelectedRow`, and `getSelectedKey`/`setSelectedKey`), filtering callbacks (`setFilterFunction`, `setRowResultFunction`), and suggestion operations (`showItems`, `closeSuggestions`, `cancelPendingSuggest`). Input events map to `liveChange`, `suggest`, `suggestionItemSelected`, `valueHelpRequest`, and `submit`; native `input` and committed `change` events are also emitted. Slots `beginIcon`, `beforeInput`, `endIcon`, and `formattedValueStateText` correspond to the InputBase content areas.

```vue
<Ui5Input
  v-model="query"
  :suggestion-items="items"
  :show-suggestion="true"
  :start-suggestion="1"
  @suggest="onSuggest"
  @suggestion-item-selected="onSelection"
  @submit="onSubmit"
/>
```

### DateTimeField and TimePicker

OpenUI5's `sap.m.DateTimeField` is abstract, so use `Ui5TimePicker` for a rendered time field. `v-model` maps to SAP `value`; the `value` prop is also accepted, and `modelValue` takes precedence when both are supplied. `dateValue` is the parsed local `Date` helper. `displayFormat`, `valueFormat`, `localeId`, and `initialFocusedDateValue` map directly to DateTimeField/TimePicker settings. A bound `Ui5PropertyType` supplies parsing, validation, formatting and the effective output pattern.

```vue
<script setup lang="ts">
import { Ui5TimePicker } from '@ui5-vue/components'
import { ref } from 'vue'

const time = ref('09:30')
</script>

<template>
  <Ui5TimePicker
    v-model="time"
    display-format="HH:mm"
    value-format="HH:mm"
    aria-label="Start time"
  />
</template>
```

The control emits `liveChange` while typing, then updates `v-model` and emits `change` when the input commits. `mask` and `rules` use the same mask helpers and rule shape as `Ui5MaskInput`; `maskMode` accepts `On`, `Off`, or `Enforce`. `hideInput` hides the field; call the exposed `openBy(triggerElement)` from an accessible external control to open its picker. `update:value`, `update:dateValue`, `update:localeId`, `update:displayFormat`, `update:valueFormat`, `update:minutesStep`, `update:secondsStep`, `update:support2400`, `update:showCurrentTimeButton`, `update:mask`, `update:maskMode`, `update:placeholderSymbol`, `update:rules`, and `update:hideInput` expose controlled settings; `open`, `close`, and value-help lifecycle events report picker state. The ref extends InputBase with DateTimeField methods including `get/setDateValue`, `get/setDisplayFormat`, `get/setValueFormat`, `get/setInitialFocusedDateValue`, `get/setMinutesStep`, `get/setSecondsStep`, `get/setSupport2400`, `get/setShowCurrentTimeButton`, `get/setMask`, `get/setMaskMode`, `get/setPlaceholderSymbol`, `get/setHideInput`, `openBy`, the rules aggregation lifecycle, `getDisplayFormatType`, and `getFormFormattedValue`. It also exposes inherited InputBase property, event, aggregation, association, model, and binding APIs.

### ComboBoxTextField API

`Ui5ComboBoxTextField` ports the `sap.m.ComboBoxTextField` input shell for composite controls. It accepts the inherited `Ui5InputBase` props and events plus `maxWidth` (default `100%`) and `showButton` (default `true`). Bind the current value with `v-model`; it emits `update:modelValue`, `update:value`, `input`, `change`, `focus`, `blur`, `keydown`, `propertyChange`, and `validateFieldGroup`. Its ref adds `getMaxWidth`/`setMaxWidth`, `getShowButton`/`setShowButton`, `getArrowIcon` (with `getIcon` as the SAP-compatible alias), `getOpenArea`, `getDomRefForValueStateMessage`, `getAccessibilityInfo`, `toggleIconPressedStyle`, and `onsapenter`. `getValue()` reads the live input DOM value when mounted and falls back to the managed value before mount.

`getMetadata()` exposes the InputBase metadata reflection API for class name, parent class, interfaces, settings, property defaults, public aggregations and associations, private aggregation maps, events, supported methods, and unknown-setting filtering. This is the runtime metadata for the Vue InputBase port; metadata for concrete input subclasses will be represented by their own class descriptors as those controls are implemented.

`ui5ComboBoxBaseMetadata` describes the abstract `sap.m.ComboBoxBase` contract for composite controls: inherited `ComboBoxTextField` and `InputBase` properties, the bindable `items` aggregation, lazy `loadItems` event, and ComboBoxBase public methods. Its picker and legacy `open` state remain internal, matching OpenUI5 metadata visibility.

`Ui5ComboBox` accepts Vue `items` and also exposes the inherited aggregation API: `getItems`, `addItem`, `insertItem`, `removeItem`, `removeAllItems`, and `destroyItems`. Aggregation mutations emit `update:items`. `bindItems`/`bindAggregation('items', ...)` connect a named or default JSON, OData V2, or OData V4 model; a template maps model fields into `key`, `text`, `additionalText`, `enabled`, and `visible`. Set the selected key independently with `v-model:selected-key`.

```vue
<script setup lang="ts">
import type { Ui5ComboBoxPublicApi } from '@ui5-vue/components'
import { createODataV4Model, Ui5ComboBox } from '@ui5-vue/components'
import { onMounted, ref } from 'vue'

const supplier = ref<Ui5ComboBoxPublicApi>()
const selectedSupplier = ref('')
const model = createODataV4Model({ serviceUrl: '/sap/opu/odata4/suppliers/' })

onMounted(() => {
  supplier.value?.setModel(model, 'catalog').bindItems({
    model: 'catalog',
    path: '/Suppliers',
    template: { key: '{ID}', text: '{Name}', additionalText: '{Country}' },
  })
})
</script>

<template>
  <Ui5ComboBox ref="supplier" v-model:selected-key="selectedSupplier" aria-label="Supplier" />
</template>
```

`bindItems` accepts the same `template` mapping with `JsonModel`, `createODataV2Model`, or `createODataV4Model`. When the component is rendered under a model provider, a binding can be declared without calling `setModel`; otherwise `setModel` adds a default or named model at the ComboBox level. `getBindingInfo`, `getBinding`, `isBound`, `unbindItems`, and the generic `bindAggregation`/`unbindAggregation` methods are available on its ref.

### Focus and subclass hooks

The component ref exposes `focus({ preventScroll, targetInfo })`, `isFocusable()`, `getFocusInfo()`, and `applyFocusInfo(info)`. `getFocusInfo()` includes the SAP control ID, cursor position, and text-selection range; `applyFocusInfo()` restores focus and selection synchronously. `isFocusable()` accounts for native focusability, visibility, viewport intersection, and SAP block layers. `getFocusDomRef()` returns the inner input, while `getIdForLabel()` returns its labelable DOM ID.

InputBase extension hooks include `onChange()`, `getChangeEventParams()`, `preventChangeOnFocusLeave()`, `onValueRevertedByEscape()`, `isComposingCharacter()`, `isMobileDevice()`, and the lifecycle methods `onBeforeRendering()`, `onAfterRendering()`, and `exit()`. The protected `bFocusoutDueRendering` flag lets subclasses suppress a commit when a render update moves focus; `bRenderingPhase` exposes the current render hook phase. Escape restores the last committed value and calls `onValueRevertedByEscape`; a desktop tap can reopen a closed value-state message, while phone taps do not trigger that extra open.

The shortcut announced for formatted value-state links is active: Ctrl+Alt+F8 (Cmd+Option+F8 on macOS) focuses the first link while keeping the message open. The ref also exposes ManagedObject-style aggregation and association operations. Element aggregations such as `customData`, `dependents`, `dragDropConfig`, `layoutData`, and `tooltip` have generated accessors; single and multiple association accessors are generated from the pinned metadata. `attachEvent`, `attachEventOnce`, `detachEvent`, and `fireEvent` deliver parameter objects through a Vue-side event adapter, while committed value changes and field-group validation also reach attached handlers.

`data()` provides the Element custom-data API for reading, setting, and removing key/value entries. Passing `writeToDom: true` as the third argument writes string values to `data-*` attributes after validating the key.

`addEventDelegate` and `removeEventDelegate` route native `onkeydown`-style callbacks and Vue before/after render lifecycle callbacks. `getInterface()` returns the exposed Vue control API; `applySettings()` applies known metadata settings; `findElements()` and `findAggregatedObjects()` search aggregated controls, with the latter supporting recursive predicate filtering; and `clone()` returns a Vue VNode with copied InputBase state. `destroy()` disposes bindings, delegates, and aggregations and removes the rendered root.

`Ui5Select` accepts `v-model`, an `items` array of strings or `{ key, text, additionalText?, disabled? }` records, plus inherited `visible`, `name`, `aria-label`, `aria-labelledby`, `field-group-ids`, `width`, `max-width`, `auto-adjust-width`, `enabled`, `editable`, `required`, `text-align`, `text-direction`, and value-state props. Set `auto-adjust-width` to size the field to its selected item; the `width` value is ignored, while `max-width` remains an effective cap in the SAPUI5 1.153.0 renderer. Set `show-secondary-values` to display each item's `additionalText` in the SAP two-column picker; `column-ratio` controls the default `3:2` column split. When the control is read-only, `two-column-separator` selects the SAP separator (`Dash` by default, `Bullet`, or `VerticalLine`) used between the selected main and additional text. Set `wrap-items-text` to let long option labels wrap and size the picker to its contents, up to the visible viewport width. It emits `update:modelValue`, `change`, `liveChange`, `beforeOpen`, and `validateFieldGroup`; its component ref also exposes `ariaLabelledBy` and field-group methods, `searchNextItemByText`, and SAP-style `attachChange`/`detachChange`/`fireChange`, `attachLiveChange`/`detachLiveChange`/`fireLiveChange`, and `attachBeforeOpen`/`detachBeforeOpen`/`fireBeforeOpen` methods. `checkFieldGroupIds` requires every requested ID to match, with an explicit empty list matching every Select. `getControlsByFieldGroupId` returns matching descendant Controls from its aggregations, including dependents. Its picker uses the SAP Select list styling, supports arrow keys, Home/End, Enter/Space, Escape, and closes on outside click or scroll.

The Select ref exposes SAP item and selection helpers, including `findItem(property, value)` (first matching item), `hasContent()`, `clearSelection()`, and `toggleOpenState()`. It also maps inherited `ManagedObject#getProperty` and `setProperty` for the Select's declared properties, including `selectedKey` and `selectedItemId`, and inherited Control style helpers `addStyleClass`, `removeStyleClass`, `toggleStyleClass`, and `hasStyleClass`. `getMetadata()` returns the Select metadata, and `isA()` recognizes `sap.m.Select`, its parent `sap.ui.core.Control`, and its declared interfaces. Property writes emit the corresponding Vue updates; style classes are applied to the root element and regular SAP classes cannot be removed through the custom-style API. These methods are chainable where the SAP method returns the control; `clearSelection()` explicitly clears the association even when `forceSelection` is enabled. `getOverflowToolbarConfig()` returns the SAP overflow metadata and callbacks; hosts call the callbacks with the Select ref so `IconOnly` can switch to `Default` while it is in overflow and return to its previous type afterward.

For model-backed options, the Select ref supports `setModel`, `getModel`, `bindItems`/`bindAggregation('items', ...)`, and `unbindItems`/`unbindAggregation('items')`. Binding info accepts a model name and path; a Vue item template maps model fields to the SAP item shape:

```ts
selectRef.value?.setModel(model, 'catalog')
selectRef.value?.bindItems({
  model: 'catalog',
  path: '/Products',
  template: { key: '{ProductID}', text: '{Name}', additionalText: '{Unit}' },
})
```

The template can also be a function that returns an item. Use `startIndex` and `length` to bind a specific range. Use SAP's `sorter` binding-info field (one sorter or an array), `filters` (Application group), and `boundFilters` (ApplicationBound group) to order or filter model-backed items; JSON applies both filter groups locally, while OData V2/V4 preserve the groups when later filters change. The legacy positional `bindItems(path, template, sorters, filters)` overload maps its sorters to `sorter`. JSON list changes update the Select reactively; OData V2/V4 bindings request contexts and accept `parameters.pageSize` (default 100, matching the model size limit). If `bindItems` runs before its model is assigned, the binding is created when `setModel` supplies the matching model.

```vue
<script setup lang="ts">
import { Ui5Input, Ui5Select } from '@ui5-vue/components'
import { ref } from 'vue'

const productId = ref('HT-1000')
const supplier = ref('Very Best Screens')
const suppliers = ['Very Best Screens', 'Smartcards', 'Technocom']
</script>

<template>
  <Ui5Input v-model="productId" aria-label="Product ID" class="w-full" />
  <Ui5Select v-model="supplier" :items="suppliers" aria-label="Supplier" class="w-full" />
</template>
```

The grid-table sample also uses reusable Horizon controls rather than browser-native calendar, checkbox, or status markup:

- `Ui5DatePicker` uses an ISO `yyyy-MM-dd` string with `v-model` by default, or a JavaScript `Date | null` with `v-model:date-value`, plus a text input and SAP-styled calendar popover. Set `value-format` to a date pattern such as `yyyyMMdd` for backend string formats. When `date-value` is supplied, calendar and typed-date changes emit both model updates. It accepts `locale`, `display-format`, `display-format-type`, `initial-focused-date-value`, `width`, `min-date`, `max-date`, `special-dates`, `calendar-week-numbering`, `secondary-calendar-type`, `legend`, `aria-labelledby`, `aria-describedby`, `field-group-ids`, `visible`, `enabled`, `editable`, `required`, `name`, `placeholder`, `value-state`, `value-state-text`, `show-value-state-message`, `text-align`, `text-direction`, `show-current-date-button`, `show-footer`, and `hide-input`; it emits `input`, `change`, `validateFieldGroup`, `open`, `close`, `navigate` (`{ dateRange, afterPopupOpened? }`), `afterValueHelpOpen`, and `afterValueHelpClose`. Special dates support SAP type classes, custom colors, tooltips, popup semantics, and CalendarLegend filtering. The exposed API provides `get/setValue`, `get/setDateValue`, `get/setVisible`, `get/setEnabled`, `get/setEditable`, `get/setRequired`, `get/setName`, `get/setPlaceholder`, `get/setValueState`, `get/setValueStateText`, `get/setShowValueStateMessage`, `get/setTextAlign`, `get/setTextDirection`, the `specialDates` aggregation lifecycle, `get/setDisplayFormat`, `get/setValueFormat`, `get/setCalendarWeekNumbering`, `get/setDisplayFormatType`, `get/setSecondaryCalendarType`, `get/setInitialFocusedDateValue`, `get/setMinDate` / `get/setMaxDate`, `get/setWidth`, `get/setLegend`, `get/add/remove/removeAllAriaLabelledBy` and `get/add/remove/removeAllAriaDescribedBy`, `get/set/checkFieldGroupIds`, `triggerValidateFieldGroup`, `getInterface`, `isFocusable`, `allowTextSelection`, `getOriginInfo`, `setPreferUserInteraction`, `getFormFormattedValue` for semantic form integrations, and `isValidValue`; valid week numbering modes are `Default`, `ISO_8601`, `MiddleEastern`, and `WesternTraditional`. Footer mode stages calendar selections until OK, while Cancel discards the staged date. For `hide-input`, call the exposed `openBy(domRef)` API from an accessible external trigger. The calendar supports day, month, and year selection, keyboard day navigation, and min/max bounds.
- `Ui5DatePicker` also supports SAP EventProvider listeners through `attachEvent`, `attachEventOnce`, `detachEvent`, and `fireEvent`; DatePicker events also expose metadata-generated `attachX` / `detachX` / `fireX` ref methods. Its DateTimeField `liveChange` event is available through Vue emits and typed `attachLiveChange` / `detachLiveChange` / `fireLiveChange` methods.
- DatePicker inherits `getId`, `getDomRef` (including UI5 ID suffixes), `getFocusDomRef`, `focus`, `getIdForLabel`, and `hasLabelableHTMLElement` from ManagedObject/Control/InputBase. Its focus ref is the `-inner` input, and `getIdForLabel()` returns that same ID.
- DatePicker also exposes inherited `applySettings`, `prop`, `getInterface`, `isFocusable`, `getOriginInfo`, `allowTextSelection`, `setPreferUserInteraction`, `attachBrowserEvent` / `detachBrowserEvent`, and `addEventDelegate` / `removeEventDelegate`; delegates receive Vue before/after-render notifications.
- DatePicker inherits `getModel` / `setModel`, `hasModel`, `getOwnModels`, and `getBindingContext` / `setBindingContext`. Model lookup and context changes follow Vue provide/inject ancestry and named models.
- DatePicker also exposes inherited InputBase `get/setEnabled`, `get/setEditable`, `get/setRequired`, `get/setName`, and `get/setPlaceholder`; imperative setters update the rendered input and emit the corresponding `update:*` event.
- DatePicker inherits Control `blocked`, `busy`, `busyIndicatorDelay`, and `busyIndicatorSize`; use the `get/setBlocked`, `get/setBusy`, and `get/setBusyIndicatorDelay` / `get/setBusyIndicatorSize` APIs. Busy state uses the inherited delayed busy layer and blocks field interaction while visible.
- DatePicker inherits Element `tooltip`, `fieldHelpDisplay`, `customData`, `layoutData`, `dependents`, `dragDropConfig`, `data()`, and style-class APIs. Bind `custom-data` to `Ui5CustomData` instances or settings; `writeToDom` emits eligible string values as root `data-*` attributes. Its managed child aggregations expose SAP-style `get/add/insert/indexOf/remove/removeAll/destroy` methods.
- `Ui5Calendar` is the standalone `sap.ui.unified.Calendar` control. Bind a `Date | null` with `v-model`, or bind SAP-style `{ startDate, endDate }` ranges with `v-model:selected-dates`. It supports locale weekday ordering, multiple displayed months, single/multiple/range selection, min/max bounds, `disabled-dates`, `special-dates` with UI5 `type`, `secondaryType`, `color`, `ariaHasPopup` and `tooltip`, previous/next month navigation, alternate calendar types and month/year pickers. Its exposed API includes UI5-style add/insert/index/remove/removeAll/destroy methods for date aggregations and inherited `customData`/`data()`, `layoutData`, and `dependents` support. Pass `Ui5CustomData` instances or settings to `custom-data`, and use `writeToDom` to emit valid string values as root `data-*` attributes. The broader SAP API and accessibility audit remains in progress.

  The preventable weekNumberSelect event exposes weekDays as a Ui5DateRange instance (or null when a single interval week is deselected), with SAP DateRange getters, setters and metadata. Vue model updates remain serializable { startDate, endDate } values.

- `Ui5PlanningCalendar` is an initial sap.m calendar slice. Use `v-model:start-date`, `v-model:view-key`, and `v-model:rows`; rows contain appointment `startDate`/`endDate`, title, text, type and tooltip fields. It renders Hour/Day/Week/OneMonth/Month intervals and emits `intervalSelect`, `rowHeaderPress`, `rowSelectionChange`, `appointmentSelect`, `startDateChange` and `viewChange`. Full SAP API and Horizon visual parity are still in progress.
- `Ui5SinglePlanningCalendar` is an initial single-resource calendar with Day/WorkWeek/Week/Month views, day columns, a vertical hour grid, and appointments positioned by local date/time. Use `v-model:start-date`, `v-model:view-key`, and `v-model:appointments`, plus `title`, `full-day`, `start-hour`, and `end-hour`. It emits appointment, cell/interval, start-date and view events. Custom SAP view aggregations, the remaining API, and Horizon visual parity are still in progress.
- `Ui5CheckBox` uses boolean `v-model`, supports `text`, `name`, `enabled`, `editable`, and `required`, and emits `change`.
- `Ui5ObjectStatus` accepts `text`, `title`, `state` (`None`, `Success`, `Warning`, `Error`, `Information`, or `Indication01`–`Indication20`), `icon`, `inverted`, and `active`; active instances emit `press`.

## Lists

`Ui5List` maps `sap.m.List` and `Ui5ListBase` exposes the shared `sap.m.ListBase` API. Pass item data through `items`, or render SAP list-item components through the `itemControls` slot; use the `item` slot to customize data rows. Bind `selectedKeys` with `v-model:selected-keys`, and listen for SAP-style `selectionChange`, `itemPress`, `delete`, `swipe`, growing, context-menu, and update events. `ariaLabelledBy` is an array of control IDs and is also available through the exposed `get/add/remove/removeAllAriaLabelledBy` methods.

Both controls expose SAP-style property and aggregation methods. `customData` accepts `Ui5CustomData` instances or settings; `data(key, value, true)` writes valid string values as root `data-*` attributes. `layoutData`, `dependents`, `items`, `noData`, toolbars, context menu, and swipe content have matching getters and add/set/remove/destroy methods where supported. Vue callers can use the corresponding props, `update:*` events, and named slots; the complete ListBase API and visual parity audit remain in progress.

The inherited model API supports `setModel`, `getModel`, `setBindingContext`, and `getBindingContext`. `bindObject` creates a named or default model context for descendant list-item controls; `bindContext` and `bindElement` are SAP aliases. Use `getObjectBinding` to inspect it and `unbindObject`/`unbindContext`/`unbindElement` to remove it.

Inherited `ManagedObject` property binding is available through `bindProperty`, `unbindProperty`, `getBinding`, `getBindingInfo`, `getBindingPath`, and `isBound`. It uses the metadata-defined ListBase property accessors, supports model `bindProperty` or `getProperty`/`setProperty` APIs, and defaults to two-way mode unless a formatter or explicit mode selects one-way/one-time behavior.

The inherited EventProvider API is available through `attachEvent`, `attachEventOnce`, and `detachEvent`, alongside the typed ListBase event methods. Generic listeners preserve SAP's registration data, listener context, one-shot removal, and duplicate registrations.

ManagedObject accessors include `getProperty`, `setProperty`, `resetProperty`, `getId(suffix)`, and `getDomRef(suffix)`. Property resets use ListBase metadata defaults; suffixes follow the SAP hyphenated inner-DOM ID convention.

`applySettings(settings)` applies known metadata properties through their ListBase setters, appends multiple aggregations, sets single aggregations and associations, and registers event handlers. It also accepts `models`, `bindingContexts`, and `objectBindings`; `id` is constructor-only and is ignored after creation. Unknown setting names throw. Vue callers can use the same settings as props, `update:*` events, slots, or the corresponding exposed API methods.

## Bind a local JSON model

Create a reactive JSON model in Vue setup code and use SAP-style absolute paths or context-relative paths. `setProperty()` returns `false` if the parent path does not exist; `setData(data, true)` deep-merges data, while the default replaces the model root. The default property binding mode is SAP's `TwoWay`; set it before creating bindings with `setDefaultBindingMode('OneWay' | 'TwoWay' | 'OneTime')`. Each `bindProperty()` or `useJsonProperty()` can override it with `{ mode }`: `OneWay` follows model changes and keeps its Vue value ref read-only, `TwoWay` reads and writes through the ref, and `OneTime` captures the value when the binding is created. Explicit `JsonPropertyBinding.setValue()` and `setExternalValue()` remain model writes in every mode, matching SAP's binding API. `provideJsonModel()` provides a default or named model to descendants, where `useJsonModel()` returns it as a computed reference.

```vue
<script setup lang="ts">
import { createJsonModel, provideJsonModel, Ui5GridTable, Ui5Input, Ui5TableColumn, useJsonProperty } from '@ui5-vue/components'

const sales = createJsonModel({ ProductCollection: [{ ProductId: 'HT-1000', Name: 'Keyboard' }] })
provideJsonModel(sales, 'sales')
const productName = useJsonProperty(sales, 'Name', sales.getContext('/ProductCollection/0'))
const readOnlyName = useJsonProperty(sales, 'Name', sales.getContext('/ProductCollection/0'), { mode: 'OneWay' })
</script>

<template>
  <Ui5Input v-model="productName" aria-label="Product name" />
  <Ui5GridTable :model="sales" rows-path="/ProductCollection" row-key="ProductId">
    <Ui5TableColumn property="Name" label="Product" />
  </Ui5GridTable>
</template>
```

For binding lifecycle APIs, call `sales.bindProperty(path, context?, parameters?)`. The returned `JsonPropertyBinding` exposes a reactive `value`, `externalValue`, `getValue()`/`setValue()`, its resolved path and binding mode, context changes, change listeners, and `destroy()`. `useJsonPropertyBinding()` is the scope-managed Vue setup helper and accepts the same `{ mode, type, internalType, formatter }` options; it destroys the binding when the current effect scope ends. Use its `externalValue` and `setExternalValue()` for SAP-style formatting and parsing. `useJsonProperty()` remains the compact raw-value ref helper.

Property types can follow the SAP `SimpleType` contract with `formatValue()`, `parseValue()`, and `validateValue()`; asynchronous parse/format/validation results are supported. Optional `getModelFormat()` converts between the stored value and a JavaScript internal value. `getExternalValue()`/`externalValue` apply the type and formatter, while `setExternalValue()`, `setInternalValue()`, and `setRawValue()` parse and validate before changing the model. As in SAP, a formatter is display-only and prevents external two-way writes.

For common primitive bindings, `createJsonStringType(constraints?)` and `createJsonBooleanType()` provide the pinned OpenUI5 `sap.ui.model.type.String` and `sap.ui.model.type.Boolean` conversions. String constraints include min/max length, prefix/suffix, contains, exact value, and regular-expression search. `JsonSimpleTypeError` carries the SAP exception name and violated constraint names.

`createJsonIntegerType(formatOptions?, constraints?)` and `createJsonFloatType(formatOptions?, constraints?)` add locale-aware numeric parsing, formatting, source formats, and minimum/maximum validation. Set `locale` explicitly for deterministic formatting; the default uses the runtime's `Intl` locale. Supported number options are listed in `JsonNumberFormatOptions`.

`createJsonDateType(formatOptions?, constraints?)` ports the SAP Date simple-type contract for locale date styles, the `y`/`M`/`d`/`E`/`w` pattern fields, ISO date source strings, custom source patterns, timestamp sources, two-way model-format conversion, and minimum/maximum checks. An empty `source` uses SAP's `yyyy-MM-dd` source format.

`createJsonDateTimeType(formatOptions?, constraints?)` follows `sap.ui.model.type.DateTime`'s Date inheritance while using date-time styles and patterns. `createJsonTimeType(formatOptions?, constraints?)` formats time-only values with locale time styles and supports source-pattern conversion, timestamp sources, and minimum/maximum constraints. In addition to the date fields, patterns support `H`/`h`/`K`/`k`, `m`, `s`, `S`, and `a`. Date and date-time types support local/UTC handling. Set `locale` explicitly for deterministic text. Full CLDR patterns, non-Gregorian calendars, relative dates, and interval formatting remain open.

```ts
import type { JsonPropertyType } from '@ui5-vue/components'

const quantityType: JsonPropertyType = {
  formatValue: (value, targetType) => targetType === 'string' ? Number(value).toLocaleString('en-US') : Number(value),
  parseValue: value => Number(String(value).replaceAll(',', '')),
  validateValue: (value) => {
    if (!Number.isInteger(Number(value)) || Number(value) < 0)
      throw new RangeError('Quantity must be a non-negative integer.')
  },
}

const quantity = sales.bindProperty('/ProductCollection/0/Quantity', undefined, {
  type: quantityType,
  internalType: 'string',
})
const displayedQuantity = quantity.externalValue
quantity.setExternalValue('1,234')
```

`JsonModel.bindList(path, context?, sorters?, filters?)` creates a client-side `JsonListBinding`. It returns row contexts with canonical paths, supports paging through `getContexts()`, `getCurrentContexts()`, and `getAllCurrentContexts()`, and updates when the reactive JSON data changes. `sort()` and `filter()` return the binding for chaining; filters support SAP comparison/string operators, nested AND/OR filters, application/control filter groups, and SAP's same-property OR grouping. `enableExtendedChangeDetection(detectUpdates?, key?, config?)` adds SAP-style `{ index, type }` deltas to overlapping `getContexts()` results; it supports serialized update detection, stable key paths/functions, and optional replace/symbol configuration. It suppresses model-change events when only offscreen rows changed while preserving list-length notifications. `useJsonListBinding()` is the `<script setup>` helper and disposes its observer with the Vue scope. `setSizeLimit()` controls the default context count (100 by default).

```vue
<script setup lang="ts">
import { createJsonModel, Ui5GridTable, Ui5TableColumn, useJsonListBinding } from '@ui5-vue/components'

const sales = createJsonModel({ ProductCollection: [{ ProductId: 'HT-1000', Name: 'Keyboard' }] })
const products = useJsonListBinding(sales, '/ProductCollection')
products.sort({ path: 'Name' })
</script>

<template>
  <Ui5GridTable :binding="products" row-key="ProductId">
    <Ui5TableColumn property="Name" label="Product" />
  </Ui5GridTable>
</template>
```

`JsonModel.bindTree(path, context?, filters?, parameters?, sorters?)` creates a client-side `JsonTreeBinding`. Its `getRootContexts()` and `getNodeContexts(context)` return path-aware contexts; `getChildCount()`, `hasChildren()`, and `getCount()` expose hierarchy state. Sorting applies independently at each level. Tree filtering keeps matching nodes and their ancestors. By default, object and array values form the hierarchy; `parameters.arrayNames` limits object keys considered as child collections, and `parameters.displayRootNode` includes the bound root itself. `useJsonTreeBinding()` disposes its observer with the Vue scope. Like the SAP client tree binding, it has no suspend/resume operations.

```ts
import { createJsonModel, useJsonTreeBinding } from '@ui5-vue/components'

const hierarchy = createJsonModel({ Products: { name: 'All Products', children: [
  { name: 'Hardware', children: [{ name: 'Keyboard' }, { name: 'Monitor' }] },
  { name: 'Software', children: [{ name: 'Operating System' }] },
] } })
const tree = useJsonTreeBinding(hierarchy, '/Products', undefined, undefined, { arrayNames: ['children'] }, [{ path: 'name' }])
const roots = tree.getRootContexts()
const hardwareChildren = tree.getNodeContexts(roots[0])
```

`JsonModel` also supports JSON string import/export and asynchronous HTTP loading. `loadData(url, parameters?, async?, type?, merge?, cache?, headers?)` follows the SAP positional API, returns a promise, and applies concurrent responses in call order. GET/HEAD parameters become query parameters; body-capable methods send form-encoded parameters unless `parameters` is already a string. Vue bindings remain asynchronous, so the deprecated `async: false` mode is rejected. `dataLoaded()` resolves when the load calls queued before it have finished; an individual `loadData()` promise still rejects on failure. Request and parse events can be observed through the matching `attach…`/`detach…` methods.

```ts
import { createJsonModel } from '@ui5-vue/components'

const model = createJsonModel({ ProductCollection: [] as Array<{ ProductId: string }> })
model.attachRequestFailed(event => console.error(event.getParameter('statusCode'), event.getParameter('message')))
await model.loadData('/api/products', { $top: 20 }, true, 'GET', false, false)

const json = model.getJSON()
model.setJSON(json, true)
await model.dataLoaded()
```

`setJSON()` preserves the current model data and fires `parseError` for invalid JSON; `getJSON()` uses native `JSON.stringify()` semantics. Remaining JSONModel parity includes the broader built-in SAP type catalog and formatting edge cases. `Ui5Tree` presentation remains a separate component API task.

## Bind an OData service

`ODataContextBinding` exposes `suspend()`, `resume()`, and `isSuspended()`. A refresh requested while suspended runs after resume. V4 follows SAP's root-binding rules: relative bindings cannot be suspended, repeated suspend/resume calls throw, and pending batch changes prevent suspension. V2 relative bindings can suspend; changing their parent while paused defers the read until resume. For an OData V4 context, `getObject(path?)` returns a detached public snapshot of cached data, omitting OpenUI5's private `@$ui5._` annotation; editing that result does not mutate the model. `requestObject(path?)` asynchronously returns the same kind of snapshot without starting another request. For OData V4, `requestProperty('Name')` requests an uncached primitive property and updates the reactive context; pass a string array to request several properties. List header contexts expose `$count` through the same API.

`bindProperty(path, context, options?)` and `useODataProperty()` support per-binding `mode`, `type`, `internalType`, and `formatter` options. OData V2 defaults to `OneWay`; OData V4 defaults to `TwoWay` unless shared requests require `OneWay`. `OneTime`, `OneWay`, and `TwoWay` can be selected per binding and changed with `setBindingMode()`. OData property types follow the SAP `SimpleType` shape: `formatValue()`, `parseValue()`, `validateValue()`, and optional `getModelFormat()`. Formatting and parsing may be asynchronous. `getExternalValue()`/`externalValue` format the value for a control; `setExternalValue()`, `setInternalValue()`, and `setRawValue()` validate before changing the context. A parse or validation error leaves the context and service untouched and is exposed as `validationError`, `valueState: 'Error'`, and `valueStateText`. Like SAPUI5, a formatter is display-only for two-way writes in the standard external mode; the `raw` and `internal` modes follow their model conversion paths. `Ui5InputBase.bindProperty()` passes binding mode and type through to OData or JSON bindings, displays their external value, and parses typed input before writing.

OData V2 and V4 property bindings infer their primitive type from service metadata automatically when `type` is omitted. Await `binding.typeReady` when setup code needs the inferred type before continuing; `typeLoading` and `typeError` expose the metadata lookup state. V4 exposes `getMetaModel().requestUI5Type('/Products(42)/Price')` and its synchronous `getUI5Type()` counterpart after metadata is loaded. Metadata-derived V2/V4 types apply nullability, length, precision, and scale; V4 also applies digit-sequence and decimal range annotations. V2 maps `Edm.Float` to SAP's `Single`, `DateTime` with `sap:display-format="Date"` to date-only formatting, and `Time` to SAP's `{ __edmType: 'Edm.Time', ms }` model value. V2 date and time edits serialize using OData V2 JSON wire values. `createODataV2PropertyType()` and `createODataV4PropertyType()` remain available for explicitly typed Vue bindings; unknown or unsupported EDM names use the pass-through `Raw` type.

For SAPUI5 1.152+ V4 behavior, `createODataV4Model({ parseKeepsEmptyString: true })` makes metadata-derived `Edm.String` types parse an empty input as `''` instead of `null`. The model option is opt-in and only accepts `true`; a specific String type can override it with `requestUI5Type(path, { parseKeepsEmptyString: false })`. This format option is ignored for other EDM types.

Both models expose SAP-style `resolve(path, context?)` for absolute and relative data paths and `getServiceUrl()` without service query parameters. V2 returns the service root without a trailing slash; V4 preserves its required trailing slash and exposes `getODataVersion()` (`4.0`).

`ODataV2Model.getOriginalProperty(path, context?)` reads the last server value held in a loaded Vue binding context, separately from optimistic `setProperty()` edits. It accepts absolute paths or context-relative paths, returns `null` when no matching server context is cached, and never starts a request. A successful write updates the server snapshot; a later binding refresh replaces it with the refreshed service data.

OData V2 list bindings support SAP `CountMode` through `countMode` and the model's `defaultCountMode`. The default is `Request`: a filtered `/$count` request runs before the first data page. `Inline` requests `$inlinecount=allpages` until a count is returned, `InlineRepeat` requests it on every page, `Both` combines both strategies for legacy compatibility, and `None` avoids count requests. Use `setDefaultCountMode()` / `getDefaultCountMode()` to change and inspect the model default; changing it affects bindings created afterward, while `countMode` on `bindList()` selects a strategy for one binding. A failed separate count does not prevent the data page from loading.

OData V2 `bindList()` also accepts `custom: { tenant: 'demo' }` for custom query options whose names do not start with `$`. They are included in list-page requests and in the separate `/$count` request. Count requests keep the active filter and custom options but omit `$select` and `$expand`, matching SAP's count request behavior.

Both OData models inherit SAP's `setSizeLimit(size)` API, which sets the default list-binding range (100 by default). `requestContexts()` and `useODataList()` use that current model value when the binding has no `pageSize`; an explicit binding `pageSize` takes precedence. Changing the limit also affects later requests on existing bindings.

Both models expose `updateBindings(forceUpdate?)` for integrations that mutate a cached entity object in place. Ordinary Vue-observable writes update bindings automatically. `updateBindings()` detects changed cached values and notifies their active list, context, and property bindings; `updateBindings(true)` forces a notification. It only rechecks local bindings and does not send requests.

OData V2 also exposes SAP's `createBindingContext(path, context?, parameters?, callback?, reload?)`. It returns a context synchronously only when matching data is already cached; without a callback it never starts a request. The callback form loads the entity with optional `$select`, `$expand`, `custom`, and `groupId` parameters, then calls back with its context or `null`. `createPreliminaryContext` returns a context immediately while the callback request is pending. New Vue views should prefer `useODataContext()` and its reactive `ready`/`refresh` API.

For OData V2 service throttling, `setRetryAfterHandler()` receives the SAP error object with a `retryAfter: Date` from a 503 response. Resolve its promise when requests may retry; SAP shares the pending handler promise across waiting requests. Rejecting the handler surfaces the original 503 response. The model does not impose a retry delay itself, so the Vue app controls the wait policy.

OData V4 also supports `setRetryAfterHandler()`. Its handler receives the V4 error fields (`status`, `statusText`, `requestUrl`, `resourcePath`, and `retryAfter`) and the backend `error` payload when available. The V4 model shares the handler promise across pending requests: resolving retries them, while rejecting fails each waiter with the same rejection reason. The model leaves the wait policy to the Vue app.

OData V4 `setContinueOnError(groupId)` adds `Prefer: odata.continue-on-error` to that group's current batch, or its next batch if none is pending. It can be called after `submitBatch()` while the request is still being prepared; call it again for later batches. `$direct` is rejected because it does not use batches. Requests using `handling=strict` must each occupy their own change set when this preference is enabled.

OData V4 accepts `groupId: '$auto' | '$direct'` and exposes `getGroupId()` and `getUpdateGroupId()`. The read group defaults to `$auto`; the update group defaults to the read group and can be set independently with `updateGroupId`.

OData V2 can use SAP-style canonical request paths with `createODataV2Model({ canonicalRequests: true })`; `canonicalRequestsEnabled()` reports the model default. Override the setting per entity operation with `canonicalRequest`, per list binding with SAP's `bCanonicalRequest`, or per context binding with `canonicalRequest`. Canonical resolution reuses identities observed in loaded list responses and uses loaded V2 metadata to shorten keyed navigation paths; Vue context paths remain unchanged. OData V4 ignores these V2-only options.

The Vue package includes Vue-first OData V4 and V2 models. Create the model outside the component, then call `useODataList()` or `useODataContext()` in `<script setup>`; their refs follow Vue reactivity and in-flight reads are cancelled when the component scope is disposed. `useODataContext()` reads one entity and exposes its `context`, `object`, `loading`, `error`, `ready`, and `refresh` state. Its path may be a string or a Vue ref; changing a path ref cancels the previous read and loads the new entity while ignoring stale responses. Pass a parent context as its fourth argument for a relative path; a parent ref may begin empty and the binding waits until it is set, then follows subsequent changes. Use `useODataProperty(model, context, 'Name')` for a reactive property value. Its `messages`, `valueState`, and `valueStateText` refs track SAP response messages targeting that field; relative message targets resolve against the entity path and sort by SAP severity. `setValue()` applies an optimistic local value and restores it if the server rejects the change. V4 uses `PATCH` and submits through the default `$auto` batch group; V2 uses `MERGE` and queues the default `changes` group until `submitChanges()`.

`ODataContextBinding` also exposes the SAP `Binding` path and lifecycle inspection methods: `getPath()`, `getContext()`, `getModel()`, `getResolvedPath()`, `isRelative()`, `isResolved()`, and `isInitial()`. Relative paths without a parent remain unresolved until `setParentContext()` supplies one. `attachChange()`, `attachDataRequested()`, and `attachDataReceived()` support a listener context and can be detached with the same handler/context; received events expose `data` on success and `error` on failure. Change events use `Context` when the bound context identity changes and `Change` for refreshed data.

Persisted OData V4 contexts and their `ODataContextBinding` expose `requestSideEffects(paths, groupId?)`. Relative strings and `$PropertyPath` expressions become `$select`; `$NavigationPropertyPath` expressions become `$expand`; `null`, `''`, and `{$Null: null}` request an unprojected entity representation. The default group is the model's update group, so reads in `$auto` are sent after pending changes in the same batch. Partial responses merge into the existing context, preserving unrequested fields. Context calls also accept container-qualified absolute metadata paths and route them through matching active root bindings. `ODataV4Model.requestSideEffects(['/Products/Price'], groupId?)` takes absolute service paths and refreshes matching entities in loaded root list/context bindings. Cached CSDL reduces reciprocal navigation paths, type casts, and unambiguous bound-operation `$Parameter` paths before routing side effects through the matching root binding.

`useODataList()` exposes `sort([{ path, descending }])`, `filter(odataExpressionOrFilters, filterType?)`, and `changeParameters(queryOptions)`. Filter descriptors use SAP-style `path`, `operator`, `value1`, `value2`, and nested `filters`/`and`; OData V2 defaults to `Control` filters and V4 defaults to `Application` filters. `Application`, `ApplicationBound`, and `Control` are kept as replaceable groups; application and bound-application filters combine together, while control filters remain separate. Same-path filters are OR-grouped, different paths are AND-grouped, and V2/V4 string operators are serialized using their protocol-specific functions. A raw string expression replaces all dynamic filter groups as a Vue convenience; `filterType` applies to descriptor inputs. These changes update the server query, abort stale reads, clear old pages/continuation links, and request page one again. Empty descriptor-filter calls clear only the selected group; `filter()` clears the default descriptor group. Pending transient rows prevent a query change so edits are not dropped.

```vue
<script setup lang="ts">
import { createODataV4Model, Ui5GridTable, Ui5TableColumn, useODataList } from '@ui5-vue/components'

const model = createODataV4Model({ serviceUrl: 'https://services.odata.org/V4/OData/OData.svc/' })
const { rows, contexts, loading, error, loadMore, refresh } = useODataList(model, '/Products', {
  pageSize: 40,
  $select: ['ID', 'Name', 'Price'],
  $orderby: 'Name',
})
</script>

<template>
  <p v-if="loading">
    Loading…
  </p>
  <p v-else-if="error">
    {{ error.message }}
  </p>
  <Ui5GridTable v-else :rows="rows" :binding-contexts="contexts" row-key="ID">
    <Ui5TableColumn property="Name" label="Product">
      <template #default="{ value, bindingContext }">
        {{ bindingContext?.getProperty('Name') ?? value }}
      </template>
    </Ui5TableColumn>
    <Ui5TableColumn property="Price" label="Price" />
  </Ui5GridTable>
  <button type="button" @click="loadMore">
    Load more
  </button>
  <button type="button" @click="refresh">
    Refresh
  </button>
</template>
```

Use `createODataV2Model()` for V2 services. Both versions support `read`, `create`, `update`, `replace`, `delete`/`remove`, `executeAction`, and `executeFunction`, as well as paged list reads, select/expand/filter/orderby options, totals, cancellation, and error state. `executeFunction()` uses a V4 function resource path (including parenthesized arguments); V2 callers can use `callFunction('/FunctionImport', parameters)`, with string values encoded as OData literals such as `"'Hardware'"`. For a V4 bound action annotated with `Common.DefaultValuesFunction`, call `getBoundActionDefaultValues(actionName, entityPaths, enteredParameters, { existingValues })`; it resolves the matching bound function from CSDL, calls it once per selected entity, preserves existing values, and returns only defaults that agree across all selected entities. Pass `etag` in operation options to send `If-Match`. Set `groupId: '$direct'` for a direct write or use a named `groupId`; named V2 groups are sent automatically unless listed in `setDeferredGroups()`. Submit V4 groups with `model.submitBatch(groupId)` and deferred V2 groups with `model.submitChanges({ groupId })`. V2 `setChangeGroups()` maps fully qualified entity types to deferred `groupId` values, and supports shared `changeSetId` values or `single: true` for one atomic change set per property update. `getChangeGroups()` returns the current mapping. The deprecated SAP V2 `setChangeBatchGroups()`/`getChangeBatchGroups()` aliases accept legacy `batchGroupId` configurations and expose the same change-group map. V2 `submitChanges()` flushes pending deferred groups, `hasPendingRequests()` reports active HTTP requests, and `hasPendingChanges()` checks queued writes, `getPendingChanges()` returns a detached map of queued entity deltas and active transient creates keyed by entity path, and `resetChanges(groupId?)` rejects and reverts queued property edits. Set `updateGroupId` in model options to choose the default property-binding group. On the first write, the model fetches and caches an SAP CSRF token from `$metadata`; provide `csrfToken` in model options when the app already owns the token. Set `tokenHandling: false` to disable automatic token fetching, sending, and 403 retry behavior; `setTokenHandlingEnabled(enabled)` changes the setting for subsequent requests. Explicit `securityTokenAvailable()` and `refreshSecurityToken()` calls still request a token. `sapParams` adds model-wide parameters such as `sap-client` and `sap-language`. For V2, `serviceUrlParams` applies to service data requests but not `$metadata`; use `metadataUrlParams` for parameters on `$metadata` only.

OData V2 exposes SAP-style `attachRequestSent()`, `attachRequestCompleted()`, and `attachRequestFailed()` callbacks for direct service requests, with matching detach methods. Event objects provide `getSource()`, `getParameter()`, and `getParameters()`; request metadata includes the request ID, URL, method, async flag, headers, success state, and response details. The listener can use the SAP `(data, handler, listener)` overload. SAP OData V4 explicitly does not support these model request events, so V4 requests do not fire them.

For OData V2 `$batch` calls, `attachBatchRequestSent()`, `attachBatchRequestCompleted()`, and `attachBatchRequestFailed()` report the outer batch request and its embedded requests, grouped by change set. The model also fires the standard request lifecycle events for each embedded request. An HTTP error inside a valid batch fires the embedded request's completed/failed events while the outer batch completes successfully; `batchRequestFailed` is for a failed batch transport or invalid outer response. These batch callbacks support the same data, listener-context, and detach behavior.

Property-binding mode follows the SAP protocol defaults: OData V2 defaults to `OneWay`; OData V4 defaults to `TwoWay` unless `sharedRequests: true` is configured, which restricts V4 to `OneTime` and `OneWay`. Configure `defaultBindingMode` when creating the model, or use `getDefaultBindingMode()`, `setDefaultBindingMode()`, and `isBindingModeSupported()`. Each `ODataPropertyBinding` captures the model mode when it is created. Its writable Vue `value` ref snapshots in `OneTime`, reacts without accepting writes in `OneWay`, and updates the context and service in `TwoWay`. `setValue()` remains an explicit write operation in every mode.

The V2 `resolve(path, context, canonical)` overload uses the context path by default. With `canonical: true`, it shortens indexed list paths to canonical entity paths using identities already loaded from V2 `__metadata.uri`; list refresh invalidates the affected cached aliases. It falls back to the ordinary resolved path when no identity is cached.

V2 also exposes SAP-style `createKey(collection, keyProperties)` and `getKey(value)`. Load metadata first with `await model.getMetadata()` before calling `createKey()`; key property order and EDM literal formatting come from the service metadata. `getKey()` accepts an entity context, an entity containing `__metadata.uri`, or a canonical URI string.

`getProperty(path, context?)` and deprecated `getData(path, context?)` read only values already loaded into a V2 list or context binding; they never start a request. `getObject(path, context?, { select, expand })` returns a detached entity projection using only loaded values, matching SAP's deferred-navigation entries and returning `undefined` if a selected property is missing. Passing `includeExpandEntries: true` to `getProperty()` returns a detached copy of the current value. `invalidate(checkEntry?)`, `invalidateEntry(keyOrPathOrContext)`, and `invalidateEntityType(qualifiedType)` mark matching loaded V2 entities with `__metadata.invalid`; the next list/context request replaces them with the server representation. The optional `checkEntry` receives the canonical cache path and entity object.

For SAP OData V2 metadata lifecycle compatibility, `metadataLoaded()` resolves after metadata loads and follows SAP's default failure behavior by remaining pending if the request fails. Pass `metadataLoaded(true)` to receive a rejected promise instead. `isMetadataLoadingFailed()` reports whether the most recent metadata request failed. The deprecated `refreshMetadata()` reloads metadata after initialization and returns `undefined` before the first metadata request or while one is in flight.

V2 message collection defaults to `ODataMessageScope.RequestedObjects`. Set `setMessageScope(ODataMessageScope.BusinessObject)` to request messages for the whole business object; the model sends `sap-message-scope: BusinessObject` only after `$metadata` advertises the SAP `message-scope-supported` extension. `messageScopeSupported()` loads metadata if needed and reports that capability. For requests configured with `sap-messages: transientOnly`, the scope header is omitted, matching SAPUI5.

OData V2 batching defaults to enabled. Set `useBatch: false` when creating the model or call `setUseBatch(false)` to send subsequent grouped reads and writes as individual requests; re-enable it with `setUseBatch(true)`. When batching is disabled, V2 `createEntry()` persists without waiting for `submitChanges()`, and its `expand` option is unavailable because SAP's Content-ID follow-up GET requires `$batch`.

`getDeferredGroups()` defaults to `['changes']`. `setDeferredGroups(groupIds)` replaces that list; requests assigned to those groups wait for `submitChanges()`, while other named V2 groups are submitted automatically in `$batch`. `getDeferredBatchGroups()` and `setDeferredBatchGroups()` are deprecated SAP compatibility aliases. The Vue-specific `updateGroupId` is also deferred by default when it differs from `changes`; a later `setDeferredGroups()` call replaces that default as well.

For V2 CSRF handling, `getSecurityToken()` returns the cached token and starts a background fetch when needed. `securityTokenAvailable()` resolves with the token, and `refreshSecurityToken()` forces a fresh token request against the service root. The token is also exposed through `getHeaders()` after it has been learned.

OData V4 exposes `getHttpHeaders(includeContextId?)` as a defensive copy and `changeHttpHeaders(headers?)` for model-wide custom headers. Changes merge into the existing map; set a value to `undefined` to remove it. SAP-reserved headers and invalid values are rejected, and header changes are rejected while requests or queued writes are open.

`ODataV2Model.getETag(path?, context?, entity?)` returns `__metadata.etag` from an entity, a relative object in a context, or data already loaded by a list/context binding. It does not trigger a read. Pass the returned tag as `{ etag }` to a write operation to send `If-Match`; a missing cached ETag returns `null`.

`forceEntityUpdate(key)` sets `If-Match: *` on already queued V2 entity updates with that key, matching SAP's `forceEntityUpdate()` behavior when changes are submitted. Pass an entity key such as `Products(42)` before calling `submitChanges()`.

`ODataModel.messages` is a reactive list of OData V2 `sap-message` and V4 `sap-messages` header entries plus error-body details. Use `getMessages(contextOrPath?)` and `clearMessages(target?)` on the model for context- or path-scoped access, or `useODataMessages(model, contextOrPathRef?)` in Vue setup. Context lookup includes messages targeting that entity and its child properties, matching SAP OData V2 `getMessages(oContext)`; string paths remain available for property-level filtering. A new response replaces non-persistent messages associated with that request path; explicitly persistent messages remain until cleared. A `Ui5InputBase` bound to an OData property receives matching message severity and text as SAP `valueState` and `valueStateText`, including the existing Horizon popup and ARIA invalid state; clearing the field message removes the message-derived state.

For OData V4 paths that include list indices, transient IDs, or entity key predicates, `getODataV4MetaPath(dataPath)` returns the corresponding metadata path. It follows OpenUI5 `ODataMetaModel.getMetaPath()` semantics, so `/Products/0/Name` and `/Products(42)/Name` both resolve to `/Products/Name`.

`ODataV4Model.requestKeyPredicate('/Products', entity)` loads CSDL metadata and returns the URI-encoded canonical key predicate, including composite keys, aliases, complex key paths, and enum literals. `getKeyPredicate()` returns the same value synchronously once metadata is loaded and throws `Result pending` while the metadata request is unresolved; either method returns `undefined` when a key value is missing.

`ODataV4Model.getMetaModel()` returns a cached, read-only CSDL metadata facade. Use `requestObject('/Products/Name')` for asynchronous access to entity-set properties and their inline or targeted annotations. Configure `annotationURI` with one XML URL or an ordered URL array to load external annotation documents alongside `$metadata`; later documents override earlier values for the same annotation term. Relative URLs resolve from the service root, and requests use the model's headers and credentials. Set `ignoreAnnotationsFromMetadata: true` to exclude annotations embedded in the service document while retaining external annotations. `supportReferences` defaults to `true` and loads schemas from referenced metadata documents on demand; set it to `false` to disable cross-service schema loading. `getObject(path)` returns an already loaded value and is `undefined` while metadata is pending; `getMetaContext(dataPath)` creates a Vue-friendly metadata context with `getPath()`, `getObject()`, and `requestObject()` for relative access. `requestUI5Type('/Products(42)/Price')` resolves the SAP primitive type using that property's EDM type and facets; `getUI5Type()` has synchronous loaded-metadata semantics. A V4 `bindProperty('Price', context)` performs this lookup automatically if no explicit `type` is supplied.

```ts
const metadata = model.getMetaModel()
const nameProperty = await metadata.requestObject('/Products/Name')
const productMetadata = metadata.getMetaContext('/Products(42)')
const idProperty = await productMetadata.requestObject('ID')
```

The metadata model resolves entity containers, entity sets and singletons, entity/complex types, properties, navigation properties, inheritance, CSDL annotations from `$metadata`, configured external annotation documents, and referenced metadata schemas, plus primitive V4 property types. The pinned OpenUI5 implementation rejects `edmx:IncludeAnnotations`; computed annotations and annotation binding APIs remain unsupported.

For SAP RAP OData V4 draft-enabled entity sets, `createDraft(entitySet, properties)` creates a new server draft with a POST that omits `IsActiveEntity` and requests `Prefer: return=representation`; it returns an addressable `ODataContext` whose key predicate is resolved from `$metadata`. Pass `keyProperties` and, where needed, `propertyTypes` if CSDL is unavailable. `Common.DraftRoot.NewAction` identifies an action bound to the entity set collection. `createDraftWithNewAction(entitySet, parameters, options)` invokes that action at `entitySet/Namespace.Action` and resolves its bound-entity response into a keyed context. `getDraftActions(entitySet)` returns this service-relative action path alongside the bound lifecycle actions. `options.newAction` can override the path when CSDL is unavailable. Both creation methods accept explicit key metadata when needed. `editDraft`, `activateDraft`, `discardDraft`, and `prepareDraft` invoke the lifecycle actions, or action names supplied through `options.actions`; paths are normalized to `IsActiveEntity=true` for Edit and `false` for the draft operations. `editDraft` preserves an existing draft by default. For non-draft services, use the ordinary CRUD methods without metadata discovery. See [SAP RAP draft actions](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/707c7e93ecab48ea9e6b9c3c893a792e.html), [SAP Fiori Elements NewAction behavior](https://help.sap.com/docs/SAPUI5/fbdf2b2c05364a829185721c6ce5daa0/cbf16c599f2d4b8796e3702f7d4aae6c.html), and [SAP draft creation behavior](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/e61754e947724d1c90676b2605ee453f.html).

For OData V2 draft services, `createDraft(entitySet, properties)` uses SAP's default POST to the entity set. `createDraftWithNewAction(entitySet, parameters, options)` opts in to the V2 `Common.DraftRoot.NewAction` FunctionImport. `editDraft`, `prepareDraft`, and `activateDraft` resolve the V2 FunctionImports from `sap:action-for` metadata and serialize their input values as V2 URI literals; `discardDraft` invokes a declared DiscardAction or deletes the draft entity when the service omits one. `useODataV2DraftSession(model, context, entitySet)` shares the Vue draft-session refs and property-binding lifecycle while preserving V2 function-import calls and V2 entity paths.

`useODataDraftSession(model, context, entitySet)` exposes Vue refs for `state`, `loading`, `error`, `pending`, `saveError`, `lockedBy`, `hasDraft`, `isOwnDraft`, and `isActive`, with `edit()`, `prepare()`, `takeover()`, `activate()`, and `discard()` actions. `pending` stays true while a bound property write is queued or in flight; `saveError` exposes the first property validation/write error separately from lifecycle errors. A V4 `409 Conflict` or `423 Locked` during `edit()` moves the session to `locked` and retains the SAP response details. After the lock expires, the original owner can retry `edit()` to resume the draft with `PreserveChanges: true`; the service keeps the session locked if another conflict remains. After confirmation that the stale draft may be replaced, `takeover()` retries the bound Edit action with `PreserveChanges: false`; `prepare()` separately flushes bound fields and invokes the CSDL PreparationAction before activation. Other HTTP failures reject as `ODataRequestError` with `status`, `statusText`, `payload`, and `requestPath`.

Both the V2 and V4 session `activate()` methods wait for bound property changes to persist before calling the activation action. This preserves edits made through session-bound Vue properties even when the caller does not await each individual setter first.

```ts
const draft = useODataDraftSession(model, productContext, 'Products')
await draft.edit()
if (draft.state.value === 'locked') {
  // Ask the user before replacing the stale draft with a fresh draft.
  await draft.takeover()
}
await draft.activate()
```

Bind draft fields with `draft.bindProperty(path, options)`. It defaults to the model's V4 update group; `activate()` waits for the session's pending property writes before calling the RAP Activate action. `discard()` also waits for queued writes before discarding the server draft. The session destroys its property bindings after Activate, Discard, or Vue scope disposal. Each binding also exposes `flush()` to persist that field before another operation.

`getDraftNewActionMetadata(entitySet)` returns the collection-bound `NewAction` path and operation name, parameter types/facets, labels, required/optional/hidden state, and literal or path defaults from `UI.ParameterDefaultValue` and `Core.OptionalParameter`. `getDraftNewActionParameterDefaults(entitySet, options, actionParameters)` resolves annotation and `Common.DefaultValuesFunction` defaults for a Vue creation form without rejecting still-empty mandatory fields. `useODataDraftNewAction(model, entitySet, initialParameters, options)` packages that metadata/default loading into Vue refs and a reactive `parameters` object, with `ready`, `loading`, `error`, `context`, and `submit()` state for a setup page or parameter dialog. Service defaults are loaded automatically when metadata declares a compatible `Common.DefaultValuesFunction`; their inputs include the resolved defaults and values already entered. CSDL annotation defaults take precedence over service defaults and app-provided `defaultValues`; explicit action parameter values take precedence over defaults. Missing mandatory parameters reject before the bound action request is sent. Set `loadServiceDefaults: false` to skip the function call, and provide `parameterContext` to resolve path-based parameter defaults.

For transient rows in an OData V4 list, call `ODataListBinding.create(initialData, options)`. The row is immediately available through the binding's reactive `contexts` and remains client-only until its update group is submitted. With `options.inactive`, it stays out of pending changes until the first changed property activates creation; `attachCreateActivate()`/`detachCreateActivate()` provide the SAP activation event, including `preventDefault()` to keep the context inactive for a later edit. The returned context exposes `isTransient()`, `created()`, and `delete()`; a failed create stays transient and is retried on the next submission of the same group. The POST body is read from the current context at submission time, so edits made while the row is pending are included. `options.groupId` selects an application group, `options.signal` cancels an unsent create, and `options.atEnd` places the row after loaded contexts once a count is requested or known. Deleting the row or resetting its update group cancels the transient context, and refresh is rejected while a transient row remains pending.

```ts
const model = createODataV4Model({
  serviceUrl: '/api/odata/planning',
  credentials: 'include',
  sapParams: { 'sap-client': 701, 'sap-language': 'DE' },
})
const product = await model.read<{ ID: string, Name: string }>('Products(\'42\')')
await model.update('Products(\'42\')', { Name: 'Updated name' }, { etag: 'W/"7"' })
await model.delete('Products(\'42\')', { etag: 'W/"8"' })
```

Full element-binding parity, mixed reads/writes in a batch, broader metadata/type handling, JSON list/tree bindings, and other SAP model APIs remain open in ETI-10. Reactive JSON property paths, named model injection, V2 metadata-routed change groups, multipart change sets, and OData message propagation are implemented. List bindings follow V2 `d.__next` and V4 `@odata.nextLink` continuations when the service provides them.

`binding.length.value` and `useODataList().totalCount` expose the exact count returned by the service. `binding.getLength()` follows SAP's estimated-length behavior until the count or a terminal page is known, and includes locally created contexts; `binding.isLengthFinal()` reports whether the server-side length is final. V2 estimates from the most recently requested page size, while V4 uses its ten-entry estimate.

For OData V4, `binding.getDownloadUrl()` returns the full collection URL with the binding's `$select`, `$expand`, `$filter`, `$orderby`, `$count`, and aggregation options, without the paging window used for table reads. `requestDownloadUrl()` provides the same URL as a promise. These methods are not supported by the V2 list binding.

An absolute OData V4 list binding exposes its collection header context through `getHeaderContext()`. Its `$count` property is populated from count annotations or terminal pages; if the service has not supplied the count, `await binding.getHeaderContext()?.requestProperty('$count')` requests `/<collection>/$count`. The header context is unavailable for OData V2 and relative V4 bindings.

### SegmentedButton (`sap.m.SegmentedButton`)

`Ui5SegmentedButton` maps `items` to item records and supports the deprecated `buttons` alias. Use `v-model:selectedKey` for controlled selection; keyboard navigation follows the listbox pattern and changes selection only after Enter, Space, or activation. The component ref exposes selection, item collection, width, content mode, enabled and visible state, and inherited tooltip methods. Setting `visible` to `false` renders SAP's hidden placeholder and removes the listbox from the DOM. `tooltip` accepts a string or a TooltipBase-like object with `getText()`.

| SAPUI5 API                                                                         | Vue 3 mapping                                                                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items` aggregation                                                                | `items` prop; each item uses `key`, `text`, `icon`, `enabled`, `visible`, `width`, `tooltip`, and `textDirection`. Ref methods: `getItems()`, `addItem()`, `insertItem()`, `removeItem()`, `removeAllItems()`, and `indexOfItem()`.                       |
| `buttons` aggregation                                                              | Deprecated `buttons` prop and `getButtons()`, `addButton()`, `insertButton()`, `removeButton()`, and `removeAllButtons()` compatibility methods.                                                                                                          |
| `selectedKey` property                                                             | `selectedKey` prop / `v-model:selectedKey`, `update:selectedKey`, `getSelectedKey()`, and `setSelectedKey()`.                                                                                                                                             |
| `selectedItem` association                                                         | `getSelectedItem()` / `setSelectedItem()`; deprecated `getSelectedButton()` / `setSelectedButton()` aliases are also exposed.                                                                                                                             |
| `selectedButton`, `selectedItem`, `ariaLabelledBy`, `ariaDescribedBy` associations | Specialized selection methods plus generic `getAssociation()`, `setAssociation()`, `addAssociation()`, `removeAssociation()`, and `removeAllAssociation()`; label/description arrays also support `v-model:ariaLabelledBy` and `v-model:ariaDescribedBy`. |
| `width`, `enabled`, `contentMode`                                                  | Same-named props and matching ref getters/setters.                                                                                                                                                                                                        |
| inherited `visible` property                                                       | `visible` prop / `v-model:visible`; `getVisible()` and `setVisible()`. A hidden control renders SAP's `sapUiHiddenPlaceholder`.                                                                                                                           |
| `selectionChange` and deprecated `select` events                                   | `@selectionChange` and `@select` receive SAP-shaped events with named parameters.                                                                                                                                                                         |
| inherited `tooltip` aggregation                                                    | `tooltip` prop / `v-model:tooltip`; `getTooltip()`, `getTooltip_AsString()`, `getTooltip_Text()`, `setTooltip()`, and `destroyTooltip()`.                                                                                                                 |

The full inherited Control API and matching SAPUI5 visual matrix remain in progress in ETI-118.

### GenericTag (`sap.m.GenericTag`)

`Ui5GenericTag` keeps the SAP property names and enum values. Properties support `v-model:<property>` through matching `update:<property>` events. The `value` aggregation is the default aggregation and accepts an ObjectNumber public API object; the `#value` slot customizes its rendered content. `tooltip` accepts a string or a TooltipBase-like object with `getText()`. `ariaLabelledBy` and `fieldHelpDisplay` accept string IDs or controls with `getId()`.

| SAPUI5 API                                              | Vue 3 mapping                                                                                                                                                                           |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`, `status`, `design`, `valueState`, `visible`     | Same-named props, `v-model:*`, and `update:*` events. Defaults: `''`, `None`, `Full`, `None`, and `true`.                                                                               |
| `value` aggregation                                     | `value` prop / `v-model:value`, `#value` slot, `getValue()`, `setValue()`, and `destroyValue()`.                                                                                        |
| `tooltip` aggregation                                   | `tooltip` prop / `v-model:tooltip`; `getTooltip()`, `setTooltip()`, and `destroyTooltip()`.                                                                                             |
| `ariaLabelledBy` association                            | `ariaLabelledBy` prop / `v-model:ariaLabelledBy`, plus `get/add/remove/removeAllAriaLabelledBy()`.                                                                                      |
| inherited association API                               | `fieldHelpDisplay` prop / `v-model:fieldHelpDisplay`; generic `getAssociation`, `setAssociation`, `addAssociation`, `removeAssociation`, and `removeAllAssociation` methods.            |
| `fieldGroupIds` property and `validateFieldGroup` event | `fieldGroupIds` prop / `v-model:fieldGroupIds`; `checkFieldGroupIds()`, `triggerValidateFieldGroup()`, and `fireValidateFieldGroup()`; attach/detach methods and `@validateFieldGroup`. |
| `press` event                                           | `@press` with a SAP-shaped event object; imperative access provides `attachPress()`, `detachPress()`, and `firePress()`.                                                                |

```vue
<script setup lang="ts">
import { Ui5GenericTag } from '@ui5-vue/components'
import { ref } from 'vue'

const tag = ref()
const text = ref('Quarterly revenue')
const status = ref<'None' | 'Error' | 'Warning' | 'Success' | 'Information'>('Success')

function onTagPress() {
  tag.value?.focus()
}
</script>

<template>
  <Ui5GenericTag
    ref="tag"
    v-model:text="text"
    v-model:status="status"
    design="Full"
    @press="onTagPress"
  />
</template>
```

The component ref also exposes `get/setText`, `get/setStatus`, `get/setDesign`, `get/setValueState`, `get/setVisible`, `get/setProperty`, `get/set/remove/destroyAggregation`, `getTooltip_AsString()`, `getTooltip_Text()`, focus and DOM access, `getIdForLabel()`, `isFocusable()`, style-class methods, generic event methods, `getAccessibilityInfo()`, and `getOverflowToolbarConfig()`. Consumer `class`, `style`, and other HTML attributes apply to the root element. The package style entry includes the pinned SAPUI5 1.153 Horizon styles.

### Switch

`Ui5Switch` maps SAP's `state`, `customTextOn`, `customTextOff`, `enabled`, `editable`, `name`, and `type` properties to Vue props. Use `v-model:state` for controlled state; user interaction emits `update:state` and the SAP-shaped `change` event with `{ state }`, while imperative `setState()` only updates the state. The component ref exposes the matching property accessors, visibility, focus, style-class methods, and `getAccessibilityInfo()`. `ariaLabelledBy` accepts string IDs or controls with `getId()` and exposes `get/add/remove/removeAllAriaLabelledBy`; custom state labels and ReadOnly descriptions follow the active SAP message locale.

### OData V2 service metadata

`ODataV2Model.getServiceMetadata()` returns `undefined` until the metadata request has succeeded, then returns the cached datajs-compatible object shape used by SAP's V2 model (`dataServices.schema`, entity types, containers, sets, associations, and annotations). Unknown vendor CSDL elements and attributes are retained under `extensions`. Use `await model.metadataLoaded(true)` before reading it when you want a rejecting readiness promise; `refreshMetadata()` clears the cached service metadata while it reloads. `serviceUrlParams`, service URL query parameters, and `sapParams` apply to V2 service data requests, not `$metadata`; `metadataUrlParams` applies only to `$metadata` requests, including the metadata-backed CSRF fetch.

`ODataV2Model.getMetaModel()` returns the same cached Vue-first metadata facade each time. `loaded()` waits for service metadata and the configured initial annotation sources; `getObject()` and `getProperty()` read already loaded metadata synchronously, and `requestObject()` waits for it. Use `getMetaContext('/Products(42)/Name')` to map a data path to its metadata node, then call `getObject()` or `requestObject()` with a property path relative to that context. The facade exposes SAP-style helpers for entity containers, entity sets, entity and complex types, function imports, association ends, and nested structural properties; pass `true` to path variants to get the metadata path. `getFunctionImportParameterContext()` returns a context for a function import parameter. `getODataValueLists(context)` returns the qualifier-keyed Common.ValueList annotations on a property or function-import parameter. For properties marked with SAP's `sap:value-list` metadata extension and no loaded default value list, it batches same-turn requests into one `$metadata?sap-value-list=...` request and resolves after those annotations are merged.

`requestCurrencyCodes()` and `requestUnitsOfMeasure()` load the SAP CodeList annotations from the entity container, request the annotated collection with `$skip=0&$top=5000`, and return a code-keyed map containing `Text`, `UnitSpecificScale`, and optional `StandardCode`. The collection request is cached by collection path; each call returns a shallow copy of the map. Both methods resolve to `null` when their annotation is absent and reject invalid metadata or failed collection requests.

```ts
const metadata = model.getMetaModel()
await metadata.loaded()
const product = metadata.getODataEntityType('Example.Product')
const name = metadata.getODataProperty(product, 'Name')
const nameContext = metadata.getMetaContext('/Products(42)/Name')
const nameMetadata = nameContext?.getObject()
```

The V2 model also reads CSDL annotation documents from `annotationURI` (a URL or URL array) and annotations embedded in `$metadata`. `annotationsLoaded()` resolves with one source result or `Error` per initial source; `getServiceAnnotations()` returns the merged SAP target/term map, or `null` when it is empty. Later annotation files override earlier terms in source order. `metadataLoaded()` waits for those initial sources by default; set `loadAnnotationsJoined: false` to let metadata readiness resolve independently. With the default joined behavior, `metadataLoaded(true)` rejects if every annotation source fails, while partial source failures are returned in the `annotationsLoaded()` result and reported by `attachAnnotationsFailed()`. Use `attachAnnotationsLoaded()` / `detachAnnotationsLoaded()` and `attachAnnotationsFailed()` / `detachAnnotationsFailed()` for SAP-style lifecycle callbacks. `skipMetadataAnnotationParsing` skips annotations in `$metadata`; `ignoreAnnotationsFromMetadata` is its compatibility alias.

`attachMetadataLoaded()` fires once when metadata is ready, after the initial annotations too when `loadAnnotationsJoined` is enabled. `attachMetadataFailed()` reports metadata or joined-annotation failure details; both events support SAP-style payload data and listener context, with matching detach methods. A metadata refresh starts a new event lifecycle.

Use `addAnnotationUrl(urlOrUrls)` or `addAnnotationXML(xml, suppressLoadedEvent?)` to merge more CSDL annotations after initialization. Concurrent additions keep call order; successful sources overwrite matching earlier terms. The returned promise yields the added sources, while the model's annotation callbacks fire for successful or failed groups. Suppressing events for XML addition skips only the loaded callback, following the API's documented intent.

Use `const refreshed = await model.requestSideEffects(context, { urlParameters: { $select: 'Price,Status' }, groupId: '$direct' })` after a service operation may have changed server-owned fields. The V2 method reads the entity at the context path and merges returned values into the existing reactive context, retaining fields not selected by the request. For `$expand`, it refreshes active list bindings for the expanded entity sets and returns those bindings. With a non-direct `groupId`, the entity, collection-count, and expanded list reads are queued together in one `$batch`; `ODataListBinding.refresh(groupId?)` can also refresh a binding in a specific request group. Omit `groupId` to use the model's normal request scheduling.

### OData V2 transient entries

The V2 model's `createEntry(path, { properties, context, groupId, changeSetId, expand, headers, urlParameters, inactive, created, success, error, refreshAfterChange })` returns a reactive transient `ODataContext` immediately when `created` is omitted. Relative collection paths resolve against an addressable `context`; an absolute path ignores that context, as in SAP. For a transient parent, `path` must name a collection navigation property, service metadata must already be loaded with `await model.getMetadata()`, and only `context` and `properties` are accepted. The new child is kept inside the transient parent and sent as part of the parent's POST; it does not issue a separate POST. Deep create on single navigation properties and inactive parents is rejected. Child contexts become persistent with the root after the POST succeeds, and `context.delete()` removes an unsent child from the parent's payload. Returned child fields are merged over submitted values; if the POST response omits children or returns an empty collection, the submitted child contexts and existing navigation values remain in the parent context.

For SAP's callback form, `created(context)` waits until `$metadata` is loaded and `createEntry()` returns `undefined`; the callback receives the transient context, while the context's separate `created()` promise resolves after persistence. In this Vue adapter, metadata-load failures in callback mode are passed to `error(error)` because the model does not expose SAP's model-level `requestFailed` event. With `inactive: true`, `context.isInactive()` stays true and the local context is excluded from pending changes until its first changed property activates the POST. For V2 list-created inactive contexts, `attachCreateActivate()`/`detachCreateActivate()` expose SAP's activation event; handlers can call `preventDefault()` to leave the context inactive until a later property update. Edit values with `setProperty()` or a property binding, submit the matching group with `submitChanges()`, then await `context.created()` for the persisted entity. `success(data, response)` runs after persistence; `error(error)` runs for each failed POST attempt, while retryable batch failures keep the context transient. Cancel a pending entry with `context.delete()`; `deleteCreatedEntry(context)` remains available as a deprecated SAP compatibility alias. Property-name arrays and `batchGroupId` are accepted for compatibility with the older SAP API.

The V2 model refreshes affected active list and context bindings after successful change operations by default. Configure the model with `refreshAfterChange: false` or call `setRefreshAfterChange(false)`; `getRefreshAfterChange()` reads the model setting. A V2 write can override it with `refreshAfterChange: true` or `false`. OData V4 ignores this V2-only setting.

`ODataV2Model.setHeaders(map)` replaces the model-wide custom headers used for subsequent V2 requests; previous custom headers are dropped unless included again. Pass `null` to clear them. `getHeaders()` returns a copy of the current model headers, including protocol-managed `Accept`, `DataServiceVersion`, `MaxDataServiceVersion`, and the current CSRF token when available. As in SAPUI5, `Accept`, `Accept-Language`, `DataServiceVersion`, `MaxDataServiceVersion`, and `x-csrf-token` are private and ignored when passed to `setHeaders()`; header names are checked case-insensitively. The constructor's `headers` option initializes the same custom-header set.

```ts
model.setHeaders({ 'X-Tenant': 'sales', 'X-Region': 'eu' })
const headers = model.getHeaders()
model.setHeaders(null) // clears the custom headers, retaining the model-managed headers
```

`createEntry(path, { expand: 'ToItems,ToCustomer' })` adds a Content-ID GET after the POST in the same `$batch`, then merges the expanded entity into the transient context and `success` data. The GET uses model-wide headers, not `headers` from `createEntry`. The service must support Content-ID references and GET requests outside a changeset; `$direct` groups are rejected. If the POST succeeds but the GET fails, creation still succeeds with the POST data and the success response carries `expandAfterCreateFailed: true`.

## Build and pack

From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm pack
pnpm storybook
```

The npm tarball contains the built JavaScript, declarations, CSS, fonts, and license notices. To build a static Storybook, run `pnpm build-storybook`. For live OData stories using the local CAP service, run `pnpm cap:install` before starting Storybook. The CAP demo service in `cap/` is a development tool and is not part of the published package. Its `@sap/cds` dependency is distributed by SAP under the SAP Developer License Agreement, which you accept when you install it. If another process already uses port 4004 (for example a CAP server from a different checkout), Storybook starts this repository's service on the next free port. Set `CAP_PORT` to choose the port.

### Column AI action API

`Ui5ColumnAIAction` renders the SAP `sap.m.plugins.ColumnAIAction` button inside a Vue `Ui5TableColumn` `#header` slot. It supports `enabled` and `tooltip`, emits `update:enabled` and `press` (`{ action }`), and exposes `getEnabled`, `setEnabled`, `getActionTooltip`, and `getDomRef` on its ref. The default tooltip follows the page language for English and German.

## Popover

`Ui5Popover`, `Ui5PopoverProps`, `Ui5PopoverPublicApi` and `ui5PopoverMetadata` are exported from the package. Import `@ui5-vue/components/style.css` for Horizon styling. Use a component ref's `openBy(element)` and `close()`, or `v-model:open`. Content and header/footer regions accept Vue slots or VNodes. Inherited busy/blocked state, generic properties/associations/events, and native model property/list/context bindings are supported.

For programmatic hosting, use `mountUi5Popover(target, props)` and call `unmount()` for cleanup. Vue owns rendering and lifecycle. The inherited API includes custom data and dependent collections, event delegates, focus helpers, settings, independent binding subscriptions and VNode cloning. Opaque dependent objects retain their identity unless they implement `clone()`.

Run `pnpm test:popover-package` in the repository to verify the built package through an isolated typed consumer. See the repository's Popover mapping and verification documents for native Vue mappings and validation results.

## Splitter layouts

Import `Ui5Splitter` for fixed or user-resizable panes. Pass a `Ui5SplitterLayoutData` object as a child's `layout-data` with its preferred size, minimum size, and whether it can resize. The `resize` event carries the old and new pane sizes.

For layouts that switch to paged panes at smaller widths, import `Ui5ResponsiveSplitter`, `Ui5PaneContainer`, and `Ui5SplitPane`. Place a root pane container in the splitter's default slot. A container can hold split panes and nested containers. A pane's `required-parent-width` is measured in pixels. `default-pane` takes the ID of the pane to show first when it moves to its own page.

## CSS grid

`Ui5CSSGrid` accepts grid track, gap, and auto-flow props. Pass a `Ui5CSSGridLayout` as `custom-layout` to use a `GridBasicLayout`, `GridBoxLayout`, `GridResponsiveLayout`, or `ResponsiveColumnLayout`. Responsive settings can follow the viewport or the container. Use an item's `layout-data` for `Ui5CSSGridItemLayoutData` placement or `Ui5ResponsiveColumnItemLayoutData` spans. Custom grid components can use `useUi5GridLayoutDelegate` to share the grid, parent, and window width tracking.

## General layouts

`Ui5HorizontalLayout`, `Ui5VerticalLayout`, `Ui5FixFlex`, `Ui5DynamicSideContent`, `Ui5Grid`, and the `Ui5BlockLayout` family compose content through Vue slots. Use `createUi5GridData` for grid spans and offsets. Block layout cells accept `Ui5BlockLayoutCellDataSettings` for the relative size at each breakpoint.

`Ui5ResponsiveFlowLayout` lays out children in weighted rows. Pass `Ui5ResponsiveFlowLayoutData` as a child's `layout-data` to set its minimum width, relative weight, margins, or line-break behavior. Use `aria-labelled-by` with existing label IDs. Set `responsive` to `false` to keep the measured arrangement during container resizing.

## Forms

Compose `Ui5Form`, `Ui5FormContainer`, and `Ui5FormElement` through their default slots. Set `layout` to a `Ui5ColumnLayout` configuration to control the number of columns at medium, large, and extra-large widths. Set `label-for` to an input ID to associate a text label with its field. A container supports `expandable` and `v-model:expanded` for a collapsible section.

`Ui5ResponsiveGridLayout` accepts responsive breakpoints, label and empty spans, and optional `GridData` on containers, labels, and fields. The compatibility configurations `Ui5GridLayout` and `Ui5ResponsiveLayout` accept legacy cell settings and ResponsiveFlowLayout data respectively. `Ui5SemanticFormElement` groups related editors and joins their display values with a delimiter.

`Ui5MetadataForm` uses the same controls. Pass field descriptors and optional groups to apply metadata defaults to a layout you can customize with slots.

## DynamicPage parts

Put `Ui5DynamicPageTitle` in the page's `title` slot and `Ui5DynamicPageHeader` in its `header` slot. The page controls expansion, scroll snapping, and pinning. Use `Ui5DynamicPageAccessibleLandmarkInfo` in the `landmarkInfo` slot, or pass its properties as the page's `landmarkInfo` object. Existing title and header content slots also work with plain Vue content.

The title accepts `heading`, `expandedHeading`, `snappedHeading`, `content`, `expandedContent`, `snappedContent`, `snappedTitleOnMobile`, `breadcrumbs`, `actions`, and `navigationActions` slots. Set `areaShrinkRatio` in heading, content, and actions order, such as `1:2:1`. Navigation actions appear above the main actions below 1280 px. The title emits `stateChange` when expansion changes.

For standalone composition, bind `v-model:expanded` on the title and header. Enable title toggling with `toggle-enabled` and the header collapse button with `collapsible`. The header also supports `v-model:pinned`, `pinnable`, and a named `content` slot.

## License

Copyright 2026 Etienne Roulet. Licensed under the [Apache License, Version 2.0](LICENSE).

Bundled third-party material keeps its own license. [NOTICE](NOTICE) lists each item, and [THIRDPARTY.md](THIRDPARTY.md) records where it came from and how it was changed.

## Trademarks

SAP, SAPUI5, OpenUI5, UI5, SAP Fiori and other SAP product names and logos are trademarks or registered trademarks of SAP SE (or an SAP affiliate company) in Germany and other countries. This project is not affiliated with, sponsored by, or endorsed by SAP SE. The Apache License does not grant permission to use SAP's trademarks.
