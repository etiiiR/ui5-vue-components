import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { Ui5ResponsiveTableColumn } from './ui5ResponsiveTable'
import type { Ui5TableColumnDefinition } from './ui5Table'

function alignment(field: ODataControlDescriptor) {
  return /^Edm\.(?:Byte|SByte|Int16|Int32|Int64|Decimal|Single|Double|Date|DateTime|DateTimeOffset)$/.test(field.edmType ?? '') ? 'End' : 'Begin'
}

export function toGridTableColumn(field: ODataControlDescriptor, settings?: Partial<Ui5TableColumnDefinition>): Ui5TableColumnDefinition {
  return {
    property: field.path,
    template: field.path,
    sortProperty: field.sortable === false ? undefined : field.path,
    filterProperty: field.filterable === false || field.hiddenFilter ? undefined : field.path,
    label: field.label,
    hAlign: alignment(field),
    visible: !field.hidden,
    ...settings,
  }
}

export function toResponsiveTableColumn(field: ODataControlDescriptor, settings?: Partial<Omit<Ui5ResponsiveTableColumn, 'key'>>): Ui5ResponsiveTableColumn {
  return {
    key: field.key,
    path: field.path,
    header: field.label,
    hAlign: alignment(field),
    importance: field.importance,
    visible: !field.hidden,
    ...settings,
  }
}
