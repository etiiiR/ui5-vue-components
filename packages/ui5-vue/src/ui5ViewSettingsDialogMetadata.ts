import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5ViewSettingsDialogMetadata = createMetadata(
  'sap.m.ViewSettingsDialog',
  'sap.m',
  ui5ControlMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Behavior' },
    sortDescending: { name: 'sortDescending', type: 'boolean', defaultValue: false, group: 'Behavior' },
    groupDescending: { name: 'groupDescending', type: 'boolean', defaultValue: false, group: 'Behavior' },
    filterSearchOperator: { name: 'filterSearchOperator', type: 'sap.m.StringFilterOperator', defaultValue: 'StartsWith', group: 'Behavior', since: '1.42' },
    titleAlignment: { name: 'titleAlignment', type: 'sap.m.TitleAlignment', defaultValue: 'Auto', group: 'Misc', since: '1.72' },
  },
  {
    sortItems: { name: 'sortItems', type: 'sap.m.ViewSettingsItem', multiple: true, singularName: 'sortItem', bindable: true },
    groupItems: { name: 'groupItems', type: 'sap.m.ViewSettingsItem', multiple: true, singularName: 'groupItem', bindable: true },
    filterItems: { name: 'filterItems', type: 'sap.m.ViewSettingsItem', multiple: true, singularName: 'filterItem', bindable: true },
    presetFilterItems: { name: 'presetFilterItems', type: 'sap.m.ViewSettingsItem', multiple: true, singularName: 'presetFilterItem', bindable: true },
    customTabs: { name: 'customTabs', type: 'sap.m.ViewSettingsCustomTab', multiple: true, singularName: 'customTab', bindable: true, since: '1.30' },
  },
  {
    selectedSortItem: { name: 'selectedSortItem', type: 'sap.m.ViewSettingsItem', multiple: false },
    selectedGroupItem: { name: 'selectedGroupItem', type: 'sap.m.ViewSettingsItem', multiple: false },
    selectedPresetFilterItem: { name: 'selectedPresetFilterItem', type: 'sap.m.ViewSettingsItem', multiple: false },
  },
  {
    confirm: { name: 'confirm', type: 'sap.ui.base.Event', parameters: { sortItem: { name: 'sortItem', type: 'sap.m.ViewSettingsItem' }, sortDescending: { name: 'sortDescending', type: 'boolean' }, groupItem: { name: 'groupItem', type: 'sap.m.ViewSettingsItem' }, groupDescending: { name: 'groupDescending', type: 'boolean' }, presetFilterItem: { name: 'presetFilterItem', type: 'sap.m.ViewSettingsItem' }, filterItems: { name: 'filterItems', type: 'sap.m.ViewSettingsItem[]' }, filterKeys: { name: 'filterKeys', type: 'object', deprecated: true }, filterCompoundKeys: { name: 'filterCompoundKeys', type: 'object' }, filterString: { name: 'filterString', type: 'string' } } },
    cancel: { name: 'cancel', type: 'sap.ui.base.Event' },
    resetFilters: { name: 'resetFilters', type: 'sap.ui.base.Event' },
    reset: { name: 'reset', type: 'sap.ui.base.Event' },
    filterDetailPageOpened: { name: 'filterDetailPageOpened', type: 'sap.ui.base.Event', parameters: { parentFilterItem: { name: 'parentFilterItem', type: 'sap.m.ViewSettingsFilterItem' } } },
    beforeClose: { name: 'beforeClose', type: 'sap.ui.base.Event', allowPreventDefault: true, since: '1.132' },
  },
  {},
  ['open', 'setSelectedSortItem', 'setSelectedGroupItem', 'setSelectedPresetFilterItem', 'setSelectedFilterKeys', 'setSelectedFilterCompoundKeys', 'getCustomTabs', 'addCustomTab', 'insertCustomTab', 'removeCustomTab', 'removeAllCustomTabs', 'destroyCustomTabs', 'indexOfCustomTab', 'setFilterSearchCallback', 'setBusy'],
  { stereotype: 'control' },
)
