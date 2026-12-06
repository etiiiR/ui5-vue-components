/* eslint unused-imports/no-unused-vars: off */
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { JSDOM } from 'jsdom'
import { createGenerator, presetWind3 } from 'unocss'
import { build } from 'vite'

const packageRoot = path.resolve(import.meta.dirname, '..')
const execFileAsync = promisify(execFile)
const consumerRoot = await mkdtemp(path.join(tmpdir(), 'ui5-vue-consumer-smoke-'))
const packageLink = path.join(consumerRoot, 'node_modules', '@ui5-vue', 'components')

try {
  await mkdir(path.dirname(packageLink), { recursive: true })
  await symlink(packageRoot, packageLink, 'junction')
  await mkdir(path.join(consumerRoot, 'src'))
  await writeFile(path.join(consumerRoot, 'index.html'), '<div id="app"></div><script type="module" src="/src/main.ts"></script>\n')
  await writeFile(path.join(consumerRoot, 'src/main.ts'), `
import { createApp, h, nextTick, ref } from 'vue'
import { Ui5GridTable, Ui5TableColumn, waitForUi5LocaleChunks } from '@ui5-vue/components'
import type { Ui5GridTablePublicApi, Ui5TableColumnApi } from '@ui5-vue/components'
import { Ui5Column } from '@ui5-vue/components'
import type { Ui5ColumnPublicApi } from '@ui5-vue/components'
import { Ui5ResponsiveTable } from '@ui5-vue/components'
import { Ui5FormattedText } from '@ui5-vue/components'
import { Ui5Button } from '@ui5-vue/components'
import type { Ui5ButtonPublicApi } from '@ui5-vue/components'
import { Ui5Carousel } from '@ui5-vue/components'
import type { Ui5CarouselLayout, Ui5CarouselPublicApi } from '@ui5-vue/components'
import { ui5ObjectNumberMetadata } from '@ui5-vue/components'
import { Ui5SelectionDetails, ui5SelectionDetailsMetadata, Ui5VariantManagement, ui5VariantManagementMetadata } from '@ui5-vue/components'
import type { Ui5SelectionDetailsPublicApi, Ui5VariantManagementBindingInput, Ui5VariantManagementItemTemplate, Ui5VariantManagementProps, Ui5VariantManagementPublicApi } from '@ui5-vue/components'
import { Ui5PullToRefresh, ui5PullToRefreshMetadata } from '@ui5-vue/components'
import type { Ui5PullToRefreshProps, Ui5PullToRefreshPublicApi } from '@ui5-vue/components'
import { Ui5Dialog } from '@ui5-vue/components'
import { Ui5TableSelectDialog } from '@ui5-vue/components'
import { Ui5NotificationList, Ui5NotificationListGroup, Ui5NotificationListItem, ui5NotificationListGroupMetadata, ui5NotificationListItemMetadata, ui5NotificationListMetadata } from '@ui5-vue/components'
import { Ui5Popover } from '@ui5-vue/components'
import type { Ui5PopoverProps, Ui5PopoverPublicApi } from '@ui5-vue/components'
import { Ui5ResponsivePopover } from '@ui5-vue/components'
import type { Ui5ResponsivePopoverProps, Ui5ResponsivePopoverPublicApi } from '@ui5-vue/components'
import { Ui5DatePicker } from '@ui5-vue/components'
import { Ui5Calendar, ui5CalendarMetadata, Ui5CalendarLegend, ui5CalendarLegendMetadata } from '@ui5-vue/components'
import type { Ui5CalendarDateTypeRange, Ui5CalendarProps, Ui5CalendarPublicApi, Ui5CalendarLegendPublicApi } from '@ui5-vue/components'
import { Ui5CustomData, ui5CustomDataMetadata } from '@ui5-vue/components'
import { Ui5DateRange, ui5DateRangeMetadata } from '@ui5-vue/components'
import { Ui5PlanningCalendar, ui5PlanningCalendarMetadata } from '@ui5-vue/components'
import type { Ui5PlanningCalendarProps, Ui5PlanningCalendarPublicApi } from '@ui5-vue/components'
import { Ui5SinglePlanningCalendar, ui5SinglePlanningCalendarMetadata } from '@ui5-vue/components'
import type { Ui5SinglePlanningCalendarProps, Ui5SinglePlanningCalendarPublicApi } from '@ui5-vue/components'
import { Ui5DynamicDateRange } from '@ui5-vue/components'
import { Ui5ViewSettingsDialog } from '@ui5-vue/components'
import type { Ui5DatePickerNavigateEvent, Ui5DatePickerProps, Ui5DatePickerPublicApi } from '@ui5-vue/components'
import { Ui5DateTimePicker, ui5DateTimePickerMetadata } from '@ui5-vue/components'
import type { Ui5DateTimePickerPublicApi } from '@ui5-vue/components'
import { Ui5DateRangeSelection, ui5DateRangeSelectionMetadata } from '@ui5-vue/components'
import type { Ui5DateRangeSelectionPublicApi } from '@ui5-vue/components'
import { Ui5MultiComboBox, ui5MultiComboBoxMetadata } from '@ui5-vue/components'
import type { Ui5MultiComboBoxPublicApi } from '@ui5-vue/components'
import { Ui5TimePicker, ui5TimePickerMetadata } from '@ui5-vue/components'
import type { Ui5TimePickerManagedEvent, Ui5TimePickerMaskMode, Ui5TimePickerProps, Ui5TimePickerPublicApi } from '@ui5-vue/components'
import { Ui5TimePickerSliders, ui5TimePickerSlidersMetadata } from '@ui5-vue/components'
import type { Ui5TimePickerSlidersPublicApi } from '@ui5-vue/components'
import type { Ui5DialogProps, Ui5DialogPublicApi } from '@ui5-vue/components'
import type { Ui5SwitchPublicApi } from '@ui5-vue/components'
import { Ui5MaskInput } from '@ui5-vue/components'
import type { Ui5MaskInputProps, Ui5MaskInputPublicApi } from '@ui5-vue/components'
import { Ui5Tree, JsonModel, Ui5Wizard, Ui5WizardStep, Ui5ObjectListItem, Ui5FacetFilter, Ui5FacetFilterList, Ui5FacetFilterItem } from '@ui5-vue/components'
import { Ui5Illustration } from '@ui5-vue/components'
import { Ui5SplitContainer, ui5SplitContainerMetadata } from '@ui5-vue/components'
import type { Ui5SplitContainerPublicApi } from '@ui5-vue/components'
import type { Ui5ProgressIndicatorPublicApi } from '@ui5-vue/components'
import type { Ui5IllustrationProps, Ui5IllustrationPublicApi } from '@ui5-vue/components'
import { Ui5IllustratedMessage } from '@ui5-vue/components'
import type { Ui5IllustratedMessageProps, Ui5IllustratedMessagePublicApi } from '@ui5-vue/components'
import { Ui5ColorPalettePopover } from '@ui5-vue/components'
import type { Ui5ColorPalettePopoverProps, Ui5ColorPalettePopoverPublicApi } from '@ui5-vue/components'
import { Ui5ListItemAction } from '@ui5-vue/components'
import type { Ui5ListItemActionProps, Ui5ListItemActionPublicApi } from '@ui5-vue/components'
import { Ui5FeedListItemAction, ui5FeedListItemActionMetadata } from '@ui5-vue/components'
import type { Ui5FeedListItemActionPublicApi } from '@ui5-vue/components'
import { Ui5StandardListItem, ui5StandardListItemMetadata } from '@ui5-vue/components'
import type { Ui5StandardListItemPublicApi } from '@ui5-vue/components'
import { Ui5DisplayListItem, ui5DisplayListItemMetadata } from '@ui5-vue/components'
import type { Ui5DisplayListItemPublicApi } from '@ui5-vue/components'
import { Ui5List } from '@ui5-vue/components'
import type { Ui5ListBasePublicApi, Ui5ListGrowingDirection, Ui5ListHeaderDesign, Ui5ListHeaderLevel, Ui5ListKeyboardMode, Ui5ListMultiSelectMode, Ui5ListSticky } from '@ui5-vue/components'
import { Ui5MenuButton, Ui5OverflowToolbarMenuButton, ui5MenuButtonMetadata } from '@ui5-vue/components'
import type { Ui5MenuButtonProps, Ui5MenuButtonPublicApi, Ui5OverflowToolbarMenuButtonProps, Ui5OverflowToolbarMenuButtonPublicApi } from '@ui5-vue/components'
import { Ui5SegmentedButton, ui5SegmentedButtonMetadata } from '@ui5-vue/components'
import type { Ui5SegmentedButtonProps, Ui5SegmentedButtonPublicApi } from '@ui5-vue/components'
import { Ui5NumericContent, ui5NumericContentMetadata } from '@ui5-vue/components'
import type { Ui5NumericContentProps, Ui5NumericContentPublicApi } from '@ui5-vue/components'
import type { Ui5FormattedTextProps } from '@ui5-vue/components'
import { Ui5LinkTileContent, ui5LinkTileContentMetadata } from '@ui5-vue/components'
import type { Ui5LinkTileContentPublicApi } from '@ui5-vue/components'
import { Ui5GenericTile } from '@ui5-vue/components'
import type { Ui5GenericTilePublicApi } from '@ui5-vue/components'
import type { Ui5ActionTileContentPublicApi } from '@ui5-vue/components'
import { Ui5GenericTag } from '@ui5-vue/components'
import { Ui5ActionListItem } from '@ui5-vue/components'
import { Ui5HeaderContainer, ui5HeaderContainerMetadata } from '@ui5-vue/components'
import { Ui5ScrollContainer, ui5ScrollContainerMetadata } from '@ui5-vue/components'
import { Ui5ObjectHeader, ui5ObjectHeaderMetadata } from '@ui5-vue/components'
import type { Ui5GenericTagAssociationValue, Ui5GenericTagProps, Ui5GenericTagPublicApi } from '@ui5-vue/components'
import { Ui5ActionTileContent, Ui5Avatar, Ui5Bar, Ui5Breadcrumbs, Ui5BusyDialog, Ui5BusyIndicator, Ui5CheckBox, Ui5ColorPalette, Ui5ComboBox, Ui5ComboBoxTextField, Ui5ColumnListItem, Ui5CustomListItem, Ui5CustomTreeItem, Ui5DataStateIndicator, Ui5DraftIndicator, Ui5ExpandableText, Ui5FeedContent, Ui5FeedInput, Ui5FeedListItem, Ui5FlexBox, Ui5HBox, Ui5Image, Ui5ImageContent, Ui5Input, Ui5InputBase, Ui5InputListItem, Ui5Label, Ui5Link, Ui5Menu, Ui5MenuItem, Ui5MessageStrip, Ui5NewsContent, Ui5ObjectAttribute, Ui5ObjectIdentifier, Ui5ObjectMarker, Ui5ObjectNumber, Ui5ObjectStatus, Ui5OverflowToolbarButton, Ui5OverflowToolbarToggleButton, Ui5PagingButton, Ui5Panel, Ui5ProgressIndicator, Ui5RadioButton, Ui5RadioButtonGroup, Ui5RatingIndicator, Ui5SearchField, Ui5Select, Ui5StepInput, Ui5Switch, Ui5Text, Ui5TextArea, Ui5TileAttribute, Ui5TileContent, Ui5Title, Ui5Toolbar, Ui5ToolbarLayoutData, Ui5ToolbarSeparator, Ui5ToolbarSpacer, Ui5ToggleButton, Ui5VBox, Ui5WheelSlider, ui5BusyDialogMetadata, ui5ColorPaletteMetadata, ui5CustomListItemMetadata, ui5CustomTreeItemMetadata, ui5ExpandableTextMetadata, ui5FeedInputMetadata, ui5FeedListItemMetadata, ui5InputListItemMetadata, ui5ListItemBaseMetadata, ui5MenuItemMetadata, ui5MenuMetadata, ui5OverflowToolbarButtonMetadata, ui5OverflowToolbarToggleButtonMetadata, ui5ToolbarLayoutDataMetadata, ui5ToolbarSeparatorMetadata, ui5WheelSliderMetadata } from '@ui5-vue/components'
import type { Ui5ActionTileContentPublicApi, Ui5AvatarProps, Ui5BarProps, Ui5BreadcrumbsProps, Ui5BusyDialogProps, Ui5CheckBoxPublicApi, Ui5CheckBoxValueState, Ui5ColorPaletteProps, Ui5ColumnListItemPublicApi, Ui5CustomListItemPublicApi, Ui5CustomTreeItemPublicApi, Ui5ExpandableTextProps, Ui5FeedContentPublicApi, Ui5FeedInputProps, Ui5FlexBoxProps, Ui5FlexBoxPublicApi, Ui5HBoxProps, Ui5HBoxPublicApi, Ui5ImageProps, Ui5ImagePublicApi, Ui5LabelProps, Ui5LabelPublicApi, Ui5MessageStripProps, Ui5MessageStripPublicApi, Ui5NewsContentProps, Ui5NewsContentPublicApi, Ui5ObjectAttributeProps, Ui5ObjectAttributePublicApi, Ui5ObjectIdentifierProps, Ui5ObjectIdentifierPublicApi, Ui5ObjectMarkerPublicApi, Ui5ObjectMarkerProps, Ui5ObjectNumberProps, Ui5ObjectStatusProps, Ui5ObjectStatusPublicApi, Ui5OverflowToolbarButtonPublicApi, Ui5OverflowToolbarToggleButtonPublicApi, Ui5PanelProps, Ui5PanelPublicApi, Ui5RadioButtonProps, Ui5RadioButtonGroupProps, Ui5SelectType, Ui5StepInputProps, Ui5TextProps, Ui5TextPublicApi, Ui5TextAreaProps, Ui5TileAttributeProps, Ui5TileContentPublicApi, Ui5TitleProps, Ui5TitlePublicApi, Ui5ToolbarProps, Ui5ToolbarSeparatorProps, Ui5ToolbarSeparatorPublicApi, Ui5ToolbarSpacerProps, Ui5ToolbarSpacerPublicApi, Ui5VBoxProps, Ui5VBoxPublicApi, Ui5WheelSliderPublicApi, Ui5MenuPublicApi, Ui5MenuProps } from '@ui5-vue/components'
import '@ui5-vue/components/style.css'
import './consumer-utilities.css'

const dataStateIndicator = new Ui5DataStateIndicator()
dataStateIndicator.showMessage('Name is required', 'Error')
const toolbarLayoutDataStyle = document.createElement('div').style
const toolbarLayoutData = new Ui5ToolbarLayoutData({ minWidth: '8rem', maxWidth: '24rem' })
  .setParent({ getDomRef: () => ({ style: toolbarLayoutDataStyle }) })
  .applyProperties()
const flexBoxProps: Ui5FlexBoxProps = { id: 'consumer-smoke-flex-box', direction: 'Column', gap: '0.5rem', fieldGroupIds: ['consumer-flex-form'] }
const buttonApi = ref<Ui5ButtonPublicApi>()
const gridTableApi = ref<Ui5GridTablePublicApi>()
const tableColumnApi = ref<Ui5TableColumnApi>()
const sapMColumnApi = ref<Ui5ColumnPublicApi>()
const flexBoxApi = ref<Ui5FlexBoxPublicApi>()
const flexBoxFieldGroupEvent = ref<unknown>()
const busyIndicatorApi = ref()
const splitContainerApi = ref<Ui5SplitContainerPublicApi>()
const progressIndicatorApi = ref<Ui5ProgressIndicatorPublicApi>()
const titleApi = ref<Ui5TitlePublicApi>()
const draftIndicatorApi = ref()
const toggleButtonApi = ref()
const inputApi = ref()
const linkTileContentApi = ref<Ui5LinkTileContentPublicApi>()
const actionTileContentApi = ref<Ui5ActionTileContentPublicApi>()
const inputBaseApi = ref()
const comboTextFieldApi = ref()
const comboBoxApi = ref()
const selectApi = ref()
const menuApi = ref<Ui5MenuPublicApi>()
const menuProps: Ui5MenuProps = { id: 'consumer-smoke-menu', title: 'Consumer menu', open: true, items: [{ text: 'Consumer action' }] }
const menuButtonApi = ref<Ui5MenuButtonPublicApi>()
const overflowMenuButtonApi = ref<Ui5OverflowToolbarMenuButtonPublicApi>()
const menuButtonProps: Ui5MenuButtonProps = { id: 'consumer-smoke-menu-button', text: 'Consumer actions', menu: { items: [{ text: 'Consumer action' }] } }
const overflowMenuButtonProps: Ui5OverflowToolbarMenuButtonProps = { id: 'consumer-smoke-overflow-menu-button', text: 'Consumer overflow actions', icon: 'sap-icon://action-settings', menu: { items: [{ text: 'Consumer overflow action' }] } }
const numericContentApi = ref<Ui5NumericContentPublicApi>()
const numericContentProps: Ui5NumericContentProps = { id: 'consumer-smoke-numeric-content', value: '42', scale: 'K', valueColor: 'Good', animateTextChange: false }
const checkBoxApi = ref<Ui5CheckBoxPublicApi>()
const selectValidationGroups = ref([])
const makeSelectFieldGroupControl = (id, groups, children = []) => ({
  getId: () => id,
  isA: typeName => typeName === 'sap.ui.core.Control',
  checkFieldGroupIds: value => {
    if (value == null)
      return groups.length > 0
    const requested = Array.isArray(value) ? value : value ? value.split(',') : []
    return requested.every(group => groups.includes(group))
  },
  getMetadata: () => ({ getAllAggregations: () => ({ content: { multiple: true } }) }),
  getAggregation: name => name === 'content' ? children : null,
})
const nestedSelectFieldGroupControl = makeSelectFieldGroupControl('consumer-select-nested-dependent', ['consumer-group', 'consumer-nested-group'])
const selectFieldGroupDependent = makeSelectFieldGroupControl('consumer-select-dependent', ['consumer-group'], [nestedSelectFieldGroupControl])
const iconOnlySelectType: Ui5SelectType = 'IconOnly'
const checkboxValueState: Ui5CheckBoxValueState = 'Error'
const labelProps: Ui5LabelProps = { id: 'consumer-smoke-label', text: 'Consumer label', labelFor: 'consumer-smoke-input', required: true, tooltip: 'Consumer label help' }
const labelApi = ref<Ui5LabelPublicApi>()
const carouselApi = ref<Ui5CarouselPublicApi>()
const carouselLayout: Ui5CarouselLayout = { visiblePagesCount: 2, scrollMode: 'VisiblePages' }
const textProps: Ui5TextProps = { id: 'consumer-smoke-text', text: 'Consumer text', wrapping: false, tooltip: 'Consumer text help' }
const textApi = ref<Ui5TextPublicApi>()
const expandableTextProps: Ui5ExpandableTextProps = { id: 'consumer-smoke-expandable-text', text: 'Consumer text long enough to be shown with an expand control.', maxCharacters: 20 }
const newsContentProps: Ui5NewsContentProps = { id: 'consumer-smoke-news-content', contentText: 'Consumer news', visible: true }
const newsContentApi = ref<Ui5NewsContentPublicApi>()
const pullToRefreshProps: Ui5PullToRefreshProps = { id: 'consumer-smoke-pull-to-refresh', description: 'Consumer refresh', tooltip: 'Refresh the consumer data', touchMode: false, fieldGroupIds: ['consumer-refresh'], customData: [new Ui5CustomData({ id: 'consumer-pull-custom-data', key: 'initial-origin', value: 'consumer', writeToDom: true })] }
const pullToRefreshApi = ref<Ui5PullToRefreshPublicApi>()
const pullToRefreshEventSource = ref('')
const pullToRefreshGenericEventCalls = ref(0)
const pullToRefreshManagedEventCalls = ref(0)
const pullToRefreshBrowserEventCalls = ref(0)
const pullToRefreshDelegateCalls = ref(0)
const pullToRefreshSelectStartPrevented = ref(false)
const actionListItemApi = ref()
const notificationListApi = ref()
const notificationListProps = {
  id: 'consumer-smoke-notification-list',
  headerText: 'Notifications',
  items: [
    { id: 'consumer-smoke-notification-item', title: 'Build completed', description: 'The package is ready.', priority: 'High', unread: true },
    { id: 'consumer-smoke-notification-group', title: 'Updates', showItemsCounter: true, items: [{ id: 'consumer-smoke-group-item', title: 'New release' }] },
  ],
}
const actionListItemPressCount = ref(0)
const actionListItemTapCount = ref(0)
const breadcrumbsProps: Ui5BreadcrumbsProps = { id: 'consumer-smoke-breadcrumbs', links: [{ text: 'Home', href: '#home' }], currentLocationText: 'Current page' }
const barProps: Ui5BarProps = { id: 'consumer-smoke-bar', design: 'Header', titleAlignment: 'Center' }
const formattedTextProps: Ui5FormattedTextProps = { id: 'consumer-smoke-formatted-text', htmlText: '<strong>Consumer</strong> formatted text' }
const genericTagProps: Ui5GenericTagProps = { id: 'consumer-smoke-generic-tag', text: 'Consumer tag', status: 'Success', tooltip: 'Consumer tag details' }
const genericTagApi = ref()
const headerContainerApi = ref()
const titleProps: Ui5TitleProps = { id: 'consumer-smoke-title', text: 'Consumer title', level: 'H2' }
const spacerProps: Ui5ToolbarSpacerProps = { id: 'consumer-smoke-toolbar-spacer', width: '2rem', tooltip: 'Consumer spacer tooltip' }
const spacerApi = ref<Ui5ToolbarSpacerPublicApi>()
const segmentedButtonProps: Ui5SegmentedButtonProps = { id: 'consumer-smoke-segmented-button', selectedKey: 'week', items: [{ id: 'consumer-day', key: 'day', text: 'Day' }, { id: 'consumer-week', key: 'week', text: 'Week' }] }
const segmentedButtonApi = ref<Ui5SegmentedButtonPublicApi>()
const separatorProps: Ui5ToolbarSeparatorProps = { id: 'consumer-smoke-toolbar-separator', tooltip: 'Consumer separator tooltip' }
const separatorApi = ref<Ui5ToolbarSeparatorPublicApi>()
const selectionDetailsApi = ref<Ui5SelectionDetailsPublicApi>()
const variantManagementApi = ref<Ui5VariantManagementPublicApi>()
const variantManagementFieldGroupEvent = ref<unknown>()
const variantManagementProps: Ui5VariantManagementProps = { id: 'consumer-smoke-variant-management', selectedKey: 'personal', items: [{ key: 'personal', title: 'Personal view' }] }
const variantItemsTemplate: Ui5VariantManagementItemTemplate = { key: 'ID', title: 'Name' }
const variantItemsBinding: Ui5VariantManagementBindingInput = { path: 'catalog>/Views', template: variantItemsTemplate }
const selectionDetailsProps = { id: 'consumer-smoke-selection-details', items: [{ id: 'consumer-revenue', title: 'Revenue', lines: [{ label: 'Amount', value: 42, unit: 'EUR' }] }] }
const overflowToggleApi = ref<Ui5OverflowToolbarToggleButtonPublicApi>()
const overflowButtonApi = ref<Ui5OverflowToolbarButtonPublicApi>()
const tileAttributeProps: Ui5TileAttributeProps = { id: 'consumer-smoke-tile-attribute', attributeKey: 2, label: 'Revenue', contentConfig: { type: 'Text', text: '$ 125,000' }, tooltip: { getText: () => 'Attribute help' } }
const tileAttributeApi = ref()
const feedContentApi = ref<Ui5FeedContentPublicApi>()
const scrollContainerApi = ref()
const scrollContainerLayoutData = { testId: 'consumer-scroll-layout' }
const scrollContainerCustomData = new Ui5CustomData({ id: 'consumer-scroll-data', key: 'consumer', value: 'attribute', writeToDom: true })
const feedInputApi = ref()
const feedInputProps: Ui5FeedInputProps = { id: 'consumer-smoke-feed-input', iconInitials: 'CS', placeholder: 'Write a post' }
const switchApi = ref<Ui5SwitchPublicApi>()
const switchFieldGroupEvent = ref<unknown>()
const switchFieldGroupApiEvent = ref<unknown>()
const switchChangeEvent = ref<unknown>()
const colorPaletteApi = ref()
const colorPaletteProps: Ui5ColorPaletteProps = { id: 'consumer-smoke-color-palette', colors: ['#123456', '#abcdef'], selectedColor: '#123456' }
const dialogApi = ref<Ui5DialogPublicApi>()
const dialogFieldGroupEvent = ref<unknown>()
const dialogProps: Ui5DialogProps = { id: 'consumer-smoke-dialog', title: 'Consumer dialog', open: false }
const popoverApi = ref<Ui5PopoverPublicApi>()
const popoverFieldGroupEvent = ref<unknown>()
const popoverFieldGroupListenerEvent = ref<unknown>()
const popoverProps: Ui5PopoverProps = { id: 'consumer-smoke-popover', title: 'Consumer details', open: false, placement: 'Bottom', tooltip: 'Consumer popover tooltip' }
const responsivePopoverApi = ref<Ui5ResponsivePopoverPublicApi>()
const responsivePopoverProps: Ui5ResponsivePopoverProps = { id: 'consumer-smoke-responsive-popover', title: 'Responsive details', open: false }
const datePickerApi = ref<Ui5DatePickerPublicApi>()
const datePickerNavigateEvent = ref<Ui5DatePickerNavigateEvent>()
const datePickerAfterOpenCount = ref(0)
const datePickerAfterCloseCount = ref(0)
const datePickerProps: Ui5DatePickerProps = { id: 'consumer-smoke-date-picker', name: 'consumer-date', placeholder: 'Choose date', tooltip: 'Consumer date picker help', fieldHelpDisplay: 'consumer-date-help', customData: [new Ui5CustomData({ id: 'consumer-date-customdata', key: 'consumer-initial', value: 'custom-value', writeToDom: true })], modelValue: '2026-04-15', locale: 'en-US', hideInput: true, showFooter: true, calendarWeekNumbering: 'ISO_8601', displayFormatType: 'Islamic', secondaryCalendarType: 'Gregorian', legend: 'consumer-smoke-calendar-legend', fieldGroupIds: ['consumer-date-group'], visible: true, specialDates: [{ startDate: new Date(2026, 3, 16), type: 'Type03', tooltip: 'Release' }] }
const calendarApi = ref<Ui5CalendarPublicApi>()
const calendarLegendApi = ref<Ui5CalendarLegendPublicApi>()
const calendarSpecialDate: Ui5CalendarDateTypeRange = { startDate: new Date(2026, 3, 17), type: 'Type03', secondaryType: 'Working', color: '#ff0000', ariaHasPopup: 'Dialog', tooltip: 'Consumer special date', customData: [{ key: 'calendar-origin', value: 'consumer', writeToDom: true }] }
const calendarProps: Ui5CalendarProps = { id: 'consumer-smoke-calendar', modelValue: new Date(2026, 3, 15), specialDates: [calendarSpecialDate], customData: [new Ui5CustomData({ key: 'consumer-initial', value: 'custom-value', writeToDom: true })], legend: 'consumer-smoke-calendar-legend', fieldGroupIds: ['consumer-calendar-form'], tooltip: 'Consumer calendar help' }
const planningCalendarApi = ref<Ui5PlanningCalendarPublicApi>()
const planningCalendarProps: Ui5PlanningCalendarProps = { id: 'consumer-smoke-planning-calendar', startDate: new Date(2026, 3, 15, 8), viewKey: 'Week', rows: [{ id: 'consumer-team', title: 'Consumer team', appointments: [{ id: 'consumer-meeting', title: 'Consumer meeting', startDate: new Date(2026, 3, 15, 9), endDate: new Date(2026, 3, 15, 10) }] }] }
const singlePlanningCalendarApi = ref<Ui5SinglePlanningCalendarPublicApi>()
const singlePlanningCalendarProps: Ui5SinglePlanningCalendarProps = { id: 'consumer-smoke-single-planning-calendar', title: 'Consumer resource', startDate: new Date(2026, 3, 15), appointments: [{ id: 'consumer-single-meeting', title: 'Consumer single meeting', startDate: new Date(2026, 3, 15, 9), endDate: new Date(2026, 3, 15, 10) }] }
const dateTimePickerApi = ref<Ui5DateTimePickerPublicApi>()
const dateRangeSelectionApi = ref<Ui5DateRangeSelectionPublicApi>()
const multiComboBoxApi = ref<Ui5MultiComboBoxPublicApi>()
const timePickerApi = ref<Ui5TimePickerPublicApi>()
const timePickerMaskMode: Ui5TimePickerMaskMode = 'On'
const timePickerMaskProps: Ui5TimePickerProps = { mask: '99:99', maskMode: timePickerMaskMode, placeholderSymbol: '_', rules: [{ maskFormatSymbol: '9', regex: '[0-9]' }], hideInput: false }
const timePickerSlidersApi = ref<Ui5TimePickerSlidersPublicApi>()
const maskInputApi = ref<Ui5MaskInputPublicApi>()
const maskInputProps: Ui5MaskInputProps = { id: 'consumer-smoke-mask-input', mask: '(999) 999-9999', placeholder: 'Phone number' }
const busyDialogApi = ref()
const busyDialogProps: Ui5BusyDialogProps = { id: 'consumer-smoke-busy-dialog', title: 'Loading', text: 'Consumer busy dialog' }
const illustrationProps: Ui5IllustrationProps = { id: 'consumer-smoke-illustration', set: 'sapIllus', media: 'Spot', type: 'NoData', decorative: true }
const illustrationApi = ref<Ui5IllustrationPublicApi>()
const illustratedMessageProps: Ui5IllustratedMessageProps = { id: 'consumer-smoke-illustrated-message', illustrationSize: 'Spot', title: 'Consumer empty state', description: 'No consumer records.' }
const illustratedMessageApi = ref<Ui5IllustratedMessagePublicApi>()
const colorPalettePopoverProps: Ui5ColorPalettePopoverProps = { id: 'consumer-smoke-color-palette-popover', colors: ['#123456', '#abcdef'], selectedColor: '#123456' }
const colorPalettePopoverApi = ref<Ui5ColorPalettePopoverPublicApi>()
const listItemActionProps: Ui5ListItemActionProps = { id: 'consumer-smoke-list-item-action', type: 'Delete' }
const listItemActionApi = ref<Ui5ListItemActionPublicApi>()
const listApi = ref<Ui5ListBasePublicApi>()
const consumerStickyValues: Ui5ListSticky[] = ['HeaderToolbar', 'InfoToolbar']
const consumerGrowingDirections: Ui5ListGrowingDirection[] = ['Upwards', 'Downwards']
const consumerHeaderLevels: Ui5ListHeaderLevel[] = ['Auto', 'H2']
const consumerHeaderDesigns: Ui5ListHeaderDesign[] = ['Standard', 'Plain']
const consumerKeyboardModes: Ui5ListKeyboardMode[] = ['Navigation', 'Edit']
const consumerMultiSelectModes: Ui5ListMultiSelectMode[] = ['Default', 'ClearAll']
const listFieldGroupEvent = ref<unknown>()
const listSelectionChangeEvent = ref<unknown>()
const standardListItemApi = ref<Ui5StandardListItemPublicApi>()
const displayListItemApi = ref<Ui5DisplayListItemPublicApi>()
const customListItemApi = ref<Ui5CustomListItemPublicApi>()
const customTreeItemApi = ref<Ui5CustomTreeItemPublicApi>()
const feedListItemApi = ref()
const feedListItemActionApi = ref<Ui5FeedListItemActionPublicApi>()
const columnListItemApi = ref<Ui5ColumnListItemPublicApi>()
const wheelSliderApi = ref<Ui5WheelSliderPublicApi>()
const facetFilterListApi = ref()
const facetFilterItemApi = ref()
const facetFilterApi = ref()
const wizardStepApi = ref()
const imageContentApi = ref()
const linkApi = ref()
const treeApi = ref()
const tileContentApi = ref<Ui5TileContentPublicApi>()
const genericTileApi = ref<Ui5GenericTilePublicApi>()
const pagingButtonApi = ref()
const objectNumberProps: Ui5ObjectNumberProps = { id: 'consumer-smoke-object-number', number: '42', numberUnit: 'pieces', unit: 'items', state: 'Success' }
const objectHeaderProps = { id: 'consumer-smoke-object-header', title: 'Consumer order', intro: 'Open', number: '42', numberUnit: 'items', attributes: [{ text: 'Customer Northwind' }], statuses: [{ text: 'Ready', state: 'Success' }] }
const objectHeaderApi = ref()
const avatarProps: Ui5AvatarProps = { id: 'consumer-smoke-avatar', initials: 'JD', displaySize: 'S' }
const imageProps: Ui5ImageProps = { id: 'consumer-smoke-image', src: '/consumer-logo.svg', alt: 'Consumer logo', decorative: false, width: '4rem', height: '2rem' }
const imageApi = ref<Ui5ImagePublicApi>()
const toolbarProps: Ui5ToolbarProps = { id: 'consumer-smoke-toolbar', design: 'Solid', style: 'Clear', width: '100%' }
const toolbarApi = ref()
const objectNumberApi = ref()
const messageStripProps: Ui5MessageStripProps = { id: 'consumer-smoke-message-strip', text: 'Consumer message', type: 'Information', showIcon: true, showCloseButton: true }
const messageStripApi = ref<Ui5MessageStripPublicApi>()
const objectStatusProps: Ui5ObjectStatusProps = { id: 'consumer-smoke-object-status', text: 'Available', state: 'Success', active: true, tooltip: 'Status details' }
const objectStatusApi = ref<Ui5ObjectStatusPublicApi>()
const objectAttributeProps: Ui5ObjectAttributeProps = { id: 'consumer-smoke-object-attribute', title: 'Customer', text: 'Northwind', active: true, tooltip: 'Customer attribute' }
const objectAttributeApi = ref<Ui5ObjectAttributePublicApi>()
const objectAttributePressCount = ref(0)
const objectIdentifierProps: Ui5ObjectIdentifierProps = { id: 'consumer-smoke-object-identifier', title: 'Notebook', text: 'HT-1000', titleActive: true, tooltip: 'Identifier details' }
const objectIdentifierApi = ref<Ui5ObjectIdentifierPublicApi>()
const objectIdentifierPressCount = ref(0)
const objectMarkerProps: Ui5ObjectMarkerProps = { id: 'consumer-smoke-object-marker', type: 'LockedBy', additionalInfo: 'Alex', tooltip: 'Marker details' }
const objectMarkerApi = ref<Ui5ObjectMarkerPublicApi>()
const objectMarkerPressCount = ref(0)
const vboxProps: Ui5VBoxProps = { id: 'consumer-smoke-vbox', gap: '0.5rem' }
const vboxApi = ref<Ui5VBoxPublicApi>()
const hboxProps: Ui5HBoxProps = { id: 'consumer-smoke-hbox', gap: '0.5rem' }
const hboxApi = ref<Ui5HBoxPublicApi>()
const panelProps: Ui5PanelProps = { id: 'consumer-smoke-panel', headerText: 'Consumer panel', expandable: true, expanded: true }
const panelApi = ref<Ui5PanelPublicApi>()
const radioButtonProps: Ui5RadioButtonProps = { id: 'consumer-smoke-radio', text: 'Radio option', groupName: 'consumer-group' }
const radioButtonGroupProps: Ui5RadioButtonGroupProps = { id: 'consumer-smoke-radio-group', selectedIndex: 1, buttons: [{ id: 'consumer-radio-1', text: 'First option' }, { id: 'consumer-radio-2', text: 'Second option' }] }
const stepInputProps: Ui5StepInputProps = { id: 'consumer-smoke-step-input', modelValue: 2, step: 0.5, min: 0, max: 5, displayValuePrecision: 1, ariaLabel: 'Quantity' }
const textAreaProps: Ui5TextAreaProps = { id: 'consumer-smoke-text-area', modelValue: 'Consumer note', rows: 3, cols: 24, ariaLabel: 'Notes' }
const treeModel = new JsonModel({ nodes: [{ title: 'Package tree node', children: [] }] })
const wizardSteps = [
  { id: 'consumer-wizard-one', title: 'Consumer first step' },
  { id: 'consumer-wizard-two', title: 'Consumer second step' },
  { id: 'consumer-wizard-three', title: 'Consumer last step' },
]
const consumerApp = createApp({
  setup: () => () => h('div', [
    h(Ui5Button, { id: 'consumer-smoke-button', text: 'Consumer Button', ref: buttonApi }),
    h(Ui5Carousel, { id: 'consumer-smoke-carousel', pages: [{ id: 'consumer-carousel-one' }, { id: 'consumer-carousel-two' }, { id: 'consumer-carousel-three' }], ref: carouselApi }),
    h(Ui5GridTable, { id: 'consumer-smoke-grid-table', rows: [{ Name: 'Consumer product' }], selectionMode: 'None', visibleRowCount: 1, ref: gridTableApi }, {
      default: () => h(Ui5TableColumn, { id: 'consumer-smoke-grid-column', property: 'Name', label: 'Product', ref: tableColumnApi }),
    }),
    h(Ui5Column, { id: 'consumer-smoke-sap-m-column', width: '12rem', minScreenWidth: 'Tablet', tooltip: 'Product column', ref: sapMColumnApi }, {
      header: () => h('span', 'Product'),
    }),
    h(Ui5ResponsiveTable, { id: 'consumer-smoke-responsive-table', rows: [{ id: 'consumer-row-1', product: 'Consumer product' }], columns: [{ key: 'product', header: 'Product' }] }),
    h(Ui5Label, { ...labelProps, ref: labelApi }),
    h(Ui5Breadcrumbs, breadcrumbsProps),
    h(Ui5Bar, barProps, { middle: () => h('span', 'Consumer page title') }),
    h(Ui5FormattedText, formattedTextProps),
    h(Ui5Tree, { id: 'consumer-smoke-tree', model: treeModel, path: '/nodes', arrayNames: ['children'], mode: 'MultiSelect', ref: treeApi }),
    h(Ui5Wizard, { id: 'consumer-smoke-wizard', steps: wizardSteps }),
    h(Ui5WizardStep, { id: 'consumer-smoke-wizard-step', title: 'Standalone step', titleLevel: 'H2', ref: wizardStepApi }),
    h(Ui5ObjectListItem, { id: 'consumer-smoke-object-list-item', title: 'Consumer object', number: '42', numberUnit: 'items', attributes: [{ text: 'Package' }] }),
    h(Ui5StandardListItem, { id: 'consumer-smoke-standard-list-item', title: 'Consumer task', description: 'Ready', type: 'Navigation', ref: standardListItemApi }),
    h(Ui5DisplayListItem, { id: 'consumer-smoke-display-list-item', label: 'Consumer label', value: 'Consumer value', valueTextDirection: 'RTL', ref: displayListItemApi }),
    h(Ui5List, { id: 'consumer-smoke-control-list', width: '24rem', class: '!w-64', fieldGroupIds: ['consumer-list-form'], onValidateFieldGroup: event => { listFieldGroupEvent.value = event }, ref: listApi }, {
      itemControls: () => [h(Ui5DisplayListItem, { id: 'consumer-smoke-list-display-item', label: 'Customer', value: 'Northwind Traders' })],
    }),
    h(Ui5FacetFilter, { id: 'consumer-smoke-facet-filter', ref: facetFilterApi, lists: [{ key: 'region', title: 'Region', items: [{ key: 'eu', text: 'Europe', count: 3 }] }] }),
    h(Ui5FacetFilterList, { id: 'consumer-smoke-facet-filter-list', ref: facetFilterListApi, title: 'Region', mode: 'SingleSelectMaster' }),
    h(Ui5FacetFilterItem, { id: 'consumer-smoke-facet-filter-item', itemKey: 'region-key', text: 'Europe', count: 3, ref: facetFilterItemApi }),
    h(Ui5GenericTag, { ...genericTagProps, ref: genericTagApi }),
    h(Ui5HeaderContainer, { id: 'consumer-smoke-header-container', ref: headerContainerApi }, { default: () => [h('div', 'Consumer header')] }),
    h(Ui5ScrollContainer, { id: 'consumer-smoke-scroll-container', tooltip: { getText: () => 'Scrollable region' }, layoutData: scrollContainerLayoutData, customData: [scrollContainerCustomData], ref: scrollContainerApi }, { default: () => [h('div', 'Scrollable content')] }),
    h(Ui5BusyIndicator, { id: 'consumer-smoke-busy-indicator', text: 'Loading', ref: busyIndicatorApi }),
    h(Ui5ImageContent, { id: 'consumer-smoke-image-content', src: 'sap-icon://world', description: 'World map', ref: imageContentApi }),
    h(Ui5FeedContent, { id: 'consumer-smoke-feed-content', contentText: 'Current quarter revenue', subheader: 'Q2', value: '124.8', valueColor: 'Good', ref: feedContentApi }),
    h(Ui5FeedInput, { ...feedInputProps, ref: feedInputApi }),
    h(Ui5ColorPalette, { ...colorPaletteProps, ref: colorPaletteApi }),
    h(Ui5Dialog, { ...dialogProps, fieldGroupIds: ['consumer-dialog-form'], onValidateFieldGroup: event => { dialogFieldGroupEvent.value = event }, ref: dialogApi }),
    h(Ui5TableSelectDialog, { id: 'consumer-smoke-table-select-dialog', title: 'Choose product', open: true, columns: [{ key: 'name', label: 'Product' }], items: [{ id: 'consumer-product', name: 'Keyboard' }] }),
    h(Ui5Popover, { ...popoverProps, fieldGroupIds: ['consumer-popover-form'], onValidateFieldGroup: event => { popoverFieldGroupEvent.value = event }, ref: popoverApi }),
    h(Ui5ResponsivePopover, { ...responsivePopoverProps, ref: responsivePopoverApi }),
    h(Ui5DatePicker, {
      ...datePickerProps,
      ref: datePickerApi,
      onNavigate: event => datePickerNavigateEvent.value = event,
      onAfterValueHelpOpen: () => datePickerAfterOpenCount.value++,
      onAfterValueHelpClose: () => datePickerAfterCloseCount.value++,
    }),
    h(Ui5Calendar, { ...calendarProps, ref: calendarApi }),
    h(Ui5CalendarLegend, { id: 'consumer-smoke-calendar-legend', items: [{ text: 'Consumer special date', type: 'Type03', color: '#ff0000' }], ref: calendarLegendApi }),
    h(Ui5PlanningCalendar, { ...planningCalendarProps, ref: planningCalendarApi }),
    h(Ui5SinglePlanningCalendar, { ...singlePlanningCalendarProps, ref: singlePlanningCalendarApi }),
    h(Ui5DynamicDateRange, { id: 'consumer-smoke-dynamic-date-range', options: [{ key: 'TODAY', text: 'Today' }] }),
    h(Ui5ViewSettingsDialog, { id: 'consumer-smoke-view-settings-dialog', open: true, sortItems: [{ key: 'name', text: 'Name' }] }),
    h(Ui5DateTimePicker, { id: 'consumer-smoke-date-time-picker', modelValue: '2026-04-15T09:30:00', valueFormat: "yyyy-MM-dd'T'HH:mm:ss", locale: 'en-US', ref: dateTimePickerApi }),
    h(Ui5DateRangeSelection, { id: 'consumer-smoke-date-range', modelValue: '2026-04-15 - 2026-04-20', ref: dateRangeSelectionApi }),
    h(Ui5MultiComboBox, { id: 'consumer-smoke-multi-combo-box', items: [{ key: 'a', text: 'Alpha' }, { key: 'b', text: 'Beta' }], selectedKeys: ['b'], ref: multiComboBoxApi }),
    h(Ui5TimePicker, { ...timePickerMaskProps, id: 'consumer-smoke-time-picker', modelValue: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', ref: timePickerApi }),
    h(Ui5TimePickerSliders, { id: 'consumer-smoke-time-picker-sliders', value: '09:30', displayFormat: 'HH:mm', valueFormat: 'HH:mm', ref: timePickerSlidersApi }),
    h(Ui5MaskInput, { ...maskInputProps, ref: maskInputApi }),
    h(Ui5BusyDialog, { ...busyDialogProps, ref: busyDialogApi }),
    h(Ui5Illustration, { ...illustrationProps, ref: illustrationApi }),
    h(Ui5IllustratedMessage, { ...illustratedMessageProps, ref: illustratedMessageApi }),
    h(Ui5ColorPalettePopover, { ...colorPalettePopoverProps, ref: colorPalettePopoverApi }),
    h(Ui5ListItemAction, { ...listItemActionProps, ref: listItemActionApi }),
    h(Ui5FlexBox, { ...flexBoxProps, ref: flexBoxApi, onValidateFieldGroup: event => { flexBoxFieldGroupEvent.value = event } }, { default: () => [h('span', 'First flex item'), h('span', 'Second flex item')] }),
    h(Ui5TileContent, { id: 'consumer-smoke-tile-content', footer: 'Sales', unit: 'EUR', ref: tileContentApi }, { default: () => h(Ui5Text, { text: 'Revenue' }) }),
    h(Ui5GenericTile, { id: 'consumer-smoke-generic-tile', header: 'Consumer tile', ref: genericTileApi }),
    h(Ui5ActionTileContent, { id: 'consumer-smoke-action-tile-content', ref: actionTileContentApi }, { default: () => h(Ui5TileAttribute, { label: 'Status', contentConfig: { type: 'Text', text: 'Ready' } }) }),
    h(Ui5Image, { ...imageProps, ref: imageApi }),
    h(Ui5SplitContainer, { id: 'consumer-smoke-split-container', ref: splitContainerApi, width: '36rem', height: '20rem', masterPages: [{ id: 'consumer-master', title: 'Master' }], detailPages: [{ id: 'consumer-detail', title: 'Detail' }] }),
    h(Ui5DraftIndicator, { id: 'consumer-smoke-draft-indicator', state: 'Saved', minDisplayTime: 0, ref: draftIndicatorApi }),
    h(Ui5ProgressIndicator, { id: 'consumer-smoke-progress-indicator', percentValue: 75, displayValue: '75%', ref: progressIndicatorApi }),
    h(Ui5RatingIndicator, { id: 'consumer-smoke-rating-indicator', value: 3.5 }),
    h('ul', { class: 'sapMMenuList' }, [h(Ui5MenuItem, { id: 'consumer-smoke-menu-item', text: 'Consumer menu item', itemKey: 'consumer-action' })]),
    h(Ui5Menu, { ...menuProps, ref: menuApi }),
    h(Ui5MenuButton, { ...menuButtonProps, ref: menuButtonApi }),
    h(Ui5OverflowToolbarMenuButton, { ...overflowMenuButtonProps, ref: overflowMenuButtonApi }),
    h(Ui5NumericContent, { ...numericContentProps, ref: numericContentApi }),
    h(Ui5Link, { id: 'consumer-smoke-link', text: 'Link', href: '/details', tooltip: 'Consumer link', ref: linkApi }),
    h(Ui5LinkTileContent, { id: 'consumer-smoke-link-tile-content', iconSrc: 'sap-icon://world', linkText: 'Explore products', linkHref: '/products', ref: linkTileContentApi }),
    h(Ui5Text, { ...textProps, ref: textApi }),
    h(Ui5ExpandableText, expandableTextProps),
    h(Ui5NewsContent, { ...newsContentProps, ref: newsContentApi }),
    h(Ui5PullToRefresh, { ...pullToRefreshProps, ref: pullToRefreshApi, onRefresh: event => { pullToRefreshEventSource.value = event.getSource().getId() } }),
    h(Ui5Switch, { id: 'consumer-smoke-switch', state: true, customTextOn: 'Ready', customData: [{ key: 'consumer-marker', value: 'ready', writeToDom: true }], ariaLabelledBy: ['consumer-switch-label'], fieldGroupIds: ['consumer-profile'], onValidateFieldGroup: event => { switchFieldGroupEvent.value = event }, ref: switchApi }),
    h(Ui5PagingButton, { id: 'consumer-smoke-paging-button', count: 3, position: 2, ref: pagingButtonApi }),
    h(Ui5Title, { ...titleProps, ref: titleApi }),
    h(Ui5ToolbarSpacer, { ...spacerProps, ref: spacerApi }),
    h(Ui5SegmentedButton, { ...segmentedButtonProps, ref: segmentedButtonApi }),
    h(Ui5ToggleButton, { id: 'consumer-smoke-toggle-button', text: 'Follow', pressed: true, ref: toggleButtonApi }),
    h(Ui5VariantManagement, { ...variantManagementProps, fieldGroupIds: ['consumer-variant-form'], onValidateFieldGroup: event => { variantManagementFieldGroupEvent.value = event }, ref: variantManagementApi }),
    h(Ui5SelectionDetails, { ...selectionDetailsProps, ref: selectionDetailsApi }),
    h(Ui5OverflowToolbarToggleButton, { id: 'consumer-smoke-overflow-toggle-button', text: 'Follow', icon: 'sap-icon://add', inOverflow: true, ref: overflowToggleApi }),
    h(Ui5OverflowToolbarButton, { id: 'consumer-smoke-overflow-button', text: 'Save', icon: 'sap-icon://save', tooltip: 'Save', inOverflow: true, ref: overflowButtonApi }),
    h(Ui5ToolbarSeparator, { ...separatorProps, ref: separatorApi }),
    h(Ui5TileAttribute, { ...tileAttributeProps, class: 'consumer-tile-attribute-caller', ref: tileAttributeApi }),
    h(Ui5ObjectNumber, { ...objectNumberProps, class: 'consumer-object-number-caller', ref: objectNumberApi }),
    h(Ui5ObjectHeader, { ...objectHeaderProps, ref: objectHeaderApi }),
    h(Ui5Avatar, avatarProps),
    h(Ui5Toolbar, { ...toolbarProps, ref: toolbarApi }, [h('button', { type: 'button' }, 'Toolbar action')]),
    h(Ui5MessageStrip, { ...messageStripProps, ref: messageStripApi }),
    h(Ui5ObjectStatus, { ...objectStatusProps, class: 'consumer-object-status-caller w-64', ref: objectStatusApi }),
    h(Ui5ObjectAttribute, { ...objectAttributeProps, ref: objectAttributeApi, onPress: () => { objectAttributePressCount.value++ } }),
    h(Ui5ObjectIdentifier, { ...objectIdentifierProps, ref: objectIdentifierApi, onTitlePress: () => { objectIdentifierPressCount.value++ } }),
    h(Ui5ObjectMarker, { ...objectMarkerProps, ref: objectMarkerApi, onPress: () => { objectMarkerPressCount.value++ } }),
    h(Ui5VBox, { ...vboxProps, ref: vboxApi }, [h('span', 'First'), h('span', 'Second')]),
    h(Ui5HBox, { ...hboxProps, ref: hboxApi }, [h('span', 'First'), h('span', 'Second')]),
    h(Ui5Panel, { ...panelProps, ref: panelApi }, { default: () => h('span', 'Panel body') }),
    h(Ui5RadioButton, radioButtonProps),
    h(Ui5RadioButtonGroup, radioButtonGroupProps),
    h(Ui5StepInput, stepInputProps),
    h(Ui5TextArea, textAreaProps),
    h(Ui5SearchField, { id: 'consumer-smoke-search-field', value: 'Search consumer package' }),
    h(Ui5Input, {
      ref: inputApi,
      id: 'consumer-smoke-input',
      value: 'HT-1000',
      ariaLabel: 'Product ID',
      // Input#onBeforeRendering writes an inline width of 100% when none is set, so a utility needs !important.
      class: '!w-64',
      showSuggestion: true,
      suggestionItems: [{ id: 'consumer-option-1', key: 'HT-1000', text: 'Notebook Basic 15' }],
    }),
    h('ul', { class: 'sapMList sapMListUl' }, [h(Ui5InputListItem, { id: 'consumer-smoke-input-list-item', label: 'Consumer product' }, {
      default: () => h(Ui5Input, { id: 'consumer-smoke-input-list-item-input', value: 'Notebook' }),
    })]),
    h('ul', { id: 'consumer-smoke-action-list', class: 'sapMList sapMListUl' }, [h(Ui5ActionListItem, { id: 'consumer-smoke-action-list-item', text: 'Initial action', class: 'consumer-action-list-item-caller', ref: actionListItemApi, onTap: () => { actionListItemTapCount.value++ }, onPress: () => { actionListItemPressCount.value++ } })]),
    h(Ui5NotificationList, { ...notificationListProps, ref: notificationListApi }),
    h('table', { class: 'sapMListTbl' }, [h('tbody', [h(Ui5ColumnListItem, { id: 'consumer-smoke-column-list-item', class: 'consumer-column-list-item-caller', ref: columnListItemApi }, { default: () => [h(Ui5Text, { text: 'Consumer cell' })] })])]),
    h('ul', { class: 'sapMList sapMListUl' }, [h(Ui5CustomListItem, { id: 'consumer-smoke-custom-list-item', accDescription: 'Custom package item', ref: customListItemApi }, {
      default: () => h(Ui5Text, { text: 'Custom package item content' }),
    })]),
    h('ul', { class: 'sapMList sapMListUl' }, [h(Ui5CustomTreeItem, { id: 'consumer-smoke-custom-tree-item', treeContext: { level: 1, deepestLevel: 1, leaf: true }, ref: customTreeItemApi }, {
      default: () => h(Ui5Text, { text: 'Custom tree package item content' }),
    })]),
    h('ul', { class: 'sapMList sapMListUl' }, [h(Ui5FeedListItem, { id: 'consumer-smoke-feed-list-item', sender: 'Consumer', text: 'Feed package item', ref: feedListItemApi }, {
      actions: () => h(Ui5FeedListItemAction, { id: 'consumer-smoke-feed-list-item-action', text: 'Approve', icon: 'sap-icon://accept', ref: feedListItemActionApi }),
    })]),
    h(Ui5WheelSlider, { id: 'consumer-smoke-wheel-slider', label: 'Hours', items: [{ key: '03', text: '03' }], ref: wheelSliderApi }),
    h(Ui5InputBase, {
      ref: inputBaseApi,
      id: 'consumer-smoke-input-base',
      value: 'BASE-2000',
      ariaLabel: 'Base product ID',
      class: 'w-64',
    }),
    h(Ui5ComboBoxTextField, {
      ref: comboTextFieldApi,
      id: 'consumer-smoke-combo-text-field',
      value: 'COMBO-3000',
      ariaLabel: 'Combo product ID',
    }),
    h(Ui5ComboBox, {
      ref: comboBoxApi,
      id: 'consumer-smoke-combo-box',
      ariaLabel: 'Supplier',
      modelValue: 'Market Hall',
      items: [{ id: 'cedar', key: '1000', text: 'Market Hall' }],
    }),
    h(Ui5Select, {
      ref: selectApi,
      id: 'consumer-smoke-select',
      ariaLabel: 'Supplier',
      fieldGroupIds: ['consumer-initial-group'],
      onValidateFieldGroup: ids => { selectValidationGroups.value = ids },
      editable: false,
      autoAdjustWidth: true,
      width: '80%',
      maxWidth: '200px',
      showSecondaryValues: true,
      twoColumnSeparator: 'Bullet',
      modelValue: '1000',
      items: [
        { key: '1000', text: 'Market Hall', additionalText: '1000' },
        { key: '2000', text: 'Other City', additionalText: '2000' },
      ],
    }),
    h(Ui5Select, {
      id: 'consumer-smoke-icon-only-select',
      type: iconOnlySelectType,
      icon: 'sap-icon://search',
      tooltip: 'Search suppliers',
      modelValue: '1000',
      items: [{ key: '1000', text: 'Market Hall' }],
    }),
    h(Ui5CheckBox, {
      ref: checkBoxApi,
      id: 'consumer-smoke-checkbox',
      selected: true,
      partiallySelected: true,
      required: true,
      valueState: checkboxValueState,
      text: 'Include freight',
    }),
  ]),
})
consumerApp.mount('#app')
const toolbarSeparatorControl = separatorApi.value
toolbarSeparatorControl?.getOverflowToolbarConfig().onBeforeEnterOverflow(toolbarSeparatorControl)
await nextTick()
carouselApi.value?.setCustomLayout(carouselLayout).next()
await nextTick()
treeApi.value?.setSelectedContextPaths(['/nodes/0'])
treeApi.value?.setIncludeItemInSelection(true)
pullToRefreshApi.value?.setTooltip('Updated consumer tooltip').setFieldGroupIds(['consumer-refresh']).data('refresh-source', 'consumer', true).fireRefresh()
pullToRefreshApi.value?.attachEventOnce('consumer-event', () => { pullToRefreshGenericEventCalls.value++ }).fireEvent('consumer-event').fireEvent('consumer-event')
pullToRefreshApi.value?.attachFormatError(() => { pullToRefreshManagedEventCalls.value++ }).fireFormatError({ message: 'Consumer format error' })
pullToRefreshApi.value?.attachBrowserEvent('focus', () => { pullToRefreshBrowserEventCalls.value++ })
pullToRefreshApi.value?.addEventDelegate({ onfocus: () => { pullToRefreshDelegateCalls.value++ } })
pullToRefreshApi.value?.allowTextSelection(false)
const pullToRefreshSelectStart = new Event('selectstart', { bubbles: true, cancelable: true })
const pullToRefreshRoot = document.querySelector('#consumer-smoke-pull-to-refresh')
pullToRefreshRoot?.dispatchEvent(new Event('focus'))
pullToRefreshRoot?.dispatchEvent(pullToRefreshSelectStart)
pullToRefreshSelectStartPrevented.value = pullToRefreshSelectStart.defaultPrevented
busyIndicatorApi.value?.setText('Loading consumer').setSize('2rem')
actionListItemApi.value?.setText('Updated action').press()
const splitContainerInitialMode = splitContainerApi.value?.getMode()
splitContainerApi.value?.setMode('HideMode')
progressIndicatorApi.value?.setAggregation('tooltip', 'Consumer progress details').addAriaLabelledBy('consumer-progress-label')
progressIndicatorApi.value?.setLayoutData({ minWidth: '12rem' })
calendarApi.value?.addAriaLabelledBy('consumer-calendar-title')
const calendarConsumerModel = new JsonModel({ calendar: { title: 'Consumer calendar context', months: 2 }, disabledDates: [{ startDate: new Date(2026, 3, 17) }] })
const calendarDragDropConfig = { id: 'consumer-calendar-drag-drop' }
const calendarChildControl = {
  getId: () => 'consumer-calendar-child',
  checkFieldGroupIds: groups => (Array.isArray(groups) ? groups : groups ? groups.split(',') : ['consumer-calendar-form']).every(group => group === 'consumer-calendar-form'),
  getMetadata: () => ({ getAllAggregations: () => ({}) }),
}
const calendarEventContext = { calls: 0 }
const calendarEventHandler = function () { this.calls++ }
const calendarDelegateContext = { afterRender: 0 }
const calendarDelegate = { onAfterRendering() { this.afterRender++ } }
calendarApi.value?.setModel(calendarConsumerModel, 'consumer')
calendarApi.value?.setBindingContext(calendarConsumerModel.getContext('/calendar'), 'consumer')
calendarApi.value?.bindObject({ path: '/calendar', model: 'consumer' })
calendarApi.value?.bindProperty('months', { path: 'months', model: 'consumer' })
calendarApi.value?.bindAggregation('disabledDates', { path: 'consumer>/disabledDates', factory: (_id, context) => context.getObject() })
calendarApi.value?.addDragDropConfig(calendarDragDropConfig)
calendarApi.value?.addDependent(calendarChildControl)
calendarApi.value?.attachBrowserEvent('consumer-calendar-event', calendarEventHandler, calendarEventContext).addEventDelegate(calendarDelegate, calendarDelegateContext).setWidth('42rem')
titleApi.value?.setTooltip({ getText: () => 'Consumer title control tooltip' }).setLayoutData({ shrinkable: true })
objectHeaderApi.value?.setTooltip({ getText: () => 'Consumer object header tooltip' }).addAriaLabelledBy('consumer-object-header-label').addAriaDescribedBy('consumer-object-header-description')
await nextTick()
window.__ui5ConsumerApiContract = {
  // Unmounting runs every control's teardown (the calendars' minute timers among them), so the process can exit.
  unmountApp: () => consumerApp.unmount(),
  gridTableMetadataName: gridTableApi.value?.getMetadata().getName(),
  carouselMetadataName: carouselApi.value?.getMetadata().getName(),
  carouselCustomLayoutApi: () => ({ sameLayout: carouselApi.value?.getCustomLayout() === carouselLayout, activePage: carouselApi.value?.getActivePage() }),
  gridTableRowCount: gridTableApi.value?.getRows().length,
  tableColumnMetadataName: tableColumnApi.value?.getMetadata().getName(),
  tableColumnDefaultWidth: tableColumnApi.value?.getWidth(),
  tableColumnSetWidth: () => tableColumnApi.value?.setWidth('12rem').getWidth(),
  sapMColumnMetadataName: sapMColumnApi.value?.getMetadata().getName(),
  sapMColumnMinScreenWidth: sapMColumnApi.value?.setMinScreenWidth('Tablet').getMinScreenWidth(),
  sapMColumnTooltipText: sapMColumnApi.value?.setTooltip('Product column tooltip').getTooltip_Text(),
  responsiveTableHeader: () => document.querySelector('#consumer-smoke-responsive-table thead th[role="columnheader"]')?.textContent?.trim(),
  responsiveTableCell: () => document.querySelector('#consumer-smoke-responsive-table tbody td[role="gridcell"]')?.textContent?.trim(),
  tableColumnRenderedHeader: () => document.querySelector('#consumer-smoke-grid-table .sapUiTableHeaderDataCell')?.textContent,
  actionListItemMetadataName: actionListItemApi.value?.getMetadata().getName(),
  buttonMetadataName: () => buttonApi.value?.getMetadata().getName(),
  buttonText: () => buttonApi.value?.getText(),
  buttonSetText: value => buttonApi.value?.setText(value).getText(),
  buttonRenderedText: () => document.querySelector('#consumer-smoke-button .sapMBtnContent')?.textContent,
  buttonAccessKey: () => buttonApi.value?.getProperty('accesskey'),
  buttonSetHighlightAccKeysRef: value => buttonApi.value?.setProperty('highlightAccKeysRef', value).getProperty('highlightAccKeysRef'),
  buttonAccessKeyHighlightClass: () => document.querySelector('#consumer-smoke-button .sapMBtnContent')?.classList.contains('sapUiAccKeysHighlighDom'),
  actionListItemContentAnnouncement: actionListItemApi.value?.getContentAnnouncement(),
  actionListItemSetType: value => actionListItemApi.value?.setType(value).getType(),
  actionListItemNavigationClick: () => {
    document.querySelector('#consumer-smoke-action-list-item-imgNav')?.click()
    return { tap: actionListItemTapCount.value, press: actionListItemPressCount.value }
  },
  actionListItemAddStyleClass: () => actionListItemApi.value?.addStyleClass('consumer-action-list-item-api').hasStyleClass('consumer-action-list-item-api'),
  actionListItemSetVisible: value => actionListItemApi.value?.setVisible(value).getVisible(),
  actionListItemTapCount: actionListItemTapCount.value,
  actionListItemPressCount: actionListItemPressCount.value,
  notificationListMetadataName: notificationListApi.value?.getMetadata().getName(),
  notificationListItemCount: notificationListApi.value?.getItems().length,
  notificationListItemMetadataName: ui5NotificationListItemMetadata.getName(),
  notificationListGroupMetadataName: ui5NotificationListGroupMetadata.getName(),
  notificationListExportName: Ui5NotificationList.name,
  notificationListItemExportName: Ui5NotificationListItem.name,
  notificationListGroupExported: typeof Ui5NotificationListGroup === 'object' || typeof Ui5NotificationListGroup === 'function',
  timePickerMetadataName: timePickerApi.value?.getMetadata().getName(),
  timePickerInputBaseApi: async () => {
    const api = timePickerApi.value!
    const input = document.querySelector('#consumer-smoke-time-picker-inner')
    const initial = { enabled: api.getEnabled(), parentId: api.getParent().getId() }
    api.setEnabled(false)
    await nextTick()
    const disabled = { input: input?.hasAttribute('disabled'), icon: Boolean(document.querySelector('#consumer-smoke-time-picker [aria-label="Open Picker"]')) }
    api.setEnabled(true).setEditable(false)
    await nextTick()
    const readOnly = { input: input?.hasAttribute('readonly'), icon: Boolean(document.querySelector('#consumer-smoke-time-picker [aria-label="Open Picker"]')) }
    api.setEditable(true)
    await nextTick()
    const reenabled = { enabled: api.getEnabled(), input: input?.hasAttribute('disabled'), icon: Boolean(document.querySelector('#consumer-smoke-time-picker [aria-label="Open Picker"]')) }
    return { initial, disabled, readOnly, reenabled }
  },
  timePickerDateTimeFieldFormApi: () => ({ displayFormatType: timePickerApi.value!.getDisplayFormatType(), formattedValue: timePickerApi.value!.getFormFormattedValue() }),
  timePickerInvalidValueApi: () => {
    const api = timePickerApi.value!
    api.setValue('25:90')
    const result = { value: api.getValue(), dateValue: api.getDateValue(), formattedValue: api.getFormFormattedValue() }
    api.setValue('09:30')
    return result
  },
  timePickerInvalidDateApi: () => {
    const api = timePickerApi.value!
    const invalidDate = new Date(Number.NaN)
    api.setDateValue(invalidDate)
    const result = { preservesDateObject: api.getDateValue() === invalidDate, value: api.getValue(), formattedValue: api.getFormFormattedValue() }
    api.setValue('09:30')
    return result
  },
  timePickerStepApi: () => {
    const api = timePickerApi.value!
    api.setMinutesStep(5).setSecondsStep(10).setSupport2400(true).setShowCurrentTimeButton(true)
    const result = { minutesStep: api.getMinutesStep(), secondsStep: api.getSecondsStep(), support2400: api.getSupport2400(), showCurrentTimeButton: api.getShowCurrentTimeButton() }
    api.setMinutesStep(1).setSecondsStep(1).setSupport2400(false).setShowCurrentTimeButton(false)
    return result
  },
  timePickerMaskApi: () => {
    const api = timePickerApi.value!
    const rule = { maskFormatSymbol: 'x', regex: '[A-Z]' }
    api.setMask('99:99').setMaskMode('Enforce').setPlaceholderSymbol('*').addRule(rule)
    const result = { mask: api.getMask(), mode: api.getMaskMode(), placeholder: api.getPlaceholderSymbol(), rules: api.getRules().length, index: api.indexOfRule(rule) }
    api.removeAllRules()
    api.setMask(null).setMaskMode('On').setPlaceholderSymbol('_')
    return result
  },
  timePickerHideInputApi: async () => {
    const api = timePickerApi.value!
    const trigger = document.createElement('button')
    Object.defineProperty(trigger, 'getBoundingClientRect', { value: () => ({ left: 40, right: 80, top: 20, bottom: 44, width: 40, height: 24, x: 40, y: 20, toJSON: () => ({}) }) })
    document.body.append(trigger)
    api.setHideInput(true)
    api.openBy(trigger)
    await nextTick()
    const result = { hideInput: api.getHideInput(), open: api.isOpen(), position: document.querySelector('.ui5-vue-timepicker-popup')?.getAttribute('style') }
    api.close()
    api.setHideInput(false)
    trigger.remove()
    return result
  },
  timePickerSetDisplayFormat: () => {
    const api = timePickerApi.value!
    api.setDisplayFormat('h:mm a')
    return { displayFormat: api.getDisplayFormat(), formattedValue: api.getFormFormattedValue(), value: api.getValue() }
  },
  timePickerDateValueFormatApi: () => {
    const api = timePickerApi.value!
    api.setValueFormat('HH-mm-ss')
    api.setValue('10-15-30')
    const parsed = api.getDateValue()
    api.setDateValue(new Date(2020, 4, 6, 14, 5, 9))
    const result = { valueFormat: api.getValueFormat(), parsed: parsed && [parsed.getHours(), parsed.getMinutes(), parsed.getSeconds()], value: api.getValue(), dateValue: api.getDateValue() && [api.getDateValue()!.getHours(), api.getDateValue()!.getMinutes(), api.getDateValue()!.getSeconds()] }
    api.setValueFormat('HH:mm').setValue('09:30')
    return result
  },
  timePickerTypedValueBindingApi: () => {
    const api = timePickerApi.value!
    const model = {
      time: new Date(1970, 0, 1, 10, 15),
      listeners: new Set<() => void>(),
      getProperty(path: string) { return path === '/time' ? this.time : undefined },
      setProperty(path: string, value: unknown) {
        if (path !== '/time')
          return
        this.time = value as Date
        this.listeners.forEach(listener => listener())
      },
      attachPropertyChange(handler: () => void) { this.listeners.add(handler) },
      detachPropertyChange(handler: () => void) { this.listeners.delete(handler) },
    }
    const type = {
      formatValue(value: unknown) {
        const date = value as Date
        return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0')
      },
      parseValue(value: unknown) {
        const [hour, minute] = String(value).split(':').map(Number)
        return new Date(1970, 0, 1, hour, minute)
      },
      validateValue() {},
    }
    api.setModel(model).bindProperty('value', { path: '/time', type })
    const initial = api.getValue()
    api.setValue('11:45')
    const modelAfterInput = [model.time.getHours(), model.time.getMinutes()]
    model.setProperty('/time', new Date(1970, 0, 1, 14, 20))
    const rebound = api.getValue()
    api.unbindProperty('value')
    api.setModel(null)
    const unboundValue = api.getValue()
    api.setValue('09:30')
    return { initial, modelAfterInput, rebound, unboundValue }
  },
  timePickerInitialFocusApi: () => {
    const api = timePickerApi.value!
    const initialFocus = new Date(2026, 3, 15, 13, 45)
    api.setInitialFocusedDateValue(initialFocus)
    const result = {
      initialFocusedDateValue: api.getInitialFocusedDateValue() && [api.getInitialFocusedDateValue()!.getHours(), api.getInitialFocusedDateValue()!.getMinutes()],
      value: api.getValue(),
    }
    api.setInitialFocusedDateValue(null)
    return result
  },
  timePickerLocaleApi: async () => {
    const api = timePickerApi.value!
    api.setDisplayFormat(null).setLocaleId('de-DE')
    // The package loads each language's CLDR data as its own chunk, on first use.
    await waitForUi5LocaleChunks()
    const result = { localeId: api.getLocaleId(), value: api.getValue(), formattedValue: api.getFormFormattedValue() }
    api.setLocaleId('en-US').setDisplayFormat('HH:mm')
    return result
  },
  timePickerLiveChangeApi: () => {
    const api = timePickerApi.value!
    const receiver = { context: '' }
    const lifecycle: string[] = []
    let observed: Record<string, unknown> = {}
    const handler = function (this: typeof receiver, event: Ui5TimePickerManagedEvent, data?: unknown) {
      this.context = 'listener'
      observed = { value: event.getParameter('value'), previousValue: event.getParameter('previousValue'), data, target: event.getSource() === event.target }
    }
    api.attachLiveChange({ source: 'package' }, handler, receiver)
    api.fireLiveChange({ value: '10:00', previousValue: api.getValue() })
    api.detachLiveChange(handler, receiver)
    api.attachAfterValueHelpOpen(event => lifecycle.push(event.getId()))
    api.attachAfterValueHelpClose(event => lifecycle.push(event.getId()))
    api.fireAfterValueHelpOpen()
    api.fireAfterValueHelpClose()
    return { receiver: receiver.context, observed, lifecycle }
  },
  datePickerMetadataName: datePickerApi.value?.getMetadata().getName(),
  datePickerInheritedHelpers: () => {
    const api = datePickerApi.value!
    const inherited = api.getInterface()
    api.allowTextSelection(false)
    const selection = new Event('selectstart', { bubbles: true, cancelable: true })
    api.getDomRef()?.dispatchEvent(selection)
    api.allowTextSelection(true)
    return { id: inherited.getId(), focusable: api.isFocusable(), originInfo: api.getOriginInfo('value'), selectionPrevented: selection.defaultPrevented, preferResult: api.setPreferUserInteraction(true) }
  },
  datePickerManagedObjectMethods: async () => {
    const api = datePickerApi.value!
    const receiver = { clicks: 0, before: 0, after: 0 }
    const click = function () { this.clicks++ }
    const delegate = {
      onBeforeRendering() { receiver.before++ },
      onAfterRendering() { receiver.after++ },
    }
    api.applySettings({ required: true, placeholder: 'Managed settings' })
    api.attachBrowserEvent('click', click, receiver).addEventDelegate(delegate)
    api.getDomRef()?.dispatchEvent(new Event('click', { bubbles: true }))
    await nextTick()
    const result = { placeholder: api.prop('placeholder'), required: api.prop('required'), unknown: api.prop('unknown'), ...receiver }
    api.detachBrowserEvent('click', click, receiver).removeEventDelegate(delegate)
    api.setRequired(false).setPlaceholder('')
    return result
  },
  datePickerModelContextApi: () => {
    const api = datePickerApi.value!
    const model = {
      name: 'consumer model',
      bindContext: (path, _parameters, parent) => {
        const context = { getPath: () => path.startsWith('/') ? path : (parent?.getPath() || '') + '/' + path, getObject: key => key === 'id' ? 7 : { id: 7 } }
        return { getBoundContext: () => context, attachChange: () => undefined, detachChange: () => undefined, destroy: () => undefined }
      },
    }
    const context = { getPath: () => '/consumer/0' }
    api.setModel(model, 'consumer').setBindingContext(context, 'consumer')
    api.bindContext({ path: 'items/0', model: 'consumer' })
    const result = { model: api.getModel('consumer')?.name, hasModel: api.hasModel('consumer'), ownModels: [...api.getOwnModels().keys()], path: api.getBindingContext('consumer')?.getPath(), bindingPath: api.getElementBinding('consumer')?.getBoundContext?.()?.getPath(), objectId: api.getObjectBinding('consumer')?.getBoundContext?.()?.getObject?.('id') }
    api.unbindElement('consumer')
    api.setModel(undefined, 'consumer').setBindingContext(undefined, 'consumer')
    return result
  },
  datePickerPropertyBindingApi: () => {
    const api = datePickerApi.value!
    const state = { required: true }
    const model = {
      getProperty: path => state[path.slice(1)],
      setProperty: (path, value) => { state[path.slice(1)] = value },
      bindProperty: path => ({
        getPath: () => path,
        getValue: () => state[path.slice(1)],
        setValue: value => { state[path.slice(1)] = value },
        getBindingMode: () => 'TwoWay',
      }),
    }
    api.setModel(model, 'consumer-properties')
    api.bindProperty('required', { path: '/required', model: 'consumer-properties' })
    const initial = api.getRequired()
    const bindingPath = api.getBinding('required')?.getPath?.()
    api.setRequired(false)
    const updated = state.required
    const bound = api.isBound('required')
    api.unbindProperty('required')
    api.setModel(undefined, 'consumer-properties')
    return { initial, bindingPath, updated, bound, unbound: api.isBound('required') }
  },
  datePickerHideInput: datePickerApi.value?.getHideInput(),
  datePickerShowFooter: datePickerApi.value?.getShowFooter(),
  datePickerShowToday: datePickerApi.value?.getShowCurrentDateButton(),
  datePickerTooltipAndStyleApi: () => {
    const api = datePickerApi.value!
    const initial = { tooltip: api.getTooltip_Text(), fieldHelp: api.getFieldHelpDisplay() }
    api.setTooltip('Updated consumer date help').addStyleClass('consumer-datepicker-class')
    const updated = { tooltip: api.getTooltip_AsString(), hasClass: api.hasStyleClass('consumer-datepicker-class') }
    api.removeStyleClass('consumer-datepicker-class')
    return { initial, updated, removed: !api.hasStyleClass('consumer-datepicker-class') }
  },
  datePickerCustomDataApi: async () => {
    const api = datePickerApi.value!
    const initial = api.data()
    api.data('consumer-live', 'live-value', true)
    await nextTick()
    const live = { value: api.data('consumer-live'), attribute: document.querySelector('#consumer-smoke-date-picker')?.getAttribute('data-consumer-live') }
    const liveItem = api.getCustomData().find(item => item.getKey() === 'consumer-live')
    const removed = liveItem && api.removeCustomData(liveItem.getId())
    return { initial, live, removed: removed?.getValue(), remaining: api.getCustomData().length }
  },
  datePickerManagedAggregations: () => {
    const api = datePickerApi.value!
    const createChild = id => {
      let parent = null
      let aggregationName = null
      return {
        getId: () => id,
        getParent: () => parent,
        getParentAggregationName: () => aggregationName,
        setParent: (value, aggregation) => { parent = value; aggregationName = aggregation ?? null },
        destroy: () => { parent = null },
      }
    }
    const layout = createChild('consumer-layout')
    const dependent = createChild('consumer-dependent')
    const dragConfig = createChild('consumer-drag-config')
    api.setLayoutData(layout).addDependent(dependent).addDragDropConfig(dragConfig)
    const result = {
      parent: api.getParent(),
      isA: api.isA(['sap.m.DatePicker', 'sap.m.InputBase']),
      layout: api.getLayoutData()?.getId(),
      dependent: api.getDependents()[0]?.getId(),
      dragConfig: api.getDragDropConfig()[0]?.getId(),
      aggregated: api.findAggregatedObjects().map(child => child.getId()),
      ownership: [layout, dependent, dragConfig].map(child => child.getParentAggregationName()),
    }
    api.destroyLayoutData().destroyDependents().destroyDragDropConfig()
    return result
  },
  datePickerBusyApi: () => {
    const api = datePickerApi.value!
    api.setBusyIndicatorDelay(0).setBusyIndicatorSize('Large').setBlocked(true)
    const blocked = api.getBlocked()
    api.setBlocked(false).setBusy(true)
    const busy = api.getBusy() && api.isBusy()
    return { blocked, busy, delay: api.getBusyIndicatorDelay(), size: api.getBusyIndicatorSize() }
  },
  datePickerSetBusy: value => datePickerApi.value?.setBusy(value).getBusy(),
  datePickerCalendarWeekNumbering: datePickerApi.value?.getCalendarWeekNumbering(),
  datePickerSecondaryCalendarType: datePickerApi.value?.getSecondaryCalendarType(),
  datePickerNavigateEvent: () => datePickerNavigateEvent.value,
  datePickerAfterOpenCount: () => datePickerAfterOpenCount.value,
  datePickerAfterCloseCount: () => datePickerAfterCloseCount.value,
  datePickerEventProviderApi: () => {
    const api = datePickerApi.value!
    const listener = { name: 'consumer listener' }
    const received = []
    const handler = function (event, data) {
      received.push({ context: this.name, data, type: event.type, value: event.getParameter('value'), sourceId: event.getSource().getMetadata().getName() })
    }
    api.attachEventOnce('consumerProbe', { source: 'package' }, handler, listener)
    api.fireEvent('consumerProbe', { value: 'first' })
    api.fireEvent('consumerProbe', { value: 'second' })
    return received
  },
  datePickerSpecialDateCount: datePickerApi.value?.getSpecialDates().length,
  datePickerOpenBy: opener => datePickerApi.value?.openBy(opener),
  datePickerSetHideInput: value => datePickerApi.value?.setHideInput(value).getHideInput(),
  datePickerSetShowFooter: value => datePickerApi.value?.setShowFooter(value).getShowFooter(),
  datePickerSetToday: value => datePickerApi.value?.setCurrentDateButton(value).getShowCurrentDateButton(),
  datePickerSetCalendarWeekNumbering: value => datePickerApi.value?.setCalendarWeekNumbering(value).getCalendarWeekNumbering(),
  datePickerGetDisplayFormatType: () => datePickerApi.value?.getDisplayFormatType(),
  datePickerSetDisplayFormatType: value => datePickerApi.value?.setDisplayFormatType(value).getDisplayFormatType(),
  datePickerSetSecondaryCalendarType: value => datePickerApi.value?.setSecondaryCalendarType(value).getSecondaryCalendarType(),
  datePickerSetMinDate: value => datePickerApi.value?.setMinDate(value).getMinDate()?.getDate(),
  datePickerSetMaxDate: value => datePickerApi.value?.setMaxDate(value).getMaxDate()?.getDate(),
  datePickerGetInitialFocusedDateValue: () => datePickerApi.value?.getInitialFocusedDateValue()?.getDate() ?? null,
  datePickerSetInitialFocusedDateValue: value => datePickerApi.value?.setInitialFocusedDateValue(value).getInitialFocusedDateValue()?.getDate(),
  datePickerGetFormFormattedValue: () => datePickerApi.value?.getFormFormattedValue(),
  datePickerFormContract: () => [datePickerApi.value?.getFormValueProperty(), datePickerApi.value?.getFormObservingProperties(), datePickerApi.value?.getFormRenderAsControl()],
  datePickerGetDisplayFormat: () => datePickerApi.value?.getDisplayFormat(),
  datePickerSetDisplayFormat: value => datePickerApi.value?.setDisplayFormat(value).getDisplayFormat(),
  datePickerGetValueFormat: () => datePickerApi.value?.getValueFormat(),
  datePickerSetValueFormat: value => datePickerApi.value?.setValueFormat(value).getValueFormat(),
  datePickerGetDateValue: () => datePickerApi.value?.getDateValue()?.getDate() ?? null,
  datePickerSetDateValue: value => datePickerApi.value?.setDateValue(value).getDateValue()?.getDate() ?? null,
  datePickerGetValue: () => datePickerApi.value?.getValue(),
  datePickerSetValue: value => datePickerApi.value?.setValue(value).getValue(),
  datePickerSetWidth: value => datePickerApi.value?.setWidth(value).getWidth(),
  datePickerIsValidValue: () => datePickerApi.value?.isValidValue(),
  datePickerGetLegend: () => datePickerApi.value?.getLegend(),
  datePickerSetLegend: value => datePickerApi.value?.setLegend(value).getLegend(),
  datePickerAriaAssociations: () => {
    const api = datePickerApi.value!
    api.addAriaLabelledBy('consumer-date-label').addAriaDescribedBy({ getId: () => 'consumer-date-help' })
    const result = { labelledBy: api.getAriaLabelledBy(), describedBy: api.getAriaDescribedBy() }
    api.removeAllAriaLabelledBy()
    api.removeAllAriaDescribedBy()
    return result
  },
  datePickerFieldGroups: () => {
    const api = datePickerApi.value!
    api.setFieldGroupIds(['consumer-date-group', 'consumer-shipping-group'])
    api.triggerValidateFieldGroup(['consumer-date-group'])
    return { ids: api.getFieldGroupIds(), matches: api.checkFieldGroupIds('consumer-date-group,consumer-shipping-group') }
  },
  datePickerVisibility: async () => {
    const api = datePickerApi.value!
    const hidden = api.setVisible(false).getVisible()
    await nextTick()
    const placeholder = document.getElementById('sap-ui-invisible-consumer-smoke-date-picker')?.classList.contains('sapUiHiddenPlaceholder')
    const shown = api.setVisible(true).getVisible()
    await nextTick()
    return { hidden, placeholder, shown }
  },
  datePickerElementApi: () => {
    const api = datePickerApi.value!
    return {
      id: api.getId(),
      domId: api.getDomRef()?.id,
      inputId: api.getDomRef('inner')?.id,
      focusId: api.getFocusDomRef()?.id,
      labelId: api.getIdForLabel(),
      labelable: api.hasLabelableHTMLElement(),
    }
  },
  datePickerInputBaseProperties: async () => {
    const api = datePickerApi.value!
    api.setEnabled(false).setEditable(false).setRequired(true).setName('consumer-delivery-date').setPlaceholder('Delivery date')
    await nextTick()
    const disabledState = { enabled: api.getEnabled(), editable: api.getEditable(), required: api.getRequired(), name: api.getName(), placeholder: api.getPlaceholder(), disabled: api.getFocusDomRef()?.disabled, readonly: api.getFocusDomRef()?.readOnly, nativeName: api.getFocusDomRef()?.name, nativePlaceholder: api.getFocusDomRef()?.placeholder }
    api.setEnabled(true).setEditable(true).setRequired(false).setName('consumer-date').setPlaceholder('Choose date')
    await nextTick()
    return disabledState
  },
  datePickerValueStateProperties: async () => {
    const api = datePickerApi.value!
    api.setValueState('Error').setValueStateText('Enter a valid date').setTextAlign('Center').setTextDirection('LTR')
    await nextTick()
    const input = api.getFocusDomRef()!
    const errorState = {
      showValueStateMessage: api.getShowValueStateMessage(),
      valueState: api.getValueState(),
      valueStateText: api.getValueStateText(),
      textAlign: api.getTextAlign(),
      textDirection: api.getTextDirection(),
      rootHasState: api.getDomRef()?.classList.contains('sapMInputBaseState'),
      wrapperHasError: api.getDomRef()?.querySelector('.sapMInputBaseContentWrapper')?.classList.contains('sapMInputBaseContentWrapperError'),
      invalid: input.getAttribute('aria-invalid'),
      errorMessage: input.getAttribute('aria-errormessage'),
      textAlignStyle: input.style.textAlign,
    }
    api.setShowValueStateMessage(false)
    const messageDisabled = !api.getShowValueStateMessage()
    api.setShowValueStateMessage(true).setValueState('None').setValueStateText(null).setTextAlign('Initial').setTextDirection('Inherit')
    await nextTick()
    return { ...errorState, messageDisabled }
  },
  datePickerSpecialDateRoundTrip: () => {
    const range = { startDate: new Date(2026, 3, 18), type: 'Type04' as const }
    const inserted = { startDate: new Date(2026, 3, 19), type: 'Type05' as const }
    const api = datePickerApi.value!
    api.addSpecialDate(range).insertSpecialDate(inserted, 0)
    const result = { index: api.indexOfSpecialDate(range), count: api.getSpecialDates().length, removedType: api.removeSpecialDate(range)?.type, remaining: api.removeAllSpecialDates().length }
    return result
  },
  dateTimePickerMetadataName: dateTimePickerApi.value?.getMetadata().getName(),
  calendarMetadataName: calendarApi.value?.getMetadata().getName(),
  calendarDragDropConfig: () => calendarApi.value?.getDragDropConfig()[0] === calendarDragDropConfig,
  calendarTraversal: () => ({ elements: calendarApi.value?.findElements().map(element => element.getId()), fieldGroup: calendarApi.value?.getControlsByFieldGroupId('consumer-calendar-form').map(control => control.getId()) }),
  calendarModelContext: () => ({ model: calendarApi.value?.getModel('consumer') === calendarConsumerModel, ownModel: calendarApi.value?.getOwnModels().get('consumer') === calendarConsumerModel, contextPath: calendarApi.value?.getBindingContextPath('consumer') }),
  calendarObjectBinding: () => ({ path: calendarApi.value?.getObjectBinding('consumer')?.getPath?.(), title: (calendarApi.value?.getObjectBinding('consumer')?.getObject?.() as { title?: string } | undefined)?.title }),
  calendarPropertyBinding: () => { calendarApi.value?.setMonths(4); return { months: calendarApi.value?.getMonths(), modelMonths: calendarConsumerModel.getProperty('/calendar/months'), bound: calendarApi.value?.isBound('months'), hasBinding: Boolean(calendarApi.value?.getBinding('months')) } },
  calendarAggregationBinding: () => ({ length: calendarApi.value?.getDisabledDates().length, path: calendarApi.value?.getBinding('disabledDates')?.getPath?.(), bound: calendarApi.value?.isBound('disabledDates') }),
  calendarBrowserEvent: () => {
    document.querySelector('#consumer-smoke-calendar')?.dispatchEvent(new Event('consumer-calendar-event'))
    return calendarEventContext.calls
  },
  calendarEventDelegateAfterRender: calendarDelegateContext.afterRender,
  calendarIsDestroyed: calendarApi.value?.isDestroyed(),
  calendarDestroy: () => {
    const root = document.querySelector('#consumer-smoke-calendar')
    const result = calendarApi.value?.destroy()
    return { result, destroyed: calendarApi.value?.isDestroyed(), domRef: calendarApi.value?.getDomRef(), connected: root?.isConnected }
  },
  calendarIdForLabel: calendarApi.value?.getIdForLabel(),
  calendarInterfaceId: calendarApi.value?.getInterface().getId(),
  calendarToString: calendarApi.value?.toString(),
  calendarAllowTextSelection: value => calendarApi.value?.allowTextSelection(value).getIdForLabel(),
  calendarIsFocusable: calendarApi.value?.isFocusable(),
  calendarFocusTarget: calendarApi.value?.getFocusDomRef()?.getAttribute('data-date'),
  calendarBusy: calendarApi.value?.getBusy(),
  calendarSetBusy: value => calendarApi.value?.setBusy(value).getBusy(),
  calendarSetBusyDelay: value => calendarApi.value?.setBusyIndicatorDelay(value).getBusyIndicatorDelay(),
  calendarSetBusySize: value => calendarApi.value?.setBusyIndicatorSize(value).getBusyIndicatorSize(),
  calendarSetBlocked: value => calendarApi.value?.setBlocked(value).getBlocked(),
  calendarData: () => calendarApi.value?.data(),
  calendarDataSet: () => calendarApi.value?.data('consumer-written', 'from-package', true),
  calendarDataRead: () => calendarApi.value?.data('consumer-written'),
  calendarCustomDataCount: () => calendarApi.value?.getCustomData().length,
  calendarCustomDataIsA: new Ui5CustomData().isA('sap.ui.core.CustomData'),
  calendarCustomDataMetadataName: ui5CustomDataMetadata.getName(),
  calendarLayoutDataSet: () => {
    const value = { parent: null, getParent() { return this.parent }, setParent(parent) { this.parent = parent; return this } }
    calendarApi.value?.setLayoutData(value)
    return calendarApi.value?.getLayoutData() === value
  },
  calendarLayoutDataDestroy: () => {
    calendarApi.value?.destroyLayoutData()
    return calendarApi.value?.getLayoutData() === null
  },
  calendarDependentLifecycle: () => {
    const value = { parent: null, getParent() { return this.parent }, setParent(parent) { this.parent = parent; return this }, destroy() { this.destroyed = true } }
    calendarApi.value?.addDependent(value)
    const parentAssigned = calendarApi.value?.getDependents().includes(value) && value.parent?.getId() === calendarApi.value?.getId()
    calendarApi.value?.destroyDependents()
    return Boolean(parentAssigned && value.destroyed && calendarApi.value?.getDependents().length === 0)
  },
  calendarVisible: calendarApi.value?.getVisible(),
  calendarSetVisible: value => calendarApi.value?.setVisible(value).getVisible(),
  calendarFieldGroupIds: calendarApi.value?.getFieldGroupIds(),
  calendarSetFieldGroupIds: value => calendarApi.value?.setFieldGroupIds(value).getFieldGroupIds(),
  calendarTooltip: calendarApi.value?.getTooltip_AsString(),
  calendarSetTooltip: value => calendarApi.value?.setTooltip(value).getTooltip_AsString(),
  calendarAddStyleClass: () => calendarApi.value?.addStyleClass('consumer-calendar-custom').hasStyleClass('consumer-calendar-custom'),
  calendarFireSelect: () => calendarApi.value?.fireSelect().getId(),
  calendarFireCancel: () => calendarApi.value?.fireCancel().getId(),
  calendarFireStartDateChange: () => calendarApi.value?.fireStartDateChange().getId(),
  calendarFireWeekNumberSelect: () => calendarApi.value?.fireWeekNumberSelect({ weekNumber: 15, weekDays: { startDate: new Date(2026, 3, 5), endDate: new Date(2026, 3, 11) } }),
  calendarEventProvider: () => {
    const data = { source: 'built consumer' }
    let received
    const handler = (event, eventData) => received = [event.getId(), event.getParameter('value'), eventData]
    calendarApi.value?.attachEventOnce('consumer-custom', data, handler)
    const chainable = calendarApi.value?.fireEvent('consumer-custom', { value: 9 })?.getId() === calendarApi.value?.getId()
    calendarApi.value?.fireEvent('consumer-custom', { value: 10 })
    return { chainable, received }
  },
  calendarFormatError: () => {
    let message
    const handler = event => message = event.getParameter('message')
    calendarApi.value?.attachFormatError(handler).fireFormatError({ message: 'consumer format error' })
    calendarApi.value?.detachFormatError(handler)
    return message
  },
  calendarCheckFieldGroupIds: () => calendarApi.value?.checkFieldGroupIds('consumer-calendar-form'),
  calendarFireValidateFieldGroup: () => calendarApi.value?.fireValidateFieldGroup({ fieldGroupIds: ['consumer-calendar-form'] }).getId(),
  calendarExportMetadataName: ui5CalendarMetadata.getName(),
  calendarDateRangeMetadataName: ui5DateRangeMetadata.getName(),
  calendarDateRangeApi: () => {
    const range = new Ui5DateRange({ id: 'consumer-calendar-week-days', startDate: new Date(2026, 3, 12) })
    const endDate = new Date(2026, 3, 18)
    return {
      metadataName: range.getMetadata().getName(),
      id: range.getId(),
      chainable: range.setEndDate(endDate) === range,
      startDate: range.getStartDate(),
      endDate: range.getEndDate(),
    }
  },
  calendarLegendMetadataName: calendarLegendApi.value?.getMetadata().getName(),
  calendarLegendExportMetadataName: ui5CalendarLegendMetadata.getName(),
  calendarLegendItemCount: calendarLegendApi.value?.getItems().length,
  calendarLegendFocusFilter: () => {
    calendarLegendApi.value?.focusItem(4)
    return calendarLegendApi.value?.getActiveFilter()
  },
  calendarAriaLabelledBy: calendarApi.value?.getAriaLabelledBy(),
  calendarAriaLabelledByDom: document.querySelector('#consumer-smoke-calendar')?.getAttribute('aria-labelledby'),
  calendarStartDate: (() => {
    const date = calendarApi.value?.getStartDate()
    return date ? [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-') : ''
  })(),
  calendarSetWidth: () => calendarApi.value?.setWidth('36rem').getWidth(),
  calendarSetNonWorkingDays: () => calendarApi.value?.setNonWorkingDays([1]).getNonWorkingDays(),
  calendarSetPrimaryCalendarType: () => calendarApi.value?.setPrimaryCalendarType('Islamic').getPrimaryCalendarType(),
  calendarSetSecondaryCalendarType: () => calendarApi.value?.setSecondaryCalendarType('Persian').getSecondaryCalendarType(),
  planningCalendarMetadataName: planningCalendarApi.value?.getMetadata().getName(),
  planningCalendarExportMetadataName: ui5PlanningCalendarMetadata.getName(),
  planningCalendarViewKey: planningCalendarApi.value?.getViewKey(),
  planningCalendarRowCount: planningCalendarApi.value?.getRows().length,
  // The row header is a StandardListItem (PlanningCalendarRowHeader): its title renders as sapMSLITitleOnly.
  planningCalendarRenderedTitle: document.querySelector('#consumer-team-Head .sapMSLITitleOnly')?.textContent?.trim(),
  singlePlanningCalendarMetadataName: singlePlanningCalendarApi.value?.getMetadata().getName(),
  singlePlanningCalendarExportMetadataName: ui5SinglePlanningCalendarMetadata.getName(),
  singlePlanningCalendarTitle: singlePlanningCalendarApi.value?.getTitle(),
  singlePlanningCalendarAppointmentCount: singlePlanningCalendarApi.value?.getAppointments().length,
  // The title sits in the PlanningCalendarHeader (<id>-Header-Title), as in SAPUI5.
  singlePlanningCalendarRenderedTitle: document.querySelector('#consumer-smoke-single-planning-calendar-Header-Title')?.textContent?.trim(),
  singlePlanningCalendarColumnCount: document.querySelectorAll('#consumer-smoke-single-planning-calendar .sapMSinglePCColumn').length,
  singlePlanningCalendarHourCellCount: document.querySelectorAll('#consumer-smoke-single-planning-calendar .sapMSinglePCRow').length,
  singlePlanningCalendarFullDay: singlePlanningCalendarApi.value?.getFullDay(),
  dateTimePickerValue: dateTimePickerApi.value?.getValue(),
  dateTimePickerExported: ui5DateTimePickerMetadata.getName() === 'sap.m.DateTimePicker',
  dateRangeSelectionMetadataName: dateRangeSelectionApi.value?.getMetadata().getName(),
  dateRangeSelectionStart: dateRangeSelectionApi.value?.getStartDate(),
  dateRangeSelectionEnd: dateRangeSelectionApi.value?.getEndDate(),
  dateRangeSelectionExported: ui5DateRangeSelectionMetadata.getName() === 'sap.m.DateRangeSelection',
  multiComboBoxMetadataName: multiComboBoxApi.value?.getMetadata().getName(),
  multiComboBoxSelectedKeys: multiComboBoxApi.value?.getSelectedKeys(),
  multiComboBoxExported: ui5MultiComboBoxMetadata.getName() === 'sap.m.MultiComboBox',
  timePickerValue: timePickerApi.value?.getValue(),
  timePickerExported: ui5TimePickerMetadata.getName() === 'sap.m.TimePicker',
  timePickerSlidersMetadataName: timePickerSlidersApi.value?.getMetadata().getName(),
  timePickerSlidersValue: timePickerSlidersApi.value?.getValue(),
  timePickerSlidersExported: ui5TimePickerSlidersMetadata.getName() === 'sap.m.TimePickerSliders',
  busyIndicatorMetadataName: busyIndicatorApi.value?.getMetadata().getName(),
  busyIndicatorText: busyIndicatorApi.value?.getText(),
  labelMetadataName: () => labelApi.value?.getMetadata().getName(),
  labelGetText: () => labelApi.value?.getText(),
  labelSetText: value => labelApi.value?.setText(value).getText(),
  labelAccessibilityInfo: () => labelApi.value?.getAccessibilityInfo(),
  labelTooltip: () => labelApi.value?.getTooltip_AsString(),
  labelSetTooltip: value => labelApi.value?.setTooltip(value).getTooltip_AsString(),
  labelSetVisible: value => labelApi.value?.setVisible(value).getVisible(),
  textMetadataName: () => textApi.value?.getMetadata().getName(),
  textGetText: () => textApi.value?.getText(),
  textSetProperty: value => textApi.value?.setProperty('text', value).getProperty('text'),
  textAccessibilityInfo: () => textApi.value?.getAccessibilityInfo(),
  textTooltip: () => textApi.value?.getTooltip_AsString(),
  textSetTooltip: value => textApi.value?.setTooltip(value).getTooltip_AsString(),
  textSetVisible: value => textApi.value?.setVisible(value).getVisible(),
  busyIndicatorSize: busyIndicatorApi.value?.getSize(),
  busyIndicatorAccessibilityDescription: busyIndicatorApi.value?.getAccessibilityInfo().description,
  splitContainerMetadataName: splitContainerApi.value?.getMetadata().getName() === ui5SplitContainerMetadata.getName() ? ui5SplitContainerMetadata.getName() : '',
  splitContainerInitialMode,
  splitContainerModeAfterSet: splitContainerApi.value?.getMode(),
  splitContainerMasterPageCount: splitContainerApi.value?.getMasterPages().length,
  splitContainerDetailPageCount: splitContainerApi.value?.getDetailPages().length,
  draftIndicatorMetadataName: draftIndicatorApi.value?.getMetadata().getName(),
  draftIndicatorState: draftIndicatorApi.value?.getState(),
  draftIndicatorMinDisplayTime: draftIndicatorApi.value?.getMinDisplayTime(),
  draftIndicatorSetMinDisplayTime: value => {
    const api = draftIndicatorApi.value
    if (!api)
      return null
    api.setMinDisplayTime(value)
    return api.getMinDisplayTime()
  },
  draftIndicatorLabelText: draftIndicatorApi.value?.getAggregation('_label')?.getText(),
  toggleButtonMetadataName: toggleButtonApi.value?.getMetadata().getName(),
  toggleButtonToolbarInteractive: toggleButtonApi.value?._getToolbarInteractive(),
  switchGetVisible: () => switchApi.value?.getVisible(),
  switchSetVisible: value => switchApi.value?.setVisible(value).getVisible(),
  switchManagedPropertyState: () => switchApi.value?.getProperty('state'),
  switchTooltipAggregation: () => switchApi.value?.getAggregation('tooltip'),
  switchTooltipPropertyRejected: () => {
    try {
      ;(switchApi.value?.getProperty as (name: string) => unknown)('tooltip')
      return false
    }
    catch {
      return true
    }
  },
  switchIsControl: () => switchApi.value?.isA('sap.ui.core.Control'),
  switchParent: () => switchApi.value?.getParent(),
  switchCustomData: () => ({ value: switchApi.value?.data('consumer-marker'), domValue: switchApi.value?.getDomRef()?.getAttribute('data-consumer-marker') }),
  switchWriteCustomData: async () => {
    switchApi.value?.data('consumer-written', 'ok', true)
    await nextTick()
    return switchApi.value?.getDomRef()?.getAttribute('data-consumer-written')
  },
  switchAddStyleClass: () => switchApi.value?.addStyleClass('consumer-switch-override').hasStyleClass('consumer-switch-override'),
  switchAddAssociation: () => switchApi.value?.addAriaLabelledBy('consumer-second-label').getAriaLabelledBy(),
  switchRemoveAssociation: () => switchApi.value?.removeAriaLabelledBy('consumer-second-label'),
  switchRemoveAllAssociations: () => switchApi.value?.removeAllAriaLabelledBy(),
  switchGetFieldGroupIds: () => switchApi.value?.getFieldGroupIds(),
  switchCheckFieldGroupIds: ids => switchApi.value?.checkFieldGroupIds(ids),
  switchFireValidateFieldGroup: (ids) => {
    switchApi.value?.fireValidateFieldGroup({ fieldGroupIds: ids })
    return switchFieldGroupEvent.value
  },
  switchAttachValidateFieldGroup: () => switchApi.value?.attachValidateFieldGroup(event => { switchFieldGroupApiEvent.value = event }),
  switchTriggerValidateFieldGroup: ids => {
    switchApi.value?.triggerValidateFieldGroup(ids)
    return switchFieldGroupApiEvent.value
  },
  switchAttachChange: () => switchApi.value?.attachChange(event => { switchChangeEvent.value = event }),
  switchFireChange: state => {
    switchApi.value?.fireChange({ state })
    return switchChangeEvent.value
  },
  progressIndicatorMetadataName: progressIndicatorApi.value?.getMetadata().getName(),
  progressIndicatorTooltip: progressIndicatorApi.value?.getTooltip_AsString(),
  progressIndicatorLabelledBy: progressIndicatorApi.value?.getAriaLabelledBy().join(','),
  progressIndicatorLayoutDataWidth: progressIndicatorApi.value?.getLayoutData()?.minWidth,
  titleMetadataName: titleApi.value?.getMetadata().getName(),
  titleTooltipText: titleApi.value?.getTooltip_Text(),
  titleLayoutDataShrinkable: titleApi.value?.getLayoutData()?.shrinkable,
  pullToRefreshMetadataName: pullToRefreshApi.value?.getMetadata().getName() === ui5PullToRefreshMetadata.getName() ? ui5PullToRefreshMetadata.getName() : '',
  pullToRefreshTooltip: pullToRefreshApi.value?.getTooltip_AsString(),
  pullToRefreshTooltipText: pullToRefreshApi.value?.getTooltip_Text(),
  pullToRefreshTooltipAggregation: pullToRefreshApi.value?.getAggregation('tooltip'),
  pullToRefreshData: pullToRefreshApi.value?.data(),
  pullToRefreshCustomDataAggregation: pullToRefreshApi.value?.getAggregation('customData').length,
  pullToRefreshFieldGroupIds: pullToRefreshApi.value?.getFieldGroupIds(),
  pullToRefreshEventSource: pullToRefreshEventSource.value,
  pullToRefreshGenericEventCalls: pullToRefreshGenericEventCalls.value,
  pullToRefreshManagedEventCalls: pullToRefreshManagedEventCalls.value,
  pullToRefreshBrowserEventCalls: pullToRefreshBrowserEventCalls.value,
  pullToRefreshDelegateCalls: pullToRefreshDelegateCalls.value,
  pullToRefreshSelectStartPrevented: pullToRefreshSelectStartPrevented.value,
  pullToRefreshFocusable: pullToRefreshApi.value?.isFocusable(),
  wheelSliderMetadataName: () => wheelSliderApi.value?.getMetadata().getName(),
  wheelSliderSelectedIndex: () => wheelSliderApi.value?.getSelectedItemIndex(),
  customListItemMetadataName: () => customListItemApi.value?.getMetadata().getName() === ui5CustomListItemMetadata.getName() ? ui5CustomListItemMetadata.getName() : '',
  customListItemContentAnnouncement: () => customListItemApi.value?.getContentAnnouncement(),
  customTreeItemMetadataName: () => customTreeItemApi.value?.getMetadata().getName() === ui5CustomTreeItemMetadata.getName() ? ui5CustomTreeItemMetadata.getName() : '',
  customTreeItemContentAnnouncement: () => customTreeItemApi.value?.getContentAnnouncement(),
  facetFilterListMetadataName: () => facetFilterListApi.value?.getMetadata().getName(),
  facetFilterMetadataName: () => facetFilterApi.value?.getMetadata().getName(),
  facetFilterListMode: () => facetFilterListApi.value?.getMode(),
  facetFilterItemKey: () => facetFilterItemApi.value?.getKey(),
  facetFilterItemCount: () => facetFilterItemApi.value?.getCount(),
  wizardStepMetadataName: () => wizardStepApi.value?.getMetadata().getName(),
  wizardStepTitleLevel: () => wizardStepApi.value?.getTitleLevel(),
  wizardStepModelApi: () => {
    const model = {}
    wizardStepApi.value?.setModel(model)
    return wizardStepApi.value?.hasModel() === true && wizardStepApi.value?.getModel() === model && wizardStepApi.value?.getOwnModels().get('') === model
  },
  wizardStepBindingContextApi: () => {
    const context = { getPath: () => '/wizard-step' }
    wizardStepApi.value?.setBindingContext(context)
    return wizardStepApi.value?.getBindingContext() === context
  },
  wizardStepCustomDataApi: async () => {
    wizardStepApi.value?.data('package-smoke', 'ok', true)
    await nextTick()
    return {
      count: wizardStepApi.value?.getAggregation('customData').length,
      attribute: wizardStepApi.value?.getDomRef()?.getAttribute('data-package-smoke'),
    }
  },
  wizardStepDependentApi: () => {
    const dependent = {
      parent: null as unknown,
      getId: () => 'package-dependent',
      getParent() { return this.parent },
      setParent(parent: unknown) { this.parent = parent; return this },
    }
    wizardStepApi.value?.addDependent(dependent)
    const result = wizardStepApi.value?.getAggregation('dependents')[0]?.getId() === 'package-dependent'
      && wizardStepApi.value?.getAggregation('dependents')[0]?.getParent()?.getId() === 'consumer-smoke-wizard-step'
    wizardStepApi.value?.removeDependent(dependent)
    wizardStepApi.value?.addDragDropConfig(dependent)
    const dragDropConfig = wizardStepApi.value?.getAggregation('dragDropConfig')[0]?.getId() === 'package-dependent'
    wizardStepApi.value?.removeDragDropConfig(dependent)
    return result && dragDropConfig
  },
  imageContentTooltipAsString: () => imageContentApi.value?.getTooltip_AsString(),
  imageContentTooltipText: () => imageContentApi.value?.getTooltip_Text(),
  imageContentTooltipBase: () => imageContentApi.value?.getTooltip()?.getText?.(),
  setImageContentTooltipControl: () => imageContentApi.value?.setAggregation('tooltip', { getText: () => 'Package tooltip control' }),
  linkTooltipAsString: () => linkApi.value?.getTooltip_AsString(),
  linkTooltipText: () => linkApi.value?.getTooltip_Text(),
  linkTooltipBase: () => linkApi.value?.getTooltip()?.getText?.(),
  removeLinkTooltip: () => linkApi.value?.removeAggregation('tooltip')?.getText?.(),
  linkAccessKeysFocusTarget: () => linkApi.value?.getAccessKeysFocusTarget(),
  setLinkTooltipControl: () => linkApi.value?.setAggregation('tooltip', { getText: () => 'Consumer Link help' }),
  linkSetVisible: value => linkApi.value?.setVisible(value).getVisible(),
  treeSelectedContextPaths: () => treeApi.value?.getSelectedContextPaths().join(','),
  treeIncludeItemInSelection: () => treeApi.value?.getIncludeItemInSelection(),
  feedListItemMetadataName: () => feedListItemApi.value?.getMetadata().getName() === ui5FeedListItemMetadata.getName() ? ui5FeedListItemMetadata.getName() : '',
  feedListItemActionMetadataName: () => feedListItemActionApi.value?.getMetadata().getName() === ui5FeedListItemActionMetadata.getName() ? ui5FeedListItemActionMetadata.getName() : '',
  dataStateIndicatorType: dataStateIndicator.type,
  dataStateIndicatorMessage: dataStateIndicator.manualMessage.value?.text,
  dataStateIndicatorMessageType: dataStateIndicator.manualMessage.value?.type,
  inputMethod: typeof inputApi.value?.useEnabledPropagator,
  inputOptOutResult: inputApi.value?.useEnabledPropagator(false),
  inputEnabled: inputApi.value?.getEnabled(),
  expandableTextMetadataName: ui5ExpandableTextMetadata.getName(),
  menuItemMetadataName: ui5MenuItemMetadata.getName(),
  menuMetadataName: ui5MenuMetadata.getName(),
  menuIsOpen: () => menuApi.value?.isOpen(),
  menuButtonMetadataName: ui5MenuButtonMetadata.getName(),
  menuButtonMode: () => menuButtonApi.value?.getButtonMode(),
  overflowMenuButtonMetadataName: () => overflowMenuButtonApi.value?.getMetadata().getName(),
  overflowMenuButtonText: () => overflowMenuButtonApi.value?.getText(),
  numericContentMetadataName: ui5NumericContentMetadata.getName(),
  numericContentValue: () => numericContentApi.value?.getValue(),
  colorPalettePopoverMetadataName: () => colorPalettePopoverApi.value?.getMetadata().getName(),
  colorPalettePopoverColors: () => colorPalettePopoverApi.value?.getColors(),
  popoverMetadataName: () => popoverApi.value?.getMetadata().getName(),
  popoverVisible: () => popoverApi.value?.getVisible(),
  setPopoverVisible: () => {
    const api = popoverApi.value
    api?.setVisible(false)
    const hidden = api?.getVisible()
    api?.setVisible(true)
    return [hidden, api?.getVisible()]
  },
  popoverIdForLabel: () => popoverApi.value?.getIdForLabel(),
  popoverToString: () => popoverApi.value?.toString(),
  popoverAllowTextSelection: () => popoverApi.value?.allowTextSelection(false).getId(),
  popoverTooltip: () => popoverApi.value?.getTooltip(),
  setPopoverTooltip: () => popoverApi.value?.setTooltip('Updated popover tooltip').getTooltip_Text(),
  popoverFieldGroupIds: () => popoverApi.value?.getFieldGroupIds(),
  popoverCheckFieldGroupIds: ids => popoverApi.value?.checkFieldGroupIds(ids),
  popoverFireValidateFieldGroup: ids => {
    popoverApi.value?.fireValidateFieldGroup({ fieldGroupIds: ids })
    return popoverFieldGroupEvent.value
  },
  popoverAttachValidateFieldGroup: ids => {
    const handler = (event, data) => { popoverFieldGroupListenerEvent.value = { event, data } }
    popoverApi.value?.attachValidateFieldGroup('consumer validation data', handler).triggerValidateFieldGroup(ids)
    popoverApi.value?.detachValidateFieldGroup(handler)
    return popoverFieldGroupListenerEvent.value
  },
  popoverLifecycleEventMethods: () => ['attachBeforeOpen', 'detachBeforeOpen', 'attachAfterOpen', 'detachAfterOpen', 'attachBeforeClose', 'detachBeforeClose', 'attachAfterClose', 'detachAfterClose'].map(method => typeof popoverApi.value?.[method]),
  popoverBrowserEventMethods: () => [typeof popoverApi.value?.attachBrowserEvent, typeof popoverApi.value?.detachBrowserEvent],
  popoverAddStyleClass: () => popoverApi.value?.addStyleClass('consumer-popover-class').hasStyleClass('consumer-popover-class'),
  popoverPlacement: () => popoverApi.value?.getPlacement(),
  popoverTitle: () => popoverApi.value?.getTitle(),
  setPopoverTitle: () => popoverApi.value?.setTitle('Updated consumer title').getTitle(),
  setPopoverShowHeader: () => popoverApi.value?.setShowHeader(false).getShowHeader(),
  setPopoverModal: () => popoverApi.value?.setModal(true, 'consumer-block-layer').getModal(),
  setPopoverContentWidth: () => popoverApi.value?.setContentWidth('360px').getContentWidth(),
  setPopoverOffsetX: () => popoverApi.value?.setOffsetX(12).getOffsetX(),
  popoverBounceDefault: () => popoverApi.value?.getBounce(),
  setPopoverBounce: () => popoverApi.value?.setBounce(true).getBounce(),
  setPopoverPlacement: () => popoverApi.value?.setPlacement('HorizontalPreferredLeft').getPlacement(),
  popoverAddAriaLabelledBy: () => popoverApi.value?.addAriaLabelledBy('consumer-popover-label').getAriaLabelledBy(),
  popoverAriaLabelledByMetadata: () => popoverApi.value?.getMetadata().getAssociation('ariaLabelledBy')?.multiple,
  popoverEnableScrolling: () => popoverApi.value?.getEnableScrolling(),
  setPopoverEnableScrolling: () => popoverApi.value?.setEnableScrolling(false).getEnableScrolling(),
  popoverEnableScrollingDeprecated: () => popoverApi.value?.getMetadata().getProperty('enableScrolling')?.deprecated,
  popoverInitialFocusAggregation: () => popoverApi.value?.getMetadata().getAggregation('initialFocus')?.multiple,
  popoverInitialFocusAssociation: () => popoverApi.value?.getMetadata().getAssociation('initialFocus'),
  popoverInitialFocus: () => popoverApi.value?.getInitialFocus(),
  setPopoverInitialFocus: () => popoverApi.value?.setInitialFocus('consumer-popover-focus').getInitialFocus(),
  popoverContentAggregation: () => popoverApi.value?.getMetadata().getAggregation('content')?.multiple,
  popoverGenericAggregationLifecycle: () => {
    const first = h('span', { id: 'consumer-popover-generic-first' }, 'First')
    const second = h('span', { id: 'consumer-popover-generic-second' }, 'Second')
    const api = popoverApi.value
    if (!api)
      return null
    api.addAggregation('content', first).insertAggregation('content', second, 0)
    const count = (api.getAggregation('content') as unknown[]).length
    const firstIndex = api.indexOfAggregation('content', first)
    api.addAggregation('content', second)
    const removed = api.removeAggregation('content', 'consumer-popover-generic-first')
    const removedAll = api.removeAllAggregation('content')
    api.destroyAggregation('content')
    return [count, firstIndex, removed?.props?.id, removedAll.length, api.getContent().length]
  },
  popoverLayoutDataLifecycle: () => {
    const layoutData = { id: 'consumer-popover-layout-data' }
    const api = popoverApi.value
    if (!api)
      return null
    api.setLayoutData(layoutData)
    const matches = api.getLayoutData() === layoutData && api.getAggregation('layoutData') === layoutData
    api.destroyAggregation('layoutData')
    return [matches, api.getLayoutData()]
  },
  setPopoverContent: () => popoverApi.value?.addContent(h('span', { id: 'consumer-popover-content' }, 'Content')).getContent()[0]?.type,
  setPopoverCustomHeader: () => popoverApi.value?.setCustomHeader(h('h2', null, 'Header')).getCustomHeader()?.type,
  setPopoverSubHeader: () => popoverApi.value?.setSubHeader(h('div', null, 'Subheader')).getSubHeader()?.type,
  setPopoverFooter: () => popoverApi.value?.setFooter(h('div', null, 'Footer')).getFooter()?.type,
  setPopoverBeginButton: () => popoverApi.value?.setBeginButton(h('button', null, 'Back')).getBeginButton()?.type,
  setPopoverLeftButton: () => {
    const button = h('button', { id: 'consumer-legacy-left-button' }, 'Back')
    popoverApi.value?.setLeftButton(button)
    return [popoverApi.value?.getLeftButton(), popoverApi.value?.getBeginButton()?.type]
  },
  setPopoverRightButton: () => {
    const button = h('button', { id: 'consumer-legacy-right-button' }, 'Next')
    popoverApi.value?.setRightButton(button)
    return [popoverApi.value?.getRightButton(), popoverApi.value?.getEndButton()?.type]
  },
  setPopoverEndButton: () => popoverApi.value?.setEndButton(h('button', null, 'Done')).getEndButton()?.type,
  listItemActionMetadataName: () => listItemActionApi.value?.getMetadata().getName(),
  listFieldGroupIds: () => listApi.value?.getFieldGroupIds(),
  listCheckFieldGroupIds: ids => listApi.value?.checkFieldGroupIds(ids),
  listStickyApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setSticky(consumerStickyValues)
    return api.getSticky()
  },
  listGrowingApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setGrowingScrollToLoad(true).setGrowingDirection(consumerGrowingDirections[0]!)
    const result = [api.getGrowingScrollToLoad(), api.getGrowingDirection()]
    api.setGrowingScrollToLoad(false).setGrowingDirection(consumerGrowingDirections[1]!)
    return result
  },
  listPresentationApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setInset(true).setWidth('25rem')
    const result = [api.getInset(), api.getWidth()]
    api.setInset(false).setWidth('24rem')
    return result
  },
  listHeaderFooterApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setHeaderText('Consumer heading').setHeaderLevel(consumerHeaderLevels[1]!).setHeaderDesign(consumerHeaderDesigns[1]!).setFooterText('Consumer summary')
    const result = [api.getHeaderText(), api.getHeaderLevel(), api.getHeaderDesign(), api.getFooterText()]
    api.setHeaderText(null).setHeaderLevel(consumerHeaderLevels[0]!).setHeaderDesign(consumerHeaderDesigns[0]!).setFooterText(null)
    return result
  },
  listKeyboardApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setKeyboardMode(consumerKeyboardModes[1]!).setFormsMode(true)
    const result = [api.getKeyboardMode(), api.getFormsMode()]
    api.setKeyboardMode(consumerKeyboardModes[0]!).setFormsMode(false)
    return result
  },
  listMultiSelectModeApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setMultiSelectMode(consumerMultiSelectModes[1]!)
    const result = api.getMultiSelectMode()
    api.setMultiSelectMode(consumerMultiSelectModes[0]!)
    return result
  },
  listBusyIndicatorApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setEnableBusyIndicator(false)
    const result = api.getEnableBusyIndicator()
    api.setEnableBusyIndicator(true)
    return result
  },
  listBusyStateApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setBusyIndicatorDelay(250).setBusyIndicatorSize('Small').setBusy(true)
    const result = [api.getBusy(), api.isBusy(), api.getBusyIndicatorDelay(), api.getBusyIndicatorSize()]
    api.setBusy(false).setBusyIndicatorDelay(1000).setBusyIndicatorSize('Medium')
    return result
  },
  listVisibleApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setVisible(false)
    const hidden = api.getVisible()
    api.setVisible(true)
    return [hidden, api.getVisible()]
  },
  listBlockedApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setBlocked(true)
    const result = api.getBlocked()
    api.setBlocked(false)
    return result
  },
  listTooltipApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setTooltip('Consumer list tooltip')
    const result = [api.getTooltip_AsString(), api.getTooltip_Text()]
    api.destroyTooltip()
    return result
  },
  listStyleClassApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.addStyleClass('consumer-list-style')
    const result = api.hasStyleClass('consumer-list-style')
    api.removeStyleClass('consumer-list-style')
    return result
  },
  listSelectionPropertiesApi: () => {
    const api = listApi.value
    if (!api)
      return null
    api.setIncludeItemInSelection(true).setModeAnimationOn(false)
    const result = [api.getIncludeItemInSelection(), api.getModeAnimationOn()]
    api.setIncludeItemInSelection(false).setModeAnimationOn(true)
    return result
  },
  listFireValidateFieldGroup: ids => {
    listApi.value?.fireValidateFieldGroup({ fieldGroupIds: ids })
    return listFieldGroupEvent.value
  },
  listAttachSelectionChange: () => listApi.value?.attachSelectionChange(event => { listSelectionChangeEvent.value = event }),
  listFireSelectionChange: parameters => {
    listApi.value?.fireSelectionChange(parameters)
    return listSelectionChangeEvent.value
  },
  listItemActionInfo: () => listItemActionApi.value?.getActionInfo(),
  flexBoxMetadataName: () => flexBoxApi.value?.getMetadata().getName(),
  flexBoxDirection: () => flexBoxApi.value?.getDirection(),
  flexBoxItemCount: () => flexBoxApi.value?.getItems().length,
  flexBoxFieldGroupIds: () => flexBoxApi.value?.getFieldGroupIds(),
  flexBoxCheckFieldGroupIds: ids => flexBoxApi.value?.checkFieldGroupIds(ids),
  flexBoxFireValidateFieldGroup: ids => {
    flexBoxApi.value?.fireValidateFieldGroup({ fieldGroupIds: ids })
    return flexBoxFieldGroupEvent.value
  },
  flexBoxAddItem: () => {
    const item = h('span', { id: 'consumer-smoke-flex-box-added' }, 'Third flex item')
    flexBoxApi.value?.addItem(item)
    return { item, index: flexBoxApi.value?.indexOfItem(item) }
  },
  flexBoxRemoveItem: index => flexBoxApi.value?.removeItem(index)?.props?.id,
  headerContainerMetadataName: ui5HeaderContainerMetadata.getName(),
  headerContainerOrientation: () => headerContainerApi.value?.getProperty('orientation'),
  setHeaderContainerOrientation: value => headerContainerApi.value?.setProperty('orientation', value).getProperty('orientation'),
  scrollContainerMetadataName: ui5ScrollContainerMetadata.getName(),
  scrollContainerHasListeners: eventId => scrollContainerApi.value?.hasListeners(eventId),
  toolbarHasListeners: eventId => toolbarApi.value?.hasListeners(eventId),
  scrollContainerWidth: () => scrollContainerApi.value?.getProperty('width'),
  setScrollContainerWidth: value => scrollContainerApi.value?.setProperty('width', value).getProperty('width'),
  scrollContainerTooltipText: () => scrollContainerApi.value?.getTooltip_Text(),
  scrollContainerLayoutData: () => scrollContainerApi.value?.getAggregation('layoutData'),
  scrollContainerParent: () => scrollContainerApi.value?.getParent(),
  scrollContainerBusy: () => scrollContainerApi.value?.isBusy(),
  showScrollContainerBusy: async () => {
    scrollContainerApi.value?.setBusyIndicatorDelay(0).setBusy(true)
    await nextTick()
    const shown = Boolean(scrollContainerApi.value?.getDomRef()?.querySelector('.sapUiLocalBusyIndicator'))
    scrollContainerApi.value?.setBusy(false)
    await nextTick()
    return { shown, cleared: !scrollContainerApi.value?.getDomRef()?.querySelector('.sapUiLocalBusyIndicator') }
  },
  scrollContainerIsDestroyed: () => scrollContainerApi.value?.isDestroyed(),
  destroyScrollContainer: async () => {
    scrollContainerApi.value?.destroy()
    await nextTick()
    return { destroyed: scrollContainerApi.value?.isDestroyed(), domRef: scrollContainerApi.value?.getDomRef() }
  },
  scrollContainerDataValue: () => scrollContainerApi.value?.data('consumer'),
  setScrollContainerData: async (key, value) => { const result = scrollContainerApi.value?.data(key, value, true); await nextTick(); return result },
  toolbarLayoutDataMetadataName: ui5ToolbarLayoutDataMetadata.getName(),
  toolbarLayoutDataMinWidth: toolbarLayoutData.getMinWidth(),
  toolbarLayoutDataMaxWidth: toolbarLayoutData.getMaxWidth(),
  toolbarLayoutDataAppliedWidths: [toolbarLayoutDataStyle.minWidth, toolbarLayoutDataStyle.maxWidth],
  listItemBaseMetadataName: ui5ListItemBaseMetadata.getName(),
  listItemBasePublicEvents: Object.keys(ui5ListItemBaseMetadata.getEvents()),
  inputLastValueMethod: typeof inputApi.value?.getLastValue,
  inputLastValue: () => inputApi.value?.getLastValue(),
  inputSuggestionItemCount: () => inputApi.value?.getSuggestionItems()?.length,
  openInputSuggestions: () => inputApi.value?.showItems(),
  closeInputSuggestions: () => inputApi.value?.closeSuggestions(),
  inputBaseMethod: typeof inputBaseApi.value?.useEnabledPropagator,
  inputBaseOptOutResult: inputBaseApi.value?.useEnabledPropagator(false),
  inputBaseEnabled: inputBaseApi.value?.getEnabled(),
  getInputBaseEnabled: () => inputBaseApi.value?.getEnabled(),
  setInputBaseName: value => inputBaseApi.value?.setProperty('name', value),
  inputBaseName: () => inputBaseApi.value?.getName(),
  setInputBaseValueState: value => inputBaseApi.value?.setValueState(value),
  inputBaseValueState: () => inputBaseApi.value?.getValueState(),
  comboTextFieldGetValueMethod: typeof comboTextFieldApi.value?.getValue,
  comboTextFieldValue: () => comboTextFieldApi.value?.getValue(),
  commitComboTextFieldEnter: () => comboTextFieldApi.value?.onsapenter(),
  comboTextFieldManagedValue: () => comboTextFieldApi.value?.getProperty('value'),
  comboBoxSelectedKey: () => comboBoxApi.value?.getSelectedKey(),
  comboBoxMetadataName: () => comboBoxApi.value?.getMetadata().getName(),
  comboBoxItemText: () => comboBoxApi.value?.getSelectedItem()?.text,
  selectAriaLabelledBy: () => selectApi.value?.getAriaLabelledBy(),
  tileAttributeKey: () => tileAttributeApi.value?.getKey(),
  tileAttributeLabel: () => tileAttributeApi.value?.getLabel(),
  tileAttributeTooltipText: () => tileAttributeApi.value?.getTooltip_Text(),
  columnListItemAddStyleClass: () => columnListItemApi.value?.addStyleClass('consumer-column-list-item-api').hasStyleClass('consumer-column-list-item-api'),
  columnListItemSetVisible: value => columnListItemApi.value?.setVisible(value).getVisible(),
  illustrationGetVisible: () => illustrationApi.value?.getVisible(),
  illustrationSetVisible: value => illustrationApi.value?.setVisible(value).getVisible(),
  illustrationHasListeners: eventId => illustrationApi.value?.hasListeners(eventId),
  illustrationInheritedElementApi: () => {
    const api = illustrationApi.value
    const root = api?.getDomRef()
    if (!api || !root)
      throw new Error('Illustration consumer Element API is not mounted')
    api.allowTextSelection(false)
    const blockedSelection = new Event('selectstart', { cancelable: true })
    root.dispatchEvent(blockedSelection)
    api.allowTextSelection(true)
    return [api.getParent() === null, api.prop('type'), api.prop('type', 'NoData')?.getType(), api.getOriginInfo('type'), blockedSelection.defaultPrevented]
  },
  illustrationCustomDataApi: async () => {
    const api = illustrationApi.value
    const root = api?.getDomRef()
    if (!api || !root)
      throw new Error('Illustration consumer CustomData API is not mounted')
    const item = new Ui5CustomData({ id: 'consumer-illustration-custom-data', key: 'consumer-source', value: 'package', writeToDom: true })
    api.addCustomData(item).data('consumer-mode', 'vue', true)
    await nextTick()
    const state = [api.getCustomData().length, api.indexOfCustomData(item), api.data('consumer-source'), root.getAttribute('data-consumer-source'), root.getAttribute('data-consumer-mode'), item.getParent() === api.getInterface()]
    api.destroyCustomData()
    await nextTick()
    return [...state, api.getCustomData().length, root.hasAttribute('data-consumer-source'), item.getParent()]
  },
  illustrationFieldGroupQuery: () => {
    const api = illustrationApi.value
    if (!api)
      throw new Error('Illustration consumer field-group API is not mounted')
    const child = {
      getId: () => 'consumer-field-group-control',
      getDomRef: () => dom.window.document.createElement('div'),
      getFieldGroupIds: () => ['consumer'],
      checkFieldGroupIds: ids => (Array.isArray(ids) ? ids : (ids ? ids.split(',') : [])).every(id => ['consumer'].includes(id)),
      isA: name => name === 'sap.ui.core.Control',
      getMetadata: () => ({ getAllAggregations: () => ({}) }),
    }
    api.addDependent(child)
    const ids = api.getControlsByFieldGroupId('consumer').map(control => control.getId())
    const direct = api.findAggregatedObjects().map(value => (value as { getId: () => string }).getId())
    const recursive = api.findElements(true).map(value => (value as { getId: () => string }).getId())
    api.removeDependent(child)
    return [ids, direct, recursive]
  },
  illustrationEventDelegate: () => {
    const api = illustrationApi.value
    const root = api?.getDomRef()
    if (!api || !root)
      throw new Error('Illustration consumer event delegate API is not mounted')
    let clicks = 0
    const delegate = { onclick: () => clicks++ }
    api.addEventDelegate(delegate)
    root.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    api.removeEventDelegate(delegate)
    let browserClicks = 0
    const handler = () => browserClicks++
    api.attachBrowserEvent('click.consumer', handler)
    root.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    api.detachBrowserEvent('click.consumer', handler)
    root.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    return [clicks, browserClicks]
  },
  illustrationFieldHelpDisplay: () => {
    const api = illustrationApi.value
    if (!api)
      throw new Error('Illustration consumer field-help association is not mounted')
    api.setFieldHelpDisplay('consumer-help')
    return api.getFieldHelpDisplay()
  },
  illustrationApplySettings: () => {
    const api = illustrationApi.value
    if (!api)
      throw new Error('Illustration consumer applySettings API is not mounted')
    api.applySettings({ type: 'NoData', fieldGroupIds: ['consumer-settings'] })
    return [api.getType(), api.getFieldGroupIds()]
  },
  illustrationCloneApi: () => {
    const api = illustrationApi.value
    if (!api)
      throw new Error('Illustration consumer clone API is not mounted')
    const clone = api.clone('package-clone') as { props?: Record<string, unknown> }
    return [clone.props?.id, clone.props?.type]
  },
  illustrationObjectBinding: () => {
    const api = illustrationApi.value
    if (!api)
      throw new Error('Illustration consumer object-binding API is not mounted')
    const model = {
      bindContext: (path: string) => {
        const context = { getPath: () => path, getObject: () => ({ path }) }
        return { getPath: () => path, getBoundContext: () => context, attachChange: () => {}, detachChange: () => {}, destroy: () => {} }
      },
    }
    api.setModel(model).bindObject('/consumer/item')
    const state = [api.getBindingContextPath(), api.getObjectBinding()?.getPath()]
    api.unbindObject()
    api.setModel(null)
    return state
  },
  illustrationDestroyApi: async () => {
    const api = illustrationApi.value
    if (!api)
      throw new Error('Illustration consumer destroy API is not mounted')
    api.destroy()
    await nextTick()
    return [api.isDestroyed(), api.getDomRef() === null]
  },
  newsContentGetContentText: () => newsContentApi.value?.getContentText(),
  newsContentSetContentText: value => newsContentApi.value?.setContentText(value).getContentText(),
  newsContentSetVisible: value => newsContentApi.value?.setVisible(value).getVisible(),
  tileAttributeAddStyleClass: () => tileAttributeApi.value?.addStyleClass('consumer-tile-attribute-api').hasStyleClass('consumer-tile-attribute-api'),
  tileAttributeSetVisible: value => tileAttributeApi.value?.setVisible(value).getVisible(),
  feedContentMetadataName: () => feedContentApi.value?.getMetadata().getName(),
  feedContentAggregationText: () => feedContentApi.value?.getAggregation('_contentTextAgr')?.getText(),
  feedContentSetContentText: value => feedContentApi.value?.setContentText(value).getContentText(),
  feedContentSetAggregationNull: () => feedContentApi.value?.setAggregation('_contentTextAgr', null).getAggregation('_contentTextAgr') === null,
  feedContentDestroyAggregation: () => feedContentApi.value?.destroyAggregation('_contentTextAgr').getAggregation('_contentTextAgr') === null,
  feedContentHasCustomStyleClass: () => feedContentApi.value?.addStyleClass('consumer-feed-content').hasStyleClass('consumer-feed-content'),
  feedContentVisible: () => feedContentApi.value?.getVisible(),
  feedContentSetVisible: value => feedContentApi.value?.setVisible(value).getVisible(),
  pagingButtonVisible: () => pagingButtonApi.value?.getVisible(),
  pagingButtonSetVisible: value => pagingButtonApi.value?.setVisible(value).getVisible(),
  pagingButtonPosition: () => pagingButtonApi.value?.getPosition(),
  pagingButtonSetPosition: value => pagingButtonApi.value?.setPosition(value).getPosition(),
  feedInputMetadataName: () => feedInputApi.value?.getMetadata().getName(),
  colorPaletteMetadataName: () => colorPaletteApi.value?.getMetadata().getName(),
  busyDialogMetadataName: () => busyDialogApi.value?.getMetadata().getName(),
  dialogMetadataName: () => dialogApi.value?.getMetadata().getName(),
  dialogGetFieldGroupIds: () => dialogApi.value?.getFieldGroupIds(),
  dialogCheckFieldGroupIds: ids => dialogApi.value?.checkFieldGroupIds(ids),
  dialogFireValidateFieldGroup: ids => {
    dialogApi.value?.fireValidateFieldGroup({ fieldGroupIds: ids })
    return dialogFieldGroupEvent.value
  },
  dialogCloseOnNavigation: () => dialogApi.value?.getCloseOnNavigation(),
  dialogSetCloseOnNavigation: value => dialogApi.value?.setCloseOnNavigation(value).getCloseOnNavigation(),
  dialogButtonAggregation: () => {
    const api = dialogApi.value
    if (!api)
      return null
    const button = h(Ui5Button, { id: 'consumer-dialog-aggregation-button', text: 'Aggregation action' })
    api.addButton(button)
    const result = { index: api.indexOfButton(button), count: api.getButtons().length, method: typeof api.destroyButtons }
    result.removed = api.removeButton(button) === button
    api.destroyButtons()
    return result
  },
  dialogContentAggregation: () => {
    const api = dialogApi.value
    if (!api)
      return null
    const content = h('span', { id: 'consumer-dialog-content' }, 'Dialog content')
    api.addContent(content)
    const result = { index: api.indexOfContent(content), count: api.getContent().length, method: typeof api.destroyContent }
    result.removed = api.removeContent(content) === content
    result.destroyed = api.destroyContent().getContent().length === 0
    return result
  },
  dialogInheritedProperties: () => {
    const api = dialogApi.value
    if (!api)
      return null
    api.setVisible(false).setTooltip('Dialog help')
    return { visible: api.getVisible(), tooltip: api.getTooltip() }
  },
  maskInputMetadataName: () => maskInputApi.value?.getMetadata().getName(),
  tileContentMetadataName: () => tileContentApi.value?.getMetadata().getName(),
  tileContentAggregationText: () => (tileContentApi.value?.getContent() as { getText: () => string } | null)?.getText(),
  genericTileMetadataName: () => genericTileApi.value?.getMetadata().getName(),
  genericTileGetGridItemRole: () => genericTileApi.value?.getGridItemRole(),
  genericTileSetGridItemRole: role => genericTileApi.value?.setGridItemRole(role),
  genericTileDropAreaRectMethod: () => typeof genericTileApi.value?.getDropAreaRect,
  genericTileAriaText: () => genericTileApi.value?.getAriaText(),
  genericTileActionButtonsApi: async () => {
    const api = genericTileApi.value
    const button = h('button', { id: 'consumer-generic-tile-action' }, 'Open')
    api?.setMode('ActionMode').addActionButton(button)
    await nextTick()
    const linkContent = h(Ui5LinkTileContent, { id: 'consumer-generic-tile-link', linkText: 'Learn more', linkHref: '/learn' })
    api?.addLinkTileContent(linkContent)
    await nextTick()
    return [api?.getActionButtons().length, api?.indexOfActionButton(button), document.getElementById('consumer-generic-tile-action')?.textContent, api?.getLinkTileContents().length, api?.indexOfLinkTileContent(linkContent), document.querySelector('#consumer-smoke-generic-tile-linkTileContent .sapMLnk')?.textContent, document.getElementById('consumer-smoke-generic-tile')?.classList.contains('sapMGTLinkTileContent')]
  },
  genericTilePressParameters: () => {
    const api = genericTileApi.value
    let parameters
    const handler = event => parameters = { ...event.parameters, domRefId: event.parameters.domRef?.id }
    api?.attachPress(handler)
    document.getElementById('consumer-smoke-generic-tile')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    api?.detachPress(handler)
    return parameters
  },
  actionTileContentMetadataName: () => actionTileContentApi.value?.getMetadata().getName(),
  actionTileContentAttributeCount: () => actionTileContentApi.value?.getAttributes().length,
  objectNumberNumber: () => objectNumberApi.value?.getNumber(),
  objectNumberAddStyleClass: () => objectNumberApi.value?.addStyleClass('consumer-object-number-api').hasStyleClass('consumer-object-number-api'),
  objectNumberSetVisible: value => objectNumberApi.value?.setVisible(value).getVisible(),
  objectNumberMetadataName: () => objectNumberApi.value?.getMetadata().getName(),
  objectNumberIsControl: () => objectNumberApi.value?.isA('sap.ui.core.Control'),
  objectNumberMetadataExportName: ui5ObjectNumberMetadata.getName(),
  objectNumberTooltipText: () => objectNumberApi.value?.getTooltip_Text(),
  objectNumberTooltipBase: () => objectNumberApi.value?.getTooltip()?.getText?.(),
  removeObjectNumberTooltip: () => objectNumberApi.value?.removeAggregation('tooltip')?.getText?.(),
  setObjectNumberTooltipControl: () => objectNumberApi.value?.setAggregation('tooltip', { getText: () => 'Consumer number help' }),
  objectNumberSetTextDirection: value => objectNumberApi.value?.setTextDirection(value).getTextDirection(),
  objectNumberSetTooltip: value => objectNumberApi.value?.setTooltip(value).getTooltip_AsString(),
  objectNumberAccessibilityDescription: () => objectNumberApi.value?.getAccessibilityInfo().description,
  objectNumberSetAriaLabelledBy: id => objectNumberApi.value?.setAriaLabelledBy([id]).getAriaLabelledBy(),
  messageStripSetLink: () => messageStripApi.value?.setLink('More details'),
  messageStripLink: () => messageStripApi.value?.getLink(),
  closeMessageStrip: () => messageStripApi.value?.close(),
  objectStatusGetState: () => objectStatusApi.value?.getState(),
  objectStatusTooltipAsString: () => objectStatusApi.value?.getTooltip_AsString(),
  objectStatusTooltipText: () => objectStatusApi.value?.getTooltip_Text(),
  objectStatusTooltipBase: () => objectStatusApi.value?.getTooltip()?.getText?.(),
  setObjectStatusTooltipControl: () => objectStatusApi.value?.setAggregation('tooltip', { getText: () => 'Consumer status help' }),
  objectStatusSetText: value => objectStatusApi.value?.setText(value),
  objectStatusFirePress: () => objectStatusApi.value?.firePress(),
  objectAttributeGetText: () => objectAttributeApi.value?.getText(),
  objectAttributeTooltipAsString: () => objectAttributeApi.value?.getTooltip_AsString(),
  objectAttributeTooltipText: () => objectAttributeApi.value?.getTooltip_Text(),
  objectAttributeTooltipBase: () => objectAttributeApi.value?.getTooltip()?.getText?.(),
  setObjectAttributeTooltipControl: () => objectAttributeApi.value?.setAggregation('tooltip', { getText: () => 'Consumer attribute help' }),
  setObjectAttributeCustomContent: () => objectAttributeApi.value?.setCustomContent(h('a', { class: 'sapMLnk', href: '#consumer-attribute' }, 'Consumer details')),
  removeObjectAttributeCustomContent: () => objectAttributeApi.value?.removeAggregation('customContent')?.type === 'a',
  objectAttributeCustomContentText: () => objectAttributeApi.value?.getCustomContent()?.children,
  objectAttributeMetadataName: () => objectAttributeApi.value?.getMetadata().getName(),
  objectAttributePressCount: () => objectAttributePressCount.value,
  objectIdentifierGetTitle: () => objectIdentifierApi.value?.getTitle(),
  objectIdentifierTooltipAsString: () => objectIdentifierApi.value?.getTooltip_AsString(),
  objectIdentifierTooltipText: () => objectIdentifierApi.value?.getTooltip_Text(),
  objectIdentifierTooltipBase: () => objectIdentifierApi.value?.getTooltip()?.getText?.(),
  setObjectIdentifierTooltipControl: () => objectIdentifierApi.value?.setAggregation('tooltip', { getText: () => 'Consumer identifier help' }),
  objectIdentifierMetadataName: () => objectIdentifierApi.value?.getMetadata().getName(),
  objectIdentifierPressCount: () => objectIdentifierPressCount.value,
  objectMarkerMetadataName: () => objectMarkerApi.value?.getMetadata().getName(),
  objectMarkerGetAdditionalInfo: () => objectMarkerApi.value?.getAdditionalInfo(),
  objectMarkerTooltipAsString: () => objectMarkerApi.value?.getTooltip_AsString(),
  objectMarkerTooltipText: () => objectMarkerApi.value?.getTooltip_Text(),
  objectMarkerTooltipBase: () => objectMarkerApi.value?.getTooltip()?.getText?.(),
  setObjectMarkerTooltipControl: () => objectMarkerApi.value?.setAggregation('tooltip', { getText: () => 'Consumer marker help' }),
  genericTagTooltipAsString: () => genericTagApi.value?.getTooltip_AsString(),
  genericTagTooltipText: () => genericTagApi.value?.getTooltip_Text(),
  genericTagTooltipBase: () => genericTagApi.value?.getTooltip()?.getText?.(),
  setGenericTagTooltipControl: () => genericTagApi.value?.setAggregation('tooltip', { getText: () => 'Consumer tag help' }),
  genericTagAssociations: () => {
    const api = genericTagApi.value as Ui5GenericTagPublicApi | undefined
    if (!api)
      throw new Error('GenericTag consumer association API is not mounted')
    const label: Ui5GenericTagAssociationValue = { getId: () => 'consumer-tag-label' }
    const fieldHelp: Ui5GenericTagAssociationValue = { getId: () => 'consumer-tag-help' }
    api.addAssociation('ariaLabelledBy', label)
    const labels = api.getAssociation('ariaLabelledBy')
    const removed = api.removeAssociation('ariaLabelledBy', label)
    api.setAssociation('fieldHelpDisplay', fieldHelp)
    const fieldHelpId = api.getFieldHelpDisplay()
    api.setFieldHelpDisplay(null)
    return { labels, removed, fieldHelpId, reset: api.getFieldHelpDisplay() }
  },
  genericTagPropAlias: () => {
    const api = genericTagApi.value
    if (!api)
      throw new Error('GenericTag consumer API is not mounted')
    const initial = api.prop('text')
    const changed = api.prop('text', 'Consumer alias').getText()
    const unknown = api.prop('unknown')
    api.prop('text', initial)
    return { initial, changed, unknown, restored: api.getText() }
  },
  genericTagInheritedBusyApi: () => {
    const api = genericTagApi.value
    if (!api)
      throw new Error('GenericTag consumer API is not mounted')
    api.setBusy(true)
    const busy = [api.getBusy(), api.isBusy()]
    api.setBusy(false)
    api.setBlocked(true)
    const blocked = api.getBlocked()
    api.setBlocked(false)
    api.setBusyIndicatorDelay(23)
    const delay = api.getBusyIndicatorDelay()
    api.setBusyIndicatorSize('Small')
    return [...busy, blocked, delay, api.getBusyIndicatorSize()]
  },
  genericTagBehavior: async () => {
    const api = genericTagApi.value
    const root = api?.getDomRef()
    if (!api || !root)
      throw new Error('GenericTag consumer behavior API is not mounted')
    let pressCount = 0
    api.attachPress(() => pressCount++)
    root.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    root.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }))
    const interruptedSpacePresses = pressCount
    root.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    root.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }))
    await nextTick()
    const normalSpacePresses = pressCount
    api.setText('Updated consumer tag').setStatus('Warning')
    await nextTick()
    const updated = api.getDomRef()?.textContent?.includes('Updated consumer tag')
      && api.getDomRef()?.classList.contains('sapMGenericTagWarning')
    api.setVisible(false)
    await nextTick()
    const hiddenPlaceholder = document.querySelector('#sap-ui-invisible-consumer-smoke-generic-tag.sapUiHiddenPlaceholder') !== null
    api.setVisible(true).setText('Consumer tag').setStatus('Success')
    await nextTick()
    return {
      interruptedSpacePresses,
      normalSpacePresses,
      updated,
      hiddenPlaceholder,
      restored: api.getDomRef()?.isConnected === true,
    }
  },
  illustratedMessageInheritedBusyApi: () => {
    const api = illustratedMessageApi.value
    if (!api)
      throw new Error('IllustratedMessage consumer API is not mounted')
    api.setBusy(true)
    const busy = [api.getBusy(), api.isBusy()]
    api.setBusy(false)
    api.setBlocked(true)
    const blocked = api.getBlocked()
    api.setBlocked(false)
    api.setBusyIndicatorDelay(23)
    const delay = api.getBusyIndicatorDelay()
    api.setBusyIndicatorSize('Small')
    return [...busy, blocked, delay, api.getBusyIndicatorSize()]
  },
  illustratedMessageAdditionalContentApi: async () => {
    const api = illustratedMessageApi.value
    if (!api)
      throw new Error('IllustratedMessage consumer API is not mounted')
    const retry = h('button', { id: 'consumer-message-retry' }, 'Retry')
    api.setAggregation('additionalContent', [retry])
    await nextTick()
    const rendered = document.querySelector('#consumer-message-retry')?.textContent
    const index = api.indexOfAggregation('additionalContent', retry)
    const removed = api.removeAggregation('additionalContent', retry)
    api.destroyAggregation('additionalContent')
    return [rendered, index, removed === retry, api.getAggregation('additionalContent').length]
  },
  illustratedMessageVisibilityApi: async () => {
    const api = illustratedMessageApi.value
    if (!api)
      throw new Error('IllustratedMessage consumer API is not mounted')
    api.setVisible(false)
    await nextTick()
    const hidden = [api.getVisible(), api.getDomRef(), Boolean(document.getElementById('sap-ui-invisible-' + api.getId()))]
    api.setVisible(true)
    await nextTick()
    return [...hidden, api.getVisible(), api.getDomRef()?.tagName, Boolean(api.getDomRef()?.querySelector('.sapMIllustration'))]
  },
  illustratedMessageCustomDataApi: async () => {
    const api = illustratedMessageApi.value
    if (!api)
      throw new Error('IllustratedMessage consumer API is not mounted')
    const item = new Ui5CustomData({ id: 'consumer-message-custom-data', key: 'consumer-source', value: 'package', writeToDom: true })
    api.addCustomData(item)
    await nextTick()
    const rendered = document.querySelector('#consumer-smoke-illustrated-message')?.getAttribute('data-consumer-source')
    const value = api.data('consumer-source')
    api.data('consumer-added', 'from-api', true)
    await nextTick()
    const addedAttribute = document.querySelector('#consumer-smoke-illustrated-message')?.getAttribute('data-consumer-added')
    const removed = api.removeCustomData(item)
    api.destroyCustomData()
    return [rendered, value, addedAttribute, removed === item, item.getParent(), api.getCustomData().length]
  },
  illustratedMessageDestroyApi: async () => {
    const api = illustratedMessageApi.value
    if (!api)
      throw new Error('IllustratedMessage consumer API is not mounted')
    const previousRoot = api.getDomRef()
    const returned = api.destroy()
    await nextTick()
    return [returned === undefined, api.isDestroyed(), api.getDomRef(), previousRoot?.isConnected, document.getElementById('consumer-smoke-illustrated-message')]
  },
  illustratedMessageModelContextApi: async () => {
    const api = illustratedMessageApi.value
    if (!api)
      throw new Error('IllustratedMessage consumer API is not mounted')
    const model = { source: 'consumer' }
    const context = { getPath: () => '/consumer/message' }
    let contextChanges = 0
    const onContextChange = () => {
      contextChanges++
    }
    api.attachModelContextChange(onContextChange)
    api.setModel(model, 'consumer').setBindingContext(context, 'consumer')
    const values = [api.getModel('consumer') === model, api.hasModel('consumer'), api.getOwnModels().get('consumer') === model, api.getBindingContextPath('consumer'), api.getBindingContext('consumer') === context, contextChanges]
    api.detachModelContextChange(onContextChange)
    api.setModel(null, 'consumer').setBindingContext(undefined, 'consumer')
    let onceCalls = 0
    api.attachEventOnce('consumerOnce', () => {
      onceCalls++
    }).fireEvent('consumerOnce').fireEvent('consumerOnce')
    values.push(onceCalls)
    let nativeCalls = 0
    let beforeRenderingCalls = 0
    let afterRenderingCalls = 0
    const delegate = {
      onclick() {
        nativeCalls++
      },
      onBeforeRendering() {
        beforeRenderingCalls++
      },
      onAfterRendering() {
        afterRenderingCalls++
      },
    }
    api.addEventDelegate(delegate)
    api.getDomRef()?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    api.setTitle('Consumer empty state updated')
    await nextTick()
    api.removeEventDelegate(delegate)
    api.getDomRef()?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    values.push(nativeCalls, beforeRenderingCalls, afterRenderingCalls)
    return values
  },
  objectMarkerFirePress: () => objectMarkerApi.value?.firePress(),
  objectMarkerPressCount: () => objectMarkerPressCount.value,
  vboxGetDirection: () => vboxApi.value?.getDirection(),
  vboxGetMetadataName: () => vboxApi.value?.getMetadata().getName(),
  hboxGetDirection: () => hboxApi.value?.getDirection(),
  hboxGetMetadataName: () => hboxApi.value?.getMetadata().getName(),
  linkTileContentMetadataName: () => linkTileContentApi.value?.getMetadata().getName(),
  linkTileContentMetadataExportName: ui5LinkTileContentMetadata.getName(),
  linkTileContentText: () => linkTileContentApi.value?.getLinkText(),
  linkTileContentInstanceIsHBox: () => linkTileContentApi.value?.getLinkTileContentInstance()?.isA('sap.m.HBox'),
  imageGetSrc: () => imageApi.value?.getSrc(),
  imageGetMetadataName: () => imageApi.value?.getMetadata().getName(),
  imageGetAlt: () => imageApi.value?.getAlt(),
  imageHasListeners: eventId => imageApi.value?.hasListeners(eventId),
  spacerGetWidth: () => spacerApi.value?.getWidth(),
  spacerSetWidth: value => spacerApi.value?.setWidth(value).getWidth(),
  spacerGetPropertyWidth: () => spacerApi.value?.getProperty('width'),
  spacerSetVisible: value => spacerApi.value?.setVisible(value).getVisible(),
  spacerGetVisible: () => spacerApi.value?.getVisible(),
  spacerLabelTargetId: () => spacerApi.value?.getIdForLabel(),
  spacerTooltipText: () => spacerApi.value?.getTooltip_Text(),
  spacerAddStyleClass: name => spacerApi.value?.addStyleClass(name),
  spacerHasCustomStyleClass: () => spacerApi.value?.hasStyleClass('consumer-spacer-class'),
  spacerMetadataName: () => spacerApi.value?.getMetadata().getName(),
  segmentedButtonSelectedKey: () => segmentedButtonApi.value?.getSelectedKey(),
  segmentedButtonSetSelectedKey: key => segmentedButtonApi.value?.setSelectedKey(key).getSelectedKey(),
  segmentedButtonSetVisible: visible => segmentedButtonApi.value?.setVisible(visible).getVisible(),
  segmentedButtonAssociationDefault: () => segmentedButtonApi.value?.getAssociation('ariaLabelledBy'),
  segmentedButtonAssociationAdd: id => segmentedButtonApi.value?.addAssociation('ariaLabelledBy', id).getAssociation('ariaLabelledBy'),
  segmentedButtonAssociationRemove: id => segmentedButtonApi.value?.removeAssociation('ariaLabelledBy', id),
  segmentedButtonAssociationSetSelection: id => segmentedButtonApi.value?.setAssociation('selectedItem', id).getSelectedKey(),
  segmentedButtonMetadataName: () => segmentedButtonApi.value?.getMetadata().getName(),
  segmentedButtonExportMetadataName: ui5SegmentedButtonMetadata.getName(),
  separatorMetadataName: () => separatorApi.value?.getMetadata().getName(),
  separatorLabelTargetId: () => separatorApi.value?.getIdForLabel(),
  separatorTooltipText: () => separatorApi.value?.getTooltip_Text(),
  separatorAddStyleClass: name => separatorApi.value?.addStyleClass(name),
  separatorHasCustomStyleClass: () => separatorApi.value?.hasStyleClass('consumer-separator-class'),
  selectionDetailsMetadataName: () => selectionDetailsApi.value?.getMetadata().getName(),
  selectionDetailsExportMetadataName: ui5SelectionDetailsMetadata.getName(),
  standardListItemMetadataName: () => standardListItemApi.value?.getMetadata().getName(),
  standardListItemExportMetadataName: ui5StandardListItemMetadata.getName(),
  standardListItemTitle: () => standardListItemApi.value?.getTitle(),
  standardListItemEffectiveType: () => standardListItemApi.value?.getEffectiveType(),
  displayListItemMetadataName: () => displayListItemApi.value?.getMetadata().getName(),
  displayListItemExportMetadataName: ui5DisplayListItemMetadata.getName(),
  displayListItemLabel: () => displayListItemApi.value?.getLabel(),
  displayListItemValueTextDirection: () => displayListItemApi.value?.getValueTextDirection(),
  displayListItemActionsApi: () => [typeof displayListItemApi.value?.getActions, typeof displayListItemApi.value?.addAction, typeof displayListItemApi.value?.insertAction, typeof displayListItemApi.value?.removeAction, typeof displayListItemApi.value?.removeAllActions, typeof displayListItemApi.value?.destroyActions, typeof displayListItemApi.value?.indexOfAction],
  displayListItemAddStyleClass: () => displayListItemApi.value?.addStyleClass('consumer-display-list-item-api').hasStyleClass('consumer-display-list-item-api'),
  displayListItemSetVisible: visible => displayListItemApi.value?.setVisible(visible).getVisible(),
  variantManagementMetadataName: () => variantManagementApi.value?.getMetadata().getName(),
  variantManagementFieldGroupIds: () => variantManagementApi.value?.getFieldGroupIds(),
  variantManagementCheckFieldGroupIds: ids => variantManagementApi.value?.checkFieldGroupIds(ids),
  variantManagementFireValidateFieldGroup: ids => {
    variantManagementApi.value?.fireValidateFieldGroup({ fieldGroupIds: ids })
    return variantManagementFieldGroupEvent.value
  },
  variantManagementExportMetadataName: ui5VariantManagementMetadata.getName(),
  variantManagementSelectedKey: () => variantManagementApi.value?.getSelectedKey(),
  variantManagementIndexOfItem: () => variantManagementApi.value?.indexOfItem({ key: 'personal' }),
  variantManagementBindingApi: () => {
    const api = variantManagementApi.value
    if (!api)
      return null
    api.bindItems(variantItemsBinding)
    const result = { bound: api.isBound('items'), path: api.getBindingInfo('items')?.path, bindingInitiallyPending: api.getBinding('items') === undefined }
    api.unbindAggregation('items')
    return result
  },
  variantManagementDestroyItems: () => variantManagementApi.value?.destroyItems().getItems().length,
  variantManagementSetInheritedProperties: () => {
    const api = variantManagementApi.value
    if (!api)
      return null
    api.setVisible(false).setTooltip('Variant views')
    return { visible: api.getVisible(), tooltip: api.getTooltip() }
  },
  overflowToggleMetadataName: () => overflowToggleApi.value?.getMetadata().getName(),
  overflowToggleText: () => overflowToggleApi.value?.getText(),
  overflowToggleIsButton: () => overflowToggleApi.value?.isA('sap.m.Button'),
  overflowButtonMetadataName: () => overflowButtonApi.value?.getMetadata().getName(),
  overflowButtonText: () => overflowButtonApi.value?.getText(),
  overflowButtonCanOverflow: () => overflowButtonApi.value?.getOverflowToolbarConfig().canOverflow,
  overflowButtonIsShellBar: () => overflowButtonApi.value?.isA('sap.f.IShellBar'),
  separatorMetadataInterface: () => ui5ToolbarSeparatorMetadata.isA('sap.m.IOverflowToolbarContent'),
  separatorCanOverflow: () => separatorApi.value?.getOverflowToolbarConfig().canOverflow,
  objectNumberUnit: () => objectNumberApi.value?.getUnit(),
  objectNumberNumberUnit: () => objectNumberApi.value?.getNumberUnit(),
  objectHeaderMetadataName: () => objectHeaderApi.value?.getMetadata().getName(),
  objectHeaderMetadataExportName: ui5ObjectHeaderMetadata.getName(),
  objectHeaderTitle: () => objectHeaderApi.value?.getTitle(),
  objectHeaderTooltipText: () => objectHeaderApi.value?.getTooltip_Text(),
  objectHeaderAriaLabelledBy: () => objectHeaderApi.value?.getAriaLabelledBy(),
  objectHeaderAriaDescribedBy: () => objectHeaderApi.value?.getAriaDescribedBy(),
  selectGetProperty: name => selectApi.value?.getProperty(name),
  selectMetadataName: () => selectApi.value?.getMetadata().getName(),
  selectMetadataItemsType: () => selectApi.value?.getMetadata().getAggregation('items')?.type,
  selectHasContent: () => selectApi.value?.hasContent(),
  selectIsControl: () => selectApi.value?.isA('sap.ui.core.Control'),
  selectGetVisible: () => selectApi.value?.getVisible(),
  selectSetVisible: value => selectApi.value?.setVisible(value),
  searchNextSelectItemByText: text => selectApi.value?.searchNextItemByText(text)?.text,
  selectSetProperty: (name, value) => selectApi.value?.setProperty(name, value),
  selectAddStyleClass: name => selectApi.value?.addStyleClass(name),
  selectHasStyleClass: name => selectApi.value?.hasStyleClass(name),
  selectFieldGroupIds: () => selectApi.value?.getFieldGroupIds(),
  checkSelectFieldGroupIds: value => selectApi.value?.checkFieldGroupIds(value),
  controlsBySelectFieldGroupId: value => selectApi.value?.getControlsByFieldGroupId(value),
  addSelectFieldGroupDependent: () => selectApi.value?.addDependent(selectFieldGroupDependent),
  selectFieldGroupControlIds: value => selectApi.value?.getControlsByFieldGroupId(value).map(control => control.getId()),
  setSelectFieldGroupIds: value => selectApi.value?.setFieldGroupIds(value),
  triggerSelectFieldGroup: ids => selectApi.value?.triggerValidateFieldGroup(ids),
  selectValidationGroups: () => selectValidationGroups.value,
  checkBoxSelected: () => checkBoxApi.value?.getSelected(),
  checkBoxToString: () => checkBoxApi.value?.toString(),
  checkBoxPartial: () => checkBoxApi.value?.getPartiallySelected(),
  setCheckBoxSelected: value => checkBoxApi.value?.setSelected(value),
  checkBoxVisible: () => checkBoxApi.value?.getVisible(),
  setCheckBoxVisible: value => checkBoxApi.value?.setVisible(value).getVisible(),
  checkBoxAddStyleClass: () => checkBoxApi.value?.addStyleClass('consumer-checkbox-style').hasStyleClass('consumer-checkbox-style'),
  checkBoxAccessibility: () => checkBoxApi.value?.getAccessibilityInfo(),
  checkBoxFieldGroupIds: () => checkBoxApi.value?.getFieldGroupIds(),
  checkCheckBoxFieldGroupIds: value => checkBoxApi.value?.checkFieldGroupIds(value),
  setCheckBoxFieldGroupIds: value => checkBoxApi.value?.setFieldGroupIds(value),
  triggerCheckBoxFieldGroup: ids => checkBoxApi.value?.triggerValidateFieldGroup(ids),
  addSelectAriaLabelledBy: value => selectApi.value?.addAriaLabelledBy(value),
  removeSelectAriaLabelledBy: value => selectApi.value?.removeAriaLabelledBy(value),
  removeAllSelectAriaLabelledBy: () => selectApi.value?.removeAllAriaLabelledBy(),
  setInputBaseEnabled: value => inputBaseApi.value?.setEnabled(value),
  getUnknownInputBaseProperty: () => inputBaseApi.value?.getProperty('unknown'),
  destroyInputBase: () => inputBaseApi.value?.destroy(),
  nextTick,
}
`)
  const uno = await createGenerator({ presets: [presetWind3()] })
  const { css: utilityCss } = await uno.generate('w-64 !w-64')
  await writeFile(path.join(consumerRoot, 'src/consumer-utilities.css'), utilityCss)

  const packageCss = await readFile(path.join(packageRoot, 'dist/style.css'), 'utf8')
  const packageFontFaces = packageCss.match(/@font-face\s*\{[^}]*\}/g) ?? []
  const packageFontUrls = packageFontFaces.flatMap((fontFace) => {
    return [...fontFace.matchAll(/url\(([^)]+)\)/g)]
      .map(([, value]) => value.replace(/["']/g, ''))
      .filter(value => !value.startsWith('data:'))
  })
  assert.ok(packageFontUrls.length > 0, 'package CSS declares external SAP Horizon fonts')
  for (const fontUrl of packageFontUrls) {
    assert.ok(fontUrl.startsWith('./fonts/'), `package font URL is relative to the package: ${fontUrl}`)
    await readFile(path.join(packageRoot, 'dist', path.normalize(fontUrl)))
  }
  const hasFontFace = (family, filename) => packageFontFaces.some((fontFace) => {
    const declaredFamily = fontFace.match(/font-family:\s*["']?([^;'"]+)/)?.[1]
    return declaredFamily === family && fontFace.includes(`./fonts/${filename}`)
  })
  assert.ok(hasFontFace('SAP-icons', 'SAP-icons.woff2'), 'core icon font ships beside the package CSS')
  assert.ok(hasFontFace('SAP-icons-TNT', 'SAP-icons-TNT.woff2'), 'TNT icon font ships beside the package CSS')
  const { sha256: reviewedFonts } = JSON.parse(await readFile(path.join(packageRoot, 'licenses/SAP-THEMING-FONT-SOURCES.json'), 'utf8'))
  const horizonFontUrls = new Set(packageFontUrls.filter(url => /^\.\/fonts\/72[-\w]*\.(?:woff2?|ttf|otf)$/i.test(url)))
  const reviewedFontUrls = new Set(Object.keys(reviewedFonts).map(filename => `./fonts/${filename}`))
  assert.deepEqual(horizonFontUrls, reviewedFontUrls, 'package CSS references the reviewed Horizon 72 and 72Mono font files')
  assert.doesNotMatch(packageCss, /\bBusinessSuiteInAppSymbols\.(?:woff2?|ttf|otf)\b/i, 'package CSS excludes the unverified Business Suite font')

  const outputDirectory = path.join(consumerRoot, 'dist')
  await writeFile(path.join(consumerRoot, 'src/list-types.ts'), `
import { Ui5DatePicker, Ui5List, Ui5ListBase, ui5ListBaseMetadata } from '@ui5-vue/components'
import type { Ui5DatePickerAssociation, Ui5DatePickerEventHandler, Ui5DatePickerPublicApi } from '@ui5-vue/components'
import { createJsonDateType } from '@ui5-vue/components'
import type { JsonDatePropertyType } from '@ui5-vue/components'
import type { Ui5ListBasePublicApi, Ui5ListGrowingDirection, Ui5ListHeaderLevel, Ui5ListMode, Ui5ListMultiSelectMode, Ui5ListProps, Ui5ListPublicApi, Ui5ListSeparators, Ui5ListSticky } from '@ui5-vue/components'
import { Ui5TimePicker } from '@ui5-vue/components'
import type { Ui5MaskInputRule, Ui5TimePickerEventListeners, Ui5TimePickerMaskMode, Ui5TimePickerProps, Ui5TimePickerPublicApi } from '@ui5-vue/components'

const datePicker: Ui5DatePickerPublicApi = new Ui5DatePicker()
const jsonDateType: JsonDatePropertyType = createJsonDateType({ source: { pattern: 'yyyy/MM/dd' }, pattern: 'dd.MM.yyyy', calendarType: 'Islamic' })
jsonDateType.getName()
jsonDateType.getFormatOptions().source?.pattern
jsonDateType.oOutputFormat?.oFormatOptions.calendarType
jsonDateType.oInputFormat?.parse('2026/04/15')
jsonDateType.oOutputFormat?.format(new Date(2026, 3, 15))
const datePickerHandler: Ui5DatePickerEventHandler<{ name: string }> = function (event, data) { this.name; event.getParameter('value'); data }
datePicker.attachLiveChange(datePickerHandler, { name: 'picker-listener' })
datePicker.attachEventOnce('change', { source: 'consumer' }, datePickerHandler, { name: 'picker-listener' })
datePicker.detachEvent('change', datePickerHandler, { name: 'picker-listener' })
datePicker.attachOpen(datePickerHandler, { name: 'picker-listener' }).fireOpen({ source: 'consumer' })
datePicker.detachOpen(datePickerHandler, { name: 'picker-listener' })
datePicker.fireEvent('custom', { value: 'consumer' }, true)
datePicker.bindProperty('required', '/settings/required').unbindProperty('required')
datePicker.bindValue({ path: '/settings/value' }).getBinding('value')?.getPath?.()
datePicker.unbindValue().isBound('value')
datePicker.bindAggregation('specialDates', { path: '/settings/ranges', factory: () => ({}) }).unbindAggregation('specialDates')
datePicker.clone('copy')
datePicker.placeAt(document.createElement('div'))
datePicker.setFormattedValueStateText('invalid date').getFormattedValueStateText()
datePicker.destroyFormattedValueStateText().useEnabledPropagator(false)
const datePickerAssociation: Ui5DatePickerAssociation = { getId: () => 'consumer-date-label' }
datePicker.addAriaLabelledBy(datePickerAssociation).addAriaDescribedBy('consumer-date-help')
datePicker.removeAriaLabelledBy(datePickerAssociation)
datePicker.removeAllAriaDescribedBy()
datePicker.setFieldGroupIds(['consumer-date-group']).checkFieldGroupIds('consumer-date-group')
datePicker.triggerValidateFieldGroup(['consumer-date-group'])

const base: Ui5ListBasePublicApi = new Ui5ListBase()
const list: Ui5ListPublicApi = new Ui5List()
const delegate = { onkeydown: (_event: KeyboardEvent) => {} }
const browserHandler = (event: Event) => event.preventDefault()
const props: Ui5ListProps = { mode: 'MultiSelect', sticky: ['HeaderToolbar'], showSeparators: 'Inner', dragDropConfig: [], fieldHelpDisplay: 'consumer-field-help' }
const direction: Ui5ListGrowingDirection = 'Downwards'
const headerLevel: Ui5ListHeaderLevel = 'H2'
const mode: Ui5ListMode = 'SingleSelect'
const multiSelectMode: Ui5ListMultiSelectMode = 'SelectAll'
const separators: Ui5ListSeparators = 'Between'
const sticky: Ui5ListSticky[] = ['InfoToolbar']
base.setGrowingDirection(direction).setHeaderLevel(headerLevel).setMode(mode).setShowSeparators(separators).setSticky(sticky)
base.allowTextSelection(false).getIdForLabel()
base.getInterface().getOriginInfo('headerText')
base.isDestroyed()
base.applySettings({ mode: 'MultiSelect', headerText: 'Consumer settings' })
base.toString()
base.prop('headerText')
base.prop('headerText', 'Consumer heading')
base.getAggregation('items')
base.bindAggregation('items', '/tasks', {}).getBindingInfo('items')
base.bindItems({ path: '/tasks', template: {} }).getBinding('items')
base.unbindItems(true).isBound()
base.addAggregation('items', { id: 'consumer-added-item' }).insertAggregation('items', { id: 'consumer-inserted-item' }, 0)
base.removeAggregation('items', 0)
base.removeAllAggregation('items')
base.setAggregation('noData', null).destroyAggregation('noData')
base.indexOfAggregation('items', { id: 'consumer-item' })
base.setAssociation('ariaLabelledBy', ['consumer-label']).addAssociation('ariaLabelledBy', 'consumer-description')
base.removeAssociation('ariaLabelledBy', 'consumer-label')
base.removeAllAssociation('ariaLabelledBy')
base.setFieldHelpDisplay({ getId: () => 'consumer-field-help' }).getFieldHelpDisplay()
base.setAssociation('fieldHelpDisplay', 'consumer-field-help').getAssociation('fieldHelpDisplay')
base.addEventDelegate(delegate).removeEventDelegate(delegate)
base.attachBrowserEvent('click keyup', browserHandler).detachBrowserEvent('click keyup', browserHandler)
base.findAggregatedObjects(true)
base.findElements()
base.getControlsByFieldGroupId('consumer-form')
base.getControlsByFieldGroup(['consumer-form'])
base.addDragDropConfig({ id: 'consumer-drop-config' }).insertDragDropConfig({ id: 'consumer-drop-config-2' }, 0)
base.removeDragDropConfig(0)
base.removeAllDragDropConfig()
list.setMultiSelectMode(multiSelectMode)
list.setBackgroundDesign('Transparent')
const timePicker: Ui5TimePickerPublicApi = new Ui5TimePicker()
const timePickerRule: Ui5MaskInputRule = { maskFormatSymbol: '9', regex: '[0-9]' }
const timePickerMaskMode: Ui5TimePickerMaskMode = 'Enforce'
const timePickerProps: Ui5TimePickerProps = { value: '09:30', mask: '99:99', maskMode: timePickerMaskMode, placeholderSymbol: '_', rules: [timePickerRule], hideInput: false }
const timePickerListeners: Ui5TimePickerEventListeners = { 'onUpdate:value': value => value, 'onUpdate:maskMode': value => value }
timePicker.setMinutesStep(5).setSecondsStep(10).setSupport2400(true).setShowCurrentTimeButton(true)
timePicker.setMask('99:99').setMaskMode(timePickerMaskMode).setPlaceholderSymbol('_').addRule(timePickerRule).setHideInput(true)
timePicker.getRules().forEach(rule => timePicker.indexOfRule(rule))
timePicker.openBy(document.body)
timePicker.setEnabled(false).getEnabled()
void [props, ui5ListBaseMetadata, timePickerProps, timePickerListeners]
`)
  await writeFile(path.join(consumerRoot, 'tsconfig.list-types.json'), JSON.stringify({
    compilerOptions: { target: 'ESNext', lib: ['DOM', 'ESNext'], module: 'ESNext', moduleResolution: 'Bundler', strict: true, skipLibCheck: true, noEmit: true, types: [] },
    include: ['src/list-types.ts'],
  }))
  await execFileAsync('pnpm', ['exec', 'vue-tsc', '--project', path.join(consumerRoot, 'tsconfig.list-types.json')], { cwd: packageRoot, shell: process.platform === 'win32' })
  await build({
    configFile: false,
    root: consumerRoot,
    logLevel: 'warn',
    resolve: {
      alias: {
        vue: path.resolve(packageRoot, 'node_modules/vue/dist/vue.esm-bundler.js'),
      },
    },
    build: {
      outDir: outputDirectory,
      emptyOutDir: true,
      cssMinify: false,
    },
  })

  const html = await readFile(path.join(outputDirectory, 'index.html'), 'utf8')
  const entryPath = html.match(/src="([^"]+\.js)"/)?.[1]
  assert.ok(entryPath, 'consumer build emits an ESM entry')
  const assetDirectory = path.join(outputDirectory, 'assets')
  const cssFiles = (await readdir(assetDirectory)).filter(file => file.endsWith('.css'))
  assert.ok(cssFiles.length > 0, 'consumer build includes package and utility styles')
  const css = (await Promise.all(cssFiles.map(file => readFile(path.join(assetDirectory, file), 'utf8')))).join('\n')
  assert.match(css, /sapMInputBase/, 'consumer stylesheet includes the SAP Horizon input styles')
  assert.match(css, /\.sapUiCalHead button[^{]*\{[^}]*background-color:var\(--sapButton_Lite_Background\)/, 'consumer stylesheet includes the SAP unified Calendar navigation-button styles')
  assert.match(css, /\.sapUiCalItem[^{]*\{[^}]*cursor:pointer/, 'consumer stylesheet includes the SAP unified Calendar date-cell styles')
  assert.match(css, /\.w-64\s*\{[^}]*width:\s*16rem/, 'consumer utility stylesheet includes the Tailwind-compatible width utility')
  assert.match(css, /\.\\!w-64\s*\{[^}]*width:\s*16rem\s*!important/, 'consumer utility stylesheet includes an important Tailwind-compatible width override')
  assert.match(css, /@font-face[^}]*72full/, 'consumer stylesheet includes extended SAP Horizon font faces')

  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="app"></div></body></html>', { url: 'http://localhost/', pretendToBeVisual: true })
  // A desktop browser: jsdom defines the touch event handlers, which sap.ui.Device reads as touch support and,
  // without a tablet, as a phone (TimePicker and other pickers would then open full-screen phone dialogs).
  for (let target = dom.window; target; target = Object.getPrototypeOf(target)) {
    if (Object.hasOwn(target, 'ontouchstart'))
      delete target.ontouchstart
  }
  const browserGlobals = ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'SVGSVGElement', 'DOMParser', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'MutationObserver', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'navigator', 'fetch', 'CSS']
  const previousGlobals = new Map(browserGlobals.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
  try {
    for (const name of browserGlobals) {
      Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] })
    }
    Object.defineProperty(globalThis, 'CSS', {
      configurable: true,
      value: { escape: value => value.replace(/[^\w-]/g, character => `\\${character}`) },
    })
    Object.defineProperty(globalThis, 'fetch', {
      configurable: true,
      value: async () => new Response('<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>'),
    })
    const style = dom.window.document.createElement('style')
    style.textContent = css
    dom.window.document.head.append(style)
    await import(pathToFileURL(path.join(outputDirectory, entryPath.replace(/^\//, ''))).href)
    const apiContract = dom.window.__ui5ConsumerApiContract
    assert.equal(apiContract.carouselMetadataName, 'sap.m.Carousel', 'built Carousel exposes SAP metadata')
    assert.deepEqual(apiContract.carouselCustomLayoutApi(), { sameLayout: true, activePage: 'consumer-carousel-two' }, 'built Carousel exposes custom layout aggregation and VisiblePages navigation APIs')
    assert.ok(dom.window.document.querySelector('#consumer-smoke-button.sapMBtn'), 'built package exports and mounts Button')
    assert.equal(apiContract.gridTableMetadataName, 'sap.ui.table.Table', 'built package exports GridTable with pinned SAP metadata')
    assert.equal(apiContract.gridTableRowCount, 1, 'built GridTable renders its consumer row')
    assert.equal(apiContract.tableColumnMetadataName, 'sap.ui.table.Column', 'built package exports TableColumn with pinned SAP metadata')
    assert.equal(apiContract.tableColumnDefaultWidth, '', 'built TableColumn exposes the UI5 default width')
    assert.equal(apiContract.tableColumnSetWidth(), '12rem', 'built TableColumn exposes the generated width setter')
    assert.equal(apiContract.tableColumnRenderedHeader(), 'Product', 'built TableColumn renders inside GridTable')
    assert.equal(apiContract.sapMColumnMetadataName, 'sap.m.Column', 'built package exports the sap.m.Column descriptor')
    assert.equal(apiContract.sapMColumnMinScreenWidth, 'Tablet', 'built sap.m.Column exposes its responsive property setter')
    assert.equal(apiContract.sapMColumnTooltipText, 'Product column tooltip', 'built sap.m.Column exposes the inherited Element tooltip API')
    assert.equal(apiContract.responsiveTableHeader(), 'Product', 'built package renders a responsive Table header')
    assert.equal(apiContract.responsiveTableCell(), 'Consumer product', 'built package renders a responsive Table row through the consumer API')
    assert.equal(apiContract.buttonMetadataName(), 'sap.m.Button', 'built Button exposes SAP metadata')
    const datePickerRoot = dom.window.document.querySelector('#consumer-smoke-date-picker')
    assert.equal(apiContract.datePickerMetadataName, 'sap.m.DatePicker', 'built DatePicker exposes SAP metadata')
    assert.deepEqual(apiContract.datePickerInheritedHelpers(), { id: 'consumer-smoke-date-picker', focusable: false, originInfo: null, selectionPrevented: true, preferResult: undefined }, 'built DatePicker exposes inherited Element and InputBase interaction helpers for a hidden input')
    assert.deepEqual(await apiContract.datePickerManagedObjectMethods(), { placeholder: 'Managed settings', required: true, unknown: undefined, clicks: 1, before: 1, after: 1 }, 'built DatePicker exposes settings, browser event, and delegate APIs')
    assert.deepEqual(apiContract.datePickerModelContextApi(), { model: 'consumer model', hasModel: true, ownModels: ['consumer'], path: '/consumer/0/items/0', bindingPath: '/consumer/0/items/0', objectId: 7 }, 'built DatePicker exposes inherited ManagedObject model/context APIs')
    assert.deepEqual(apiContract.datePickerPropertyBindingApi(), { initial: true, bindingPath: '/required', updated: false, bound: true, unbound: false }, 'built DatePicker exposes inherited property/value binding APIs')
    assert.equal(apiContract.datePickerHideInput, true, 'built DatePicker exposes the hideInput property')
    assert.deepEqual(apiContract.datePickerTooltipAndStyleApi(), { initial: { tooltip: 'Consumer date picker help', fieldHelp: 'consumer-date-help' }, updated: { tooltip: 'Updated consumer date help', hasClass: true }, removed: true }, 'built DatePicker exposes tooltip, field-help and style-class APIs')
    assert.deepEqual(await apiContract.datePickerCustomDataApi(), { initial: { 'consumer-initial': 'custom-value' }, live: { value: 'live-value', attribute: 'live-value' }, removed: 'live-value', remaining: 1 }, 'built DatePicker exposes inherited CustomData and data APIs')
    assert.deepEqual(apiContract.datePickerManagedAggregations(), { parent: null, isA: true, layout: 'consumer-layout', dependent: 'consumer-dependent', dragConfig: 'consumer-drag-config', aggregated: ['consumer-date-customdata', 'consumer-layout', 'consumer-dependent', 'consumer-drag-config'], ownership: ['layoutData', 'dependents', 'dragDropConfig'] }, 'built DatePicker exposes inherited managed-child aggregations and traversal APIs')
    assert.ok(datePickerRoot?.classList.contains('sapMDatePickerHiddenInput'), 'built DatePicker applies the SAP hidden-input class')
    assert.deepEqual(apiContract.datePickerEventProviderApi(), [{ context: 'consumer listener', data: { source: 'package' }, type: 'consumerProbe', value: 'first', sourceId: 'sap.m.DatePicker' }], 'built DatePicker exposes EventProvider one-shot, data, listener-context, and event-object semantics')
    const datePickerOpener = dom.window.document.createElement('button')
    datePickerOpener.setAttribute('aria-haspopup', 'dialog')
    dom.window.document.body.append(datePickerOpener)
    apiContract.datePickerOpenBy(datePickerOpener)
    await apiContract.nextTick()
    assert.deepEqual(apiContract.datePickerNavigateEvent(), {
      dateRange: { startDate: new Date(2026, 2, 16), endDate: new Date(2026, 3, 26) },
      afterPopupOpened: true,
    }, 'built DatePicker fires the OpenUI5 navigate event with its visible date range')
    assert.equal(apiContract.datePickerAfterOpenCount(), 1, 'built DatePicker fires afterValueHelpOpen')
    const datePickerPopup = dom.window.document.querySelector('.ui5-vue-datepicker-popup')
    assert.ok(datePickerPopup, 'built DatePicker opens by an external DOM reference')
    const datePickerPopupLabelId = datePickerPopup.getAttribute('aria-labelledby')
    assert.equal(datePickerPopup.getAttribute('role'), 'dialog', 'built DatePicker popup exposes dialog semantics')
    assert.equal(dom.window.document.getElementById(datePickerPopupLabelId)?.textContent, 'Choose Date for Select', 'built DatePicker popup references its localized accessible name')
    assert.equal(datePickerRoot.querySelector('.ui5-datepicker-trigger')?.getAttribute('aria-label'), 'Open Picker', 'built DatePicker localizes its picker trigger name')
    assert.ok(datePickerPopup.querySelector('.sapUiCalMonthView.sapUiCalMonthSecType [data-date="2026-04-16"] .sapUiCalItemSecText')?.textContent, 'built DatePicker renders secondary calendar day values')
    assert.ok(datePickerPopup.querySelector('[data-date="2026-04-16"].sapUiCalItemType03'), 'built DatePicker applies SAP special-date type classes')
    const datePickerInitialInputValue = datePickerRoot.querySelector('input')?.value
    datePickerPopup.querySelector('[data-date="2026-04-16"]')?.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
    await apiContract.nextTick()
    assert.equal(datePickerRoot.querySelector('input')?.value, datePickerInitialInputValue, 'built DatePicker keeps the current field value until showFooter confirmation')
    datePickerPopup.querySelector('.ui5-vue-datepicker-footer .sapMBtnEmphasized')?.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
    await apiContract.nextTick()
    assert.equal(dom.window.document.activeElement, datePickerOpener, 'built hidden-input DatePicker returns focus to the external opener after selection')
    assert.equal(apiContract.datePickerAfterCloseCount(), 1, 'built DatePicker fires afterValueHelpClose')
    assert.deepEqual(apiContract.datePickerBusyApi(), { blocked: true, busy: true, delay: 0, size: 'Large' }, 'built DatePicker exposes inherited Control blocked and busy APIs')
    await apiContract.nextTick()
    assert.equal(datePickerRoot.querySelector('.sapUiLocalBusyIndicator')?.classList.contains('sapUiLocalBusyIndicatorSizeBig'), true, 'built DatePicker renders the configured inherited busy indicator')
    assert.equal(apiContract.datePickerSetBusy(false), false, 'built DatePicker clears inherited busy state through its fluent API')
    await apiContract.nextTick()
    assert.equal(datePickerRoot.querySelector('.sapUiLocalBusyIndicator'), null, 'built DatePicker removes the busy indicator when busy clears')
    assert.equal(apiContract.datePickerShowFooter, true, 'built DatePicker exposes showFooter')
    assert.equal(apiContract.datePickerSetHideInput(false), false, 'built DatePicker exposes fluent hideInput setter')
    await apiContract.nextTick()
    assert.equal(datePickerRoot?.classList.contains('sapMDatePickerHiddenInput'), false, 'built DatePicker updates its rendered hideInput state')
    assert.equal(apiContract.datePickerSetShowFooter(false), false, 'built DatePicker exposes fluent showFooter setter')
    assert.equal(apiContract.datePickerShowToday, false, 'built DatePicker exposes showCurrentDateButton')
    assert.equal(apiContract.datePickerCalendarWeekNumbering, 'ISO_8601', 'built DatePicker exposes the configured CalendarWeekNumbering')
    assert.equal(apiContract.datePickerSetCalendarWeekNumbering('WesternTraditional'), 'WesternTraditional', 'built DatePicker exposes fluent CalendarWeekNumbering setters')
    assert.equal(apiContract.datePickerGetDisplayFormatType(), 'Islamic', 'built DatePicker exposes displayFormatType')
    assert.equal(apiContract.datePickerSetDisplayFormatType('Persian'), 'Persian', 'built DatePicker exposes fluent displayFormatType setters')
    assert.equal(apiContract.datePickerSecondaryCalendarType, 'Gregorian', 'built DatePicker exposes its secondaryCalendarType')
    assert.equal(apiContract.datePickerSetSecondaryCalendarType('Persian'), 'Persian', 'built DatePicker exposes fluent secondaryCalendarType setters')
    assert.equal(apiContract.datePickerSetMinDate(new Date(2026, 3, 17)), 17, 'built DatePicker exposes fluent minDate setters')
    assert.equal(apiContract.datePickerSetMaxDate(new Date(2026, 3, 20)), 20, 'built DatePicker exposes fluent maxDate setters')
    assert.equal(apiContract.datePickerGetInitialFocusedDateValue(), null, 'built DatePicker defaults initialFocusedDateValue to null')
    assert.equal(apiContract.datePickerSetInitialFocusedDateValue(new Date(2026, 3, 15)), 15, 'built DatePicker exposes its fluent initial focus date setter')
    assert.equal(apiContract.datePickerSetDisplayFormatType(''), '', 'built DatePicker restores the locale calendar for formatting')
    assert.equal(apiContract.datePickerGetFormFormattedValue(), 'Apr 16, 2026', 'built DatePicker exposes the inherited semantic-form value in display format')
    assert.deepEqual(apiContract.datePickerFormContract(), ['value', ['value'], false], 'built DatePicker implements the inherited semantic-form contract')
    assert.equal(apiContract.datePickerGetDisplayFormat(), '', 'built DatePicker exposes the SAP empty displayFormat default')
    assert.equal(apiContract.datePickerSetDisplayFormat('long'), 'long', 'built DatePicker exposes fluent displayFormat setters')
    assert.equal(apiContract.datePickerGetValueFormat(), '', 'built DatePicker exposes the empty valueFormat default')
    assert.equal(apiContract.datePickerSetValueFormat('yyyy-MM-dd'), 'yyyy-MM-dd', 'built DatePicker exposes fluent valueFormat setters')
    assert.equal(apiContract.datePickerGetDateValue(), 16, 'built DatePicker tracks the committed dateValue')
    assert.equal(apiContract.datePickerSetDateValue(new Date(2026, 3, 20)), 20, 'built DatePicker exposes the inherited dateValue setter')
    assert.equal(apiContract.datePickerSetDateValue(new Date(2026, 3, 16)), 16, 'built DatePicker keeps dateValue and string value synchronized')
    assert.equal(apiContract.datePickerGetValue(), '2026-04-16', 'built DatePicker exposes the inherited value getter')
    assert.equal(apiContract.datePickerSetValue('2026-04-18'), '2026-04-18', 'built DatePicker exposes the inherited value setter')
    assert.equal(apiContract.datePickerGetDateValue(), 18, 'built DatePicker parses value into dateValue')
    assert.equal(apiContract.datePickerSetValue('not-a-date'), 'not-a-date', 'built DatePicker preserves invalid programmatic input')
    assert.equal(apiContract.datePickerGetDateValue(), null, 'built DatePicker clears dateValue for invalid text')
    assert.equal(apiContract.datePickerSetValue(''), '', 'built DatePicker accepts an empty value')
    assert.equal(apiContract.datePickerSetValue('2026-04-16'), '2026-04-16', 'built DatePicker restores the original bounded date')
    assert.equal(apiContract.datePickerSetWidth('24rem'), '24rem', 'built DatePicker exposes fluent width setters')
    assert.equal(apiContract.datePickerIsValidValue(), false, 'built DatePicker invalidates a selected date outside configured bounds')
    assert.equal(apiContract.datePickerGetLegend(), 'consumer-smoke-calendar-legend', 'built DatePicker exposes its legend association')
    assert.equal(apiContract.datePickerSetLegend(null), null, 'built DatePicker exposes fluent legend association setters')
    assert.deepEqual(apiContract.datePickerAriaAssociations(), { labelledBy: ['consumer-date-label'], describedBy: ['consumer-date-help'] }, 'built DatePicker exposes inherited ARIA association APIs')
    assert.deepEqual(apiContract.datePickerFieldGroups(), { ids: ['consumer-date-group', 'consumer-shipping-group'], matches: true }, 'built DatePicker exposes inherited field-group APIs')
    assert.deepEqual(await apiContract.datePickerVisibility(), { hidden: false, placeholder: true, shown: true }, 'built DatePicker exposes inherited Control visibility and SAP hidden placeholder')
    assert.deepEqual(apiContract.datePickerElementApi(), { id: 'consumer-smoke-date-picker', domId: 'consumer-smoke-date-picker', inputId: 'consumer-smoke-date-picker-inner', focusId: 'consumer-smoke-date-picker-inner', labelId: 'consumer-smoke-date-picker-inner', labelable: true }, 'built DatePicker exposes inherited Element and InputBase DOM APIs')
    assert.deepEqual(await apiContract.datePickerInputBaseProperties(), { enabled: false, editable: false, required: true, name: 'consumer-delivery-date', placeholder: 'Delivery date', disabled: true, readonly: true, nativeName: 'consumer-delivery-date', nativePlaceholder: 'Delivery date' }, 'built DatePicker exposes inherited InputBase property APIs')
    assert.deepEqual(await apiContract.datePickerValueStateProperties(), { showValueStateMessage: true, valueState: 'Error', valueStateText: 'Enter a valid date', textAlign: 'Center', textDirection: 'LTR', rootHasState: true, wrapperHasError: true, invalid: 'true', errorMessage: 'consumer-smoke-date-picker-message-sr', textAlignStyle: 'center', messageDisabled: true }, 'built DatePicker exposes inherited InputBase value-state and text-direction properties')
    assert.equal(apiContract.datePickerSpecialDateCount, 1, 'built DatePicker exposes its DateTypeRange aggregation')
    assert.deepEqual(apiContract.datePickerSpecialDateRoundTrip(), { index: 2, count: 3, removedType: 'Type04', remaining: 2 }, 'built DatePicker exposes the special-date aggregation lifecycle')
    assert.equal(apiContract.datePickerSetToday(true), true, 'built DatePicker exposes the UI5 current-date setter alias')
    await apiContract.nextTick()
    apiContract.datePickerOpenBy(datePickerOpener)
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('.ui5-vue-datepicker-popup .sapUiCalHead .sapUiCalHeadToday'), 'built DatePicker renders its Today button after the UI5 setter alias')
    assert.equal(apiContract.popoverMetadataName(), 'sap.m.Popover', 'built Popover exposes SAP metadata')
    assert.equal(apiContract.popoverVisible(), true, 'built Popover defaults inherited Control visibility to true')
    assert.deepEqual(apiContract.setPopoverVisible(), [false, true], 'built Popover exposes inherited Control visibility getter and setter')
    assert.equal(apiContract.popoverIdForLabel(), 'consumer-smoke-popover', 'built Popover exposes inherited label target ID')
    assert.equal(apiContract.popoverToString(), 'Element sap.m.Popover#consumer-smoke-popover', 'built Popover exposes inherited Element string representation')
    assert.equal(apiContract.popoverAllowTextSelection(), 'consumer-smoke-popover', 'built Popover exposes inherited text selection API')
    assert.equal(apiContract.popoverTooltip(), 'Consumer popover tooltip', 'built Popover exposes inherited Element tooltip')
    assert.equal(apiContract.setPopoverTooltip(), 'Updated popover tooltip', 'built Popover exposes inherited Element tooltip setter')
    assert.deepEqual(apiContract.popoverFieldGroupIds(), ['consumer-popover-form'], 'built Popover exposes inherited fieldGroupIds')
    assert.equal(apiContract.popoverCheckFieldGroupIds('consumer-popover-form'), true, 'built Popover checks inherited field group membership')
    assert.deepEqual(apiContract.popoverFireValidateFieldGroup(['consumer-popover-form']).parameters.fieldGroupIds, ['consumer-popover-form'], 'built Popover fires inherited validateFieldGroup')
    assert.equal(apiContract.popoverAttachValidateFieldGroup(['consumer-popover-form']).data, 'consumer validation data', 'built Popover attaches and detaches inherited validateFieldGroup listeners')
    assert.deepEqual(apiContract.popoverLifecycleEventMethods(), Array.from({ length: 8 }).fill('function'), 'built Popover exposes SAP lifecycle event attach and detach methods')
    assert.deepEqual(apiContract.popoverBrowserEventMethods(), ['function', 'function'], 'built Popover exposes inherited browser event methods')
    assert.equal(apiContract.popoverAddStyleClass(), true, 'built Popover exposes inherited style-class methods')
    assert.equal(apiContract.popoverPlacement(), 'Bottom', 'built Popover exposes the PlacementType getter')
    assert.equal(apiContract.popoverTitle(), 'Consumer details', 'built Popover exposes the title getter')
    assert.equal(apiContract.setPopoverTitle(), 'Updated consumer title', 'built Popover applies the title setter')
    assert.equal(apiContract.setPopoverShowHeader(), false, 'built Popover applies the showHeader setter')
    assert.equal(apiContract.setPopoverModal(), true, 'built Popover applies the modal setter')
    assert.equal(apiContract.setPopoverContentWidth(), '360px', 'built Popover applies the contentWidth setter')
    assert.equal(apiContract.setPopoverOffsetX(), 12, 'built Popover applies the offsetX setter')
    // bounce is declared with defaultValue null; ManagedObject resolves a null default to the type default (boolean: false).
    assert.equal(apiContract.popoverBounceDefault(), false, 'built Popover resolves the deprecated bounce default like ManagedObject#getProperty')
    assert.equal(apiContract.setPopoverBounce(), true, 'built Popover exposes the deprecated bounce setter')
    assert.equal(apiContract.setPopoverPlacement(), 'HorizontalPreferredLeft', 'built Popover exposes the PlacementType setter')
    assert.deepEqual(apiContract.popoverAddAriaLabelledBy(), ['consumer-popover-label'], 'built Popover exposes the ARIA association API')
    assert.equal(apiContract.popoverAriaLabelledByMetadata(), true, 'built Popover reflects the ariaLabelledBy association in metadata')
    assert.equal(apiContract.popoverEnableScrolling(), true, 'built Popover exposes the deprecated enableScrolling getter')
    assert.equal(apiContract.setPopoverEnableScrolling(), false, 'built Popover maps enableScrolling to both scroll directions')
    assert.equal(apiContract.popoverEnableScrollingDeprecated(), true, 'built Popover marks enableScrolling deprecated in metadata')
    assert.equal(apiContract.popoverInitialFocusAggregation(), false, 'built Popover exposes initialFocus as a singular aggregation')
    assert.equal(apiContract.popoverInitialFocusAssociation(), undefined, 'built Popover does not misclassify initialFocus as an association')
    assert.equal(apiContract.popoverInitialFocus(), null, 'built Popover exposes the initialFocus getter')
    assert.equal(apiContract.setPopoverInitialFocus(), 'consumer-popover-focus', 'built Popover exposes the initialFocus setter')
    assert.equal(apiContract.popoverContentAggregation(), true, 'built Popover exposes its multiple content aggregation')
    assert.deepEqual(apiContract.popoverGenericAggregationLifecycle(), [2, 1, 'consumer-popover-generic-first', 1, 0], 'built Popover exposes generic aggregation insert/add/index/remove/removeAll/destroy methods')
    assert.deepEqual(apiContract.popoverLayoutDataLifecycle(), [true, null], 'built Popover exposes inherited layoutData aggregation methods')
    assert.equal(apiContract.setPopoverContent(), 'span', 'built Popover accepts Vue VNodes in its content aggregation')
    assert.equal(apiContract.setPopoverCustomHeader(), 'h2', 'built Popover exposes its customHeader aggregation')
    assert.equal(apiContract.setPopoverSubHeader(), 'div', 'built Popover exposes its subHeader aggregation')
    assert.equal(apiContract.setPopoverFooter(), 'div', 'built Popover exposes its footer aggregation')
    assert.equal(apiContract.setPopoverBeginButton(), 'button', 'built Popover exposes its beginButton aggregation')
    assert.deepEqual(apiContract.setPopoverLeftButton(), ['consumer-legacy-left-button', 'button'], 'built Popover maps deprecated leftButton association to beginButton')
    assert.deepEqual(apiContract.setPopoverRightButton(), ['consumer-legacy-right-button', 'button'], 'built Popover maps deprecated rightButton association to endButton')
    assert.equal(apiContract.setPopoverEndButton(), 'button', 'built Popover exposes its endButton aggregation')
    assert.equal(apiContract.buttonText(), 'Consumer Button', 'built Button exposes its text API')
    assert.equal(apiContract.buttonAccessKey(), 'c', 'built Button exposes the text-derived access key')
    assert.equal(apiContract.buttonSetText('Submit'), 'Submit', 'built Button applies its imperative text setter')
    await apiContract.nextTick()
    assert.equal(apiContract.buttonRenderedText(), 'Submit', 'built Button setter updates rendered content')
    assert.equal(apiContract.buttonAccessKey(), 's', 'built Button updates its access key when text changes')
    assert.equal(apiContract.buttonSetHighlightAccKeysRef(true), true, 'built Button exposes its hidden access-key highlight property')
    await apiContract.nextTick()
    assert.equal(apiContract.buttonAccessKeyHighlightClass(), true, 'built Button renders the access-key highlight class')
    const notificationList = dom.window.document.querySelector('#consumer-smoke-notification-list')
    assert.ok(notificationList?.querySelector('ul.sapMListItems[role="list"]'), 'built package exports and mounts NotificationList with a list role')
    assert.ok(notificationList?.querySelector('#consumer-smoke-notification-item.sapMNLI'), 'built NotificationList renders NotificationListItem from data')
    assert.ok(notificationList?.querySelector('#consumer-smoke-notification-group.sapMNLGroup'), 'built NotificationList renders NotificationListGroup from data')
    assert.equal(apiContract.notificationListMetadataName, 'sap.m.NotificationList', 'built NotificationList exposes SAP metadata')
    assert.equal(apiContract.notificationListItemMetadataName, 'sap.m.NotificationListItem', 'built package exports NotificationListItem metadata')
    assert.equal(apiContract.notificationListGroupMetadataName, 'sap.m.NotificationListGroup', 'built package exports NotificationListGroup metadata')
    assert.equal(apiContract.notificationListItemCount, 2, 'built NotificationList exposes its items aggregation')
    assert.equal(apiContract.notificationListGroupExported, true, 'built package exports NotificationListGroup')
    const timePicker = dom.window.document.querySelector('#consumer-smoke-time-picker')
    assert.ok(timePicker?.querySelector('input.sapMInputBaseInner'), 'built package exports and mounts TimePicker from the consumer entry')
    assert.equal(apiContract.timePickerMetadataName, 'sap.m.TimePicker', 'built TimePicker exposes SAP metadata')
    // TimePicker#onBeforeRendering shows the value-help icon while editable (disabled included) and hides it when read-only.
    assert.deepEqual(await apiContract.timePickerInputBaseApi(), { initial: { enabled: true, parentId: 'consumer-smoke-time-picker' }, disabled: { input: true, icon: true }, readOnly: { input: true, icon: false }, reenabled: { enabled: true, input: false, icon: true } }, 'built TimePicker forwards inherited InputBase methods and synchronizes enabled/editable state')
    assert.deepEqual(apiContract.timePickerDateTimeFieldFormApi(), { displayFormatType: null, formattedValue: '09:30' }, 'built TimePicker exposes DateTimeField form-format APIs')
    assert.deepEqual(apiContract.timePickerStepApi(), { minutesStep: 5, secondsStep: 10, support2400: true, showCurrentTimeButton: true }, 'built TimePicker exposes its picker step and support APIs')
    // TimeSemanticMaskHelper adds its hour (h) and minute/second (5) rules before the consumer rule from props and the added one.
    assert.deepEqual(apiContract.timePickerMaskApi(), { mask: '99:99', mode: 'Enforce', placeholder: '*', rules: 4, index: 3 }, 'built TimePicker exposes mask settings and rule aggregation APIs')
    assert.deepEqual(await apiContract.timePickerHideInputApi(), { hideInput: true, open: true, position: 'left: 40px; top: 45px;' }, 'built TimePicker can open by an external trigger when its input is hidden')
    assert.deepEqual(apiContract.timePickerInvalidValueApi(), { value: '25:90', dateValue: null, formattedValue: '' }, 'built TimePicker clears DateTimeField dateValue after an invalid programmatic value')
    assert.deepEqual(apiContract.timePickerInvalidDateApi(), { preservesDateObject: true, value: '', formattedValue: '' }, 'built TimePicker accepts DateTimeField Date objects with invalid timestamps')
    assert.deepEqual(apiContract.timePickerSetDisplayFormat(), { displayFormat: 'h:mm a', formattedValue: '9:30 AM', value: '09:30' }, 'built TimePicker exposes the inherited displayFormat setter')
    assert.deepEqual(apiContract.timePickerDateValueFormatApi(), { valueFormat: 'HH-mm-ss', parsed: [10, 15, 30], value: '14-05-09', dateValue: [14, 5, 9] }, 'built TimePicker synchronizes the DateTimeField valueFormat and dateValue APIs')
    assert.deepEqual(apiContract.timePickerTypedValueBindingApi(), { initial: '10:15', modelAfterInput: [11, 45], rebound: '14:20', unboundValue: '' }, 'built TimePicker formats, parses and rebinds a typed model value')
    assert.deepEqual(apiContract.timePickerInitialFocusApi(), { initialFocusedDateValue: [13, 45], value: '09:30' }, 'built TimePicker exposes initialFocusedDateValue without changing its value')
    // The German medium time pattern (HH:mm:ss) is TimePicker's default display format for de-DE.
    assert.deepEqual(await apiContract.timePickerLocaleApi(), { localeId: 'de-DE', value: '09:30', formattedValue: '09:30:00' }, 'built TimePicker refreshes locale formatting while preserving its value')
    assert.deepEqual(apiContract.timePickerLiveChangeApi(), { receiver: 'listener', observed: { value: '10:00', previousValue: '09:30', data: { source: 'package' }, target: true }, lifecycle: ['afterValueHelpOpen', 'afterValueHelpClose'] }, 'built TimePicker exposes the inherited DateTimeField event APIs')
    assert.ok(dom.window.document.querySelector('#consumer-smoke-date-time-picker'), 'built package exports and mounts DateTimePicker')
    assert.equal(apiContract.dateTimePickerMetadataName, 'sap.m.DateTimePicker', 'built DateTimePicker exposes SAP metadata')
    assert.equal(apiContract.calendarMetadataName, 'sap.ui.unified.Calendar', 'built Calendar exposes SAP metadata')
    const calendarMonth = dom.window.document.querySelector('#consumer-smoke-calendar--Month0')
    const calendarDay = calendarMonth?.querySelector('.sapUiCalItem[data-sap-day]')
    assert.ok(calendarDay, 'built Calendar renders date cells with the OpenUI5 data-sap-day attribute')
    assert.match(calendarDay.id, /^consumer-smoke-calendar--Month0-\d{8}$/, 'built Calendar date cell ID follows the MonthRenderer format')
    assert.equal(calendarDay.id.slice(-8), calendarDay.getAttribute('data-sap-day'), 'built Calendar date ID and data-sap-day share the same yyyyMMdd value')
    const calendarWeekNumber = calendarMonth?.querySelector('.sapUiCalWeekNum')
    assert.ok(calendarWeekNumber, 'built Calendar renders week-number row headers')
    assert.match(calendarWeekNumber.id, /^consumer-smoke-calendar--Month0-WNum-\d+$/, 'built Calendar week-number ID follows the MonthRenderer format')
    assert.equal(calendarWeekNumber.getAttribute('aria-labelledby'), `consumer-smoke-calendar-calendarWeekDescription ${calendarWeekNumber.id}`, 'built Calendar labels week numbers with localized hidden text and their number')
    assert.equal(apiContract.calendarDragDropConfig(), true, 'built Calendar exposes inherited dragDropConfig aggregation APIs')
    assert.deepEqual(apiContract.calendarTraversal(), { elements: ['ui5-custom-data-1', 'consumer-calendar-child', 'ui5-date-range-1'], fieldGroup: ['consumer-calendar-child'] }, 'built Calendar exposes inherited aggregation traversal and field-group APIs')
    assert.deepEqual(apiContract.calendarModelContext(), { model: true, ownModel: true, contextPath: '/calendar' }, 'built Calendar exposes inherited model and binding context APIs')
    assert.deepEqual(apiContract.calendarObjectBinding(), { path: '/calendar', title: 'Consumer calendar context' }, 'built Calendar exposes object binding and JSON model context lookup')
    assert.deepEqual(apiContract.calendarPropertyBinding(), { months: 4, modelMonths: 4, bound: true, hasBinding: true }, 'built Calendar exposes two-way property binding APIs')
    assert.deepEqual(apiContract.calendarAggregationBinding(), { length: 1, path: '/disabledDates', bound: true }, 'built Calendar exposes aggregation list binding APIs')
    assert.equal(apiContract.calendarBrowserEvent(), 1, 'built Calendar exposes inherited browser event registration')
    assert.ok(apiContract.calendarEventDelegateAfterRender > 0, 'built Calendar notifies Element event delegates after rendering')
    assert.equal(apiContract.calendarIsDestroyed, false, 'built Calendar reports its initial lifecycle state')
    assert.equal(apiContract.calendarIdForLabel, 'consumer-smoke-calendar', 'built Calendar exposes Control.getIdForLabel')
    assert.equal(apiContract.calendarInterfaceId, 'consumer-smoke-calendar', 'built Calendar exposes Element.getInterface')
    assert.equal(apiContract.calendarToString, 'Element sap.ui.unified.Calendar#consumer-smoke-calendar', 'built Calendar exposes Element.toString')
    assert.equal(apiContract.calendarAllowTextSelection(false), 'consumer-smoke-calendar', 'built Calendar exposes Control.allowTextSelection')
    assert.equal(apiContract.calendarCustomDataIsA, true, 'built package exports the core CustomData value class')
    assert.equal(apiContract.calendarData()['consumer-initial'], 'custom-value', 'built Calendar exposes inherited customData values')
    assert.equal(apiContract.calendarCustomDataCount(), 1)
    assert.equal(apiContract.calendarCustomDataMetadataName, 'sap.ui.core.CustomData', 'built package exports CustomData metadata')
    assert.equal(apiContract.calendarLayoutDataSet(), true, 'built Calendar supports inherited layoutData aggregation')
    assert.equal(apiContract.calendarLayoutDataDestroy(), true, 'built Calendar destroys inherited layoutData')
    assert.equal(apiContract.calendarDependentLifecycle(), true, 'built Calendar manages inherited dependents lifecycle')
    apiContract.calendarDataSet()
    assert.equal(apiContract.calendarDataRead(), 'from-package', 'built Calendar exposes inherited data() reads and writes')
    await apiContract.nextTick()
    assert.equal(dom.window.document.querySelector('#consumer-smoke-calendar')?.getAttribute('data-consumer-written'), 'from-package', 'built Calendar serializes CustomData writeToDom values')
    assert.equal(apiContract.calendarVisible, true, 'built Calendar exposes inherited visibility')
    assert.deepEqual(apiContract.calendarFieldGroupIds, ['consumer-calendar-form'], 'built Calendar exposes inherited fieldGroupIds')
    assert.equal(apiContract.calendarTooltip, 'Consumer calendar help', 'built Calendar exposes inherited tooltip text')
    assert.equal(apiContract.calendarAddStyleClass(), true, 'built Calendar exposes inherited style-class APIs')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-calendar')?.classList.contains('consumer-calendar-custom'), true, 'built Calendar applies inherited style classes to its root')
    assert.equal(apiContract.calendarFireSelect(), 'consumer-smoke-calendar', 'built Calendar exposes fireSelect')
    assert.equal(apiContract.calendarFireCancel(), 'consumer-smoke-calendar', 'built Calendar exposes fireCancel')
    assert.equal(apiContract.calendarFireStartDateChange(), 'consumer-smoke-calendar', 'built Calendar exposes fireStartDateChange')
    assert.equal(apiContract.calendarFireWeekNumberSelect(), true, 'built Calendar returns the preventDefault result from fireWeekNumberSelect')
    const calendarEventProvider = apiContract.calendarEventProvider()
    assert.equal(calendarEventProvider.chainable, true, 'built Calendar generic fireEvent is chainable without preventDefault mode')
    assert.deepEqual(calendarEventProvider.received, ['consumer-custom', 9, { source: 'built consumer' }], 'built Calendar supports generic EventProvider data and attachEventOnce')
    assert.equal(apiContract.calendarFormatError(), 'consumer format error', 'built Calendar exposes inherited formatError event helpers')
    assert.equal(apiContract.calendarCheckFieldGroupIds(), true, 'built Calendar exposes inherited field-group checks')
    assert.equal(apiContract.calendarFireValidateFieldGroup(), 'consumer-smoke-calendar', 'built Calendar exposes inherited validateFieldGroup events')
    assert.equal(apiContract.calendarSetVisible(false), false, 'built Calendar exposes the inherited fluent visibility setter')
    await apiContract.nextTick()
    assert.equal(dom.window.document.querySelector('#consumer-smoke-calendar')?.classList.contains('sapUiHidden'), true, 'built Calendar hides its root for visible=false')
    assert.equal(apiContract.calendarSetVisible(true), true)
    assert.deepEqual(apiContract.calendarSetFieldGroupIds(['consumer-updated-form']), ['consumer-updated-form'])
    assert.equal(apiContract.calendarSetTooltip('Updated consumer help'), 'Updated consumer help')
    await apiContract.nextTick()
    assert.equal(dom.window.document.querySelector('#consumer-smoke-calendar')?.getAttribute('data-ui5-field-group-ids'), 'consumer-updated-form', 'built Calendar renders inherited field group IDs')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-calendar')?.getAttribute('title'), 'Updated consumer help', 'built Calendar renders inherited tooltip text')
    assert.equal(apiContract.calendarExportMetadataName, 'sap.ui.unified.Calendar', 'built Calendar metadata is exported')
    assert.equal(apiContract.calendarDateRangeMetadataName, 'sap.ui.unified.DateRange', 'built DateRange metadata is exported')
    assert.deepEqual(apiContract.calendarDateRangeApi(), {
      metadataName: 'sap.ui.unified.DateRange',
      id: 'consumer-calendar-week-days',
      chainable: true,
      startDate: new Date(2026, 3, 12),
      endDate: new Date(2026, 3, 18),
    }, 'built DateRange exposes SAP metadata and chainable date properties')
    assert.equal(apiContract.calendarBusy, false, 'built Calendar exposes inherited busy state')
    assert.equal(apiContract.calendarSetBusyDelay(0), 0, 'built Calendar exposes the inherited busy indicator delay')
    assert.equal(apiContract.calendarSetBusySize('Large'), 'Large', 'built Calendar exposes inherited busy size')
    assert.equal(apiContract.calendarSetBlocked(true), true, 'built Calendar exposes inherited blocked state')
    assert.equal(apiContract.calendarSetBlocked(false), false)
    assert.equal(apiContract.calendarSetBusy(true), true, 'built Calendar exposes inherited fluent busy state')
    assert.equal(apiContract.calendarSetBusy(false), false)
    assert.equal(apiContract.calendarLegendMetadataName, 'sap.ui.unified.CalendarLegend', 'built CalendarLegend exposes SAP metadata')
    assert.equal(apiContract.calendarLegendExportMetadataName, 'sap.ui.unified.CalendarLegend', 'built CalendarLegend metadata is exported')
    assert.equal(apiContract.calendarLegendItemCount, 1, 'built CalendarLegend exposes its item aggregation')
    assert.equal(apiContract.calendarStartDate, '2026-04-01', 'built Calendar exposes its displayed month')
    assert.equal(apiContract.calendarSetWidth(), '36rem', 'built Calendar exposes the fluent width property API')
    await apiContract.nextTick()
    assert.equal(dom.window.document.querySelector('#consumer-smoke-calendar')?.style.width, '36rem', 'built Calendar applies width changes to its root')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-calendar [data-date="2026-04-17"]')?.getAttribute('aria-haspopup'), 'dialog', 'built Calendar exposes special-date popup semantics')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-calendar [data-date="2026-04-17"]')?.getAttribute('data-calendar-origin'), 'consumer', 'built Calendar serializes special-date CustomData to its date cell')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-calendar [data-date="2026-04-17"] .sapUiCalSpecialDate')?.getAttribute('style'), 'background-color: rgb(255, 0, 0);', 'built Calendar renders custom special-date color')
    assert.deepEqual(apiContract.calendarLegendFocusFilter(), { type: 'Type03', color: '#ff0000' }, 'built CalendarLegend focuses an item and publishes the type/color filter')
    await apiContract.nextTick()
    assert.equal(dom.window.document.querySelector('#consumer-smoke-calendar [data-date="2026-04-17"]')?.classList.contains('sapUiCalItemType03'), true, 'built Calendar keeps the matching special date visible while its legend item has focus')
    assert.deepEqual(apiContract.calendarSetNonWorkingDays(), [1], 'built Calendar exposes the nonWorkingDays property API')
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('#consumer-smoke-calendar [data-date="2026-04-06"]')?.classList.contains('sapUiCalItemWeekEnd'), 'built Calendar renders configured non-working weekdays')
    assert.equal(apiContract.calendarSetPrimaryCalendarType(), 'Islamic', 'built Calendar exposes primaryCalendarType')
    assert.equal(apiContract.calendarSetSecondaryCalendarType(), 'Persian', 'built Calendar exposes secondaryCalendarType')
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('#consumer-smoke-calendar [data-date="2026-04-15"] .sapUiCalItemSecText'), 'built Calendar renders secondary calendar day labels')
    assert.deepEqual(apiContract.calendarDestroy(), { result: undefined, destroyed: true, domRef: null, connected: false }, 'built Calendar destroys its DOM and reports the destroyed state')
    assert.equal(apiContract.planningCalendarMetadataName, 'sap.m.PlanningCalendar', 'built PlanningCalendar exposes SAP metadata')
    assert.equal(apiContract.planningCalendarExportMetadataName, 'sap.m.PlanningCalendar', 'built package exports PlanningCalendar metadata')
    assert.equal(apiContract.planningCalendarViewKey, 'Week', 'built PlanningCalendar preserves viewKey')
    assert.equal(apiContract.planningCalendarRowCount, 1, 'built PlanningCalendar exposes its row aggregation')
    assert.equal(apiContract.planningCalendarRenderedTitle, 'Consumer team', 'built PlanningCalendar renders a consumer row')
    assert.equal(apiContract.singlePlanningCalendarMetadataName, 'sap.m.SinglePlanningCalendar', 'built SinglePlanningCalendar exposes SAP metadata')
    assert.equal(apiContract.singlePlanningCalendarExportMetadataName, 'sap.m.SinglePlanningCalendar', 'built package exports SinglePlanningCalendar metadata')
    assert.equal(apiContract.singlePlanningCalendarTitle, 'Consumer resource', 'built SinglePlanningCalendar exposes its title')
    assert.equal(apiContract.singlePlanningCalendarAppointmentCount, 1, 'built SinglePlanningCalendar exposes appointments')
    assert.equal(apiContract.singlePlanningCalendarRenderedTitle, 'Consumer resource', 'built SinglePlanningCalendar renders its title')
    assert.equal(apiContract.singlePlanningCalendarColumnCount, 7, 'built SinglePlanningCalendar renders seven week columns')
    assert.equal(apiContract.singlePlanningCalendarHourCellCount, 168, 'built SinglePlanningCalendar renders 24 hourly cells per week day')
    assert.equal(apiContract.singlePlanningCalendarFullDay, true, 'built SinglePlanningCalendar exposes its fullDay property')
    assert.deepEqual(apiContract.calendarAriaLabelledBy, ['consumer-calendar-title'], 'built Calendar supports its ariaLabelledBy association')
    assert.equal(apiContract.calendarAriaLabelledByDom, 'consumer-calendar-title', 'built Calendar applies association IDs to its root')
    assert.equal(apiContract.dateTimePickerValue, '2026-04-15T09:30:00', 'built DateTimePicker exposes its combined bound value')
    assert.equal(apiContract.dateTimePickerExported, true, 'built DateTimePicker metadata is exported')
    assert.ok(dom.window.document.querySelector('#consumer-smoke-date-range'), 'built package exports and mounts DateRangeSelection')
    assert.equal(apiContract.dateRangeSelectionMetadataName, 'sap.m.DateRangeSelection', 'built DateRangeSelection exposes SAP metadata')
    assert.equal(apiContract.dateRangeSelectionStart, '2026-04-15', 'built DateRangeSelection exposes its start date')
    assert.equal(apiContract.dateRangeSelectionEnd, '2026-04-20', 'built DateRangeSelection exposes its end date')
    assert.equal(apiContract.dateRangeSelectionExported, true, 'built DateRangeSelection metadata is exported')
    assert.ok(dom.window.document.querySelector('#consumer-smoke-multi-combo-box'), 'built package exports and mounts MultiComboBox')
    assert.equal(apiContract.multiComboBoxMetadataName, 'sap.m.MultiComboBox', 'built MultiComboBox exposes SAP metadata')
    assert.deepEqual(apiContract.multiComboBoxSelectedKeys, ['b'], 'built MultiComboBox exposes its selected keys')
    assert.equal(apiContract.multiComboBoxExported, true, 'built MultiComboBox metadata is exported')
    assert.equal(apiContract.timePickerValue, '09:30', 'built TimePicker exposes its bound value')
    assert.equal(apiContract.timePickerExported, true, 'built package exports TimePicker metadata')
    const timePickerSliders = dom.window.document.querySelector('#consumer-smoke-time-picker-sliders')
    assert.ok(timePickerSliders?.querySelector('.sapMTimePickerSlider'), 'built package exports and mounts TimePickerSliders standalone from the consumer entry')
    assert.equal(apiContract.timePickerSlidersMetadataName, 'sap.m.TimePickerSliders', 'built TimePickerSliders exposes SAP metadata')
    assert.equal(apiContract.timePickerSlidersValue, '09:30', 'built TimePickerSliders exposes its bound value')
    assert.equal(apiContract.timePickerSlidersExported, true, 'built package exports TimePickerSliders metadata')
    assert.equal(apiContract.headerContainerMetadataName, 'sap.m.HeaderContainer', 'built HeaderContainer exposes SAP metadata')
    assert.equal(apiContract.headerContainerOrientation(), 'Horizontal', 'built HeaderContainer exposes generic property reads')
    assert.equal(apiContract.setHeaderContainerOrientation('Vertical'), 'Vertical', 'built HeaderContainer mutates properties through setProperty')
    const scrollContainer = dom.window.document.querySelector('#consumer-smoke-scroll-container')
    assert.ok(scrollContainer?.classList.contains('sapMScrollCont'), 'built package exports and mounts ScrollContainer')
    assert.equal(scrollContainer?.querySelector('.sapMScrollContScroll')?.textContent, 'Scrollable content', 'built ScrollContainer renders its slotted content')
    assert.equal(apiContract.scrollContainerMetadataName, 'sap.m.ScrollContainer', 'built ScrollContainer exposes SAP metadata')
    assert.equal(apiContract.scrollContainerHasListeners('validateFieldGroup'), false, 'built ScrollContainer exposes inherited EventProvider.hasListeners')
    assert.equal(apiContract.toolbarHasListeners('press'), false, 'built Toolbar exposes inherited EventProvider.hasListeners')
    assert.equal(apiContract.scrollContainerWidth(), 'auto', 'built ScrollContainer exposes generic property access')
    assert.equal(apiContract.setScrollContainerWidth('30rem'), '30rem', 'built ScrollContainer mutates properties through setProperty')
    assert.equal(apiContract.scrollContainerTooltipText(), 'Scrollable region', 'built ScrollContainer accepts TooltipBase control objects')
    assert.deepEqual(apiContract.scrollContainerLayoutData(), { testId: 'consumer-scroll-layout' }, 'built ScrollContainer exposes inherited layoutData aggregation')
    assert.equal(apiContract.scrollContainerParent(), null, 'built ScrollContainer exposes inherited parent lookup')
    assert.equal(apiContract.scrollContainerBusy(), false, 'built ScrollContainer exposes inherited Control busy state')
    assert.deepEqual(await apiContract.showScrollContainerBusy(), { shown: true, cleared: true }, 'built ScrollContainer renders and clears the inherited busy overlay')
    assert.deepEqual(apiContract.scrollContainerDataValue(), 'attribute', 'built ScrollContainer exposes Element.data reads')
    assert.equal(scrollContainer?.getAttribute('data-consumer'), 'attribute', 'built ScrollContainer writes CustomData to its root')
    await apiContract.setScrollContainerData('consumer-smoke', 'written', true)
    assert.equal(scrollContainer?.getAttribute('data-consumer-smoke'), 'written', 'built ScrollContainer writes Element.data updates to its root')
    assert.equal(apiContract.scrollContainerIsDestroyed(), false, 'built ScrollContainer starts in the live lifecycle state')
    assert.deepEqual(await apiContract.destroyScrollContainer(), { destroyed: true, domRef: null }, 'built ScrollContainer destroys and removes its root through the inherited API')
    assert.equal(scrollContainer?.isConnected, false, 'built ScrollContainer destroy removes the rendered DOM root')
    assert.equal(apiContract.toolbarLayoutDataMetadataName, 'sap.m.ToolbarLayoutData', 'built package exports ToolbarLayoutData with SAP metadata')
    assert.equal(apiContract.toolbarLayoutDataMinWidth, '8rem', 'built ToolbarLayoutData exposes minWidth')
    assert.equal(apiContract.toolbarLayoutDataMaxWidth, '24rem', 'built ToolbarLayoutData exposes maxWidth')
    assert.deepEqual(apiContract.toolbarLayoutDataAppliedWidths, ['8rem', '24rem'], 'built ToolbarLayoutData applies both widths to its parent')
    assert.equal(apiContract.listItemBaseMetadataName, 'sap.m.ListItemBase', 'built package exports ListItemBase metadata')
    assert.deepEqual(apiContract.listItemBasePublicEvents.sort(), ['detailPress', 'detailTap', 'press', 'tap'], 'built ListItemBase metadata includes its four public events')
    assert.equal(apiContract.dataStateIndicatorType, 'sap.m.plugins.DataStateIndicator', 'package exports the Vue DataStateIndicator plugin')
    assert.equal(apiContract.dataStateIndicatorMessage, 'Name is required', 'DataStateIndicator exposes the SAP showMessage API')
    assert.equal(apiContract.dataStateIndicatorMessageType, 'Error', 'DataStateIndicator retains the SAP message severity')
    await new Promise(resolve => setTimeout(resolve, 0))
    const illustrationRoot = dom.window.document.querySelector('#consumer-smoke-illustration')
    assert.ok(illustrationRoot, 'built package exports and mounts Illustration')
    assert.equal(illustrationRoot.getAttribute('role'), 'presentation', 'built Illustration applies its decorative accessibility state')
    assert.equal(illustrationRoot.querySelector('use')?.getAttribute('href'), '#sapIllus-Spot-NoData', 'built Illustration resolves its SVG symbol')
    assert.ok(dom.window.document.querySelector('#sap-ui-illustration-pool #sapIllus-Spot-NoData'), 'built Illustration fetches and registers its SVG asset')
    assert.equal(apiContract.illustrationGetVisible(), true, 'built Illustration exposes inherited Control visibility')
    assert.equal(apiContract.illustrationHasListeners('custom'), false, 'built Illustration exposes inherited EventProvider.hasListeners')
    assert.deepEqual(apiContract.illustrationInheritedElementApi(), [true, 'NoData', 'NoData', null, true], 'built Illustration exposes inherited Element and Control property APIs')
    assert.deepEqual(await apiContract.illustrationCustomDataApi(), [2, 0, 'package', 'package', 'vue', true, 0, false, null], 'built Illustration exposes CustomData aggregation ownership and Element.data APIs')
    assert.deepEqual(apiContract.illustrationFieldGroupQuery(), [['consumer-field-group-control'], ['consumer-field-group-control'], ['consumer-field-group-control']], 'built Illustration exposes field-group lookup and aggregation search')
    assert.deepEqual(apiContract.illustrationEventDelegate(), [1, 1], 'built Illustration supports inherited DOM event delegates and browser event bindings')
    assert.equal(apiContract.illustrationFieldHelpDisplay(), 'consumer-help', 'built Illustration exposes inherited fieldHelpDisplay association')
    assert.deepEqual(apiContract.illustrationApplySettings(), ['NoData', ['consumer-settings']], 'built Illustration applies managed settings')
    assert.deepEqual(apiContract.illustrationCloneApi(), ['consumer-smoke-illustration-package-clone', 'NoData'], 'built Illustration clones into a Vue control vnode')
    assert.deepEqual(apiContract.illustrationObjectBinding(), ['/consumer/item', '/consumer/item'], 'built Illustration exposes inherited object-binding APIs')
    assert.equal(apiContract.illustrationSetVisible(false), false, 'built Illustration supports hiding through its public API')
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('[data-sap-ui="sap-ui-invisible-consumer-smoke-illustration"]'), 'built Illustration renders the SAP hidden placeholder')
    apiContract.illustrationSetVisible(true)
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('#consumer-smoke-illustration.sapMIllustration'), 'built Illustration restores its SVG root when shown')
    assert.deepEqual(await apiContract.illustrationDestroyApi(), [true, true], 'built Illustration destroys its API and rendered control')
    const illustratedMessageRoot = dom.window.document.querySelector('#consumer-smoke-illustrated-message')
    assert.equal(illustratedMessageRoot?.tagName, 'FIGURE', 'built package exports and mounts IllustratedMessage')
    assert.equal(illustratedMessageRoot?.querySelector('.sapMTitle')?.textContent, 'Consumer empty\u00A0state', 'built IllustratedMessage renders its title without a widow word')
    assert.deepEqual(apiContract.illustratedMessageInheritedBusyApi(), [true, true, true, 23, 'Small'], 'built IllustratedMessage exposes inherited Control busy and blocked APIs')
    assert.deepEqual(await apiContract.illustratedMessageAdditionalContentApi(), ['Retry', 0, true, 0], 'built IllustratedMessage exposes the additionalContent aggregation API')
    assert.deepEqual(await apiContract.illustratedMessageVisibilityApi(), [false, null, true, true, 'FIGURE', true], 'built IllustratedMessage restores its visible root and illustration after hide/show')
    assert.deepEqual(await apiContract.illustratedMessageCustomDataApi(), ['package', 'package', 'from-api', true, null, 0], 'built IllustratedMessage exposes inherited CustomData and Element.data APIs')
    assert.deepEqual(await apiContract.illustratedMessageModelContextApi(), [true, true, true, '/consumer/message', true, 2, 1, 1, 1, 1], 'built IllustratedMessage exposes inherited model context, EventProvider, and Element event delegate APIs')
    assert.deepEqual(await apiContract.illustratedMessageDestroyApi(), [true, true, null, false, null], 'built IllustratedMessage synchronously removes its root on destroy')
    assert.equal(apiContract.colorPalettePopoverMetadataName(), 'sap.m.ColorPalettePopover', 'package exports the ColorPalettePopover API')
    assert.deepEqual(apiContract.colorPalettePopoverColors(), ['#123456', '#abcdef'], 'built ColorPalettePopover exposes its color palette values')
    assert.equal(apiContract.listItemActionMetadataName(), 'sap.m.ListItemAction', 'package exports the ListItemAction API')
    assert.deepEqual(apiContract.listFieldGroupIds(), ['consumer-list-form'], 'built List exposes inherited fieldGroupIds')
    assert.deepEqual(apiContract.listStickyApi(), ['HeaderToolbar', 'InfoToolbar'], 'built List exposes the typed SAP sticky header API')
    assert.deepEqual(apiContract.listGrowingApi(), [true, 'Upwards'], 'built List exposes the typed growing scroll and direction APIs')
    assert.deepEqual(apiContract.listPresentationApi(), [true, '25rem'], 'built List exposes inherited inset and width properties')
    assert.deepEqual(apiContract.listHeaderFooterApi(), ['Consumer heading', 'H2', 'Plain', 'Consumer summary'], 'built List exposes header design, level and header/footer text properties')
    assert.deepEqual(apiContract.listKeyboardApi(), ['Edit', true], 'built List exposes keyboard and forms mode APIs')
    assert.equal(apiContract.listMultiSelectModeApi(), 'ClearAll', 'built List exposes the typed multi-select mode API')
    assert.equal(apiContract.listBusyIndicatorApi(), false, 'built List exposes the enableBusyIndicator property API')
    assert.deepEqual(apiContract.listBusyStateApi(), [true, true, 250, 'Small'], 'built List exposes inherited busy state and indicator settings')
    assert.deepEqual(apiContract.listVisibleApi(), [false, true], 'built List exposes inherited visibility APIs')
    assert.equal(apiContract.listBlockedApi(), true, 'built List retains the deprecated blocked property API')
    assert.deepEqual(apiContract.listTooltipApi(), ['Consumer list tooltip', 'Consumer list tooltip'], 'built List exposes inherited tooltip aggregation APIs')
    assert.equal(apiContract.listStyleClassApi(), true, 'built List exposes inherited style-class APIs')
    assert.deepEqual(apiContract.listSelectionPropertiesApi(), [true, false], 'built List exposes item selection and mode animation properties')
    assert.equal(apiContract.listCheckFieldGroupIds('consumer-list-form'), true, 'built List checks inherited field group membership')
    assert.deepEqual(apiContract.listFireValidateFieldGroup(['consumer-list-form']).parameters.fieldGroupIds, ['consumer-list-form'], 'built List fires inherited validateFieldGroup')
    apiContract.listAttachSelectionChange()
    assert.equal(apiContract.listFireSelectionChange({ selected: true }).getParameter('selected'), true, 'built List exposes generated selectionChange event API')
    assert.deepEqual(apiContract.listItemActionInfo(), { icon: 'sap-icon://decline', text: 'Delete', shortcut: 'Delete' }, 'built ListItemAction provides its SAP delete action')
    const listItemActionButton = dom.window.document.querySelector('#consumer-smoke-list-item-action-delete')
    assert.equal(listItemActionButton?.getAttribute('title'), 'Delete', 'built ListItemAction renders its SAP action label')
    const flexBoxRoot = dom.window.document.querySelector('#consumer-smoke-flex-box')
    assert.equal(apiContract.flexBoxMetadataName(), 'sap.m.FlexBox', 'built package exports and mounts FlexBox')
    assert.equal(apiContract.flexBoxDirection(), 'Column', 'built FlexBox exposes its direction property')
    assert.equal(apiContract.flexBoxItemCount(), 2, 'built FlexBox exposes its default aggregation')
    assert.deepEqual(apiContract.flexBoxFieldGroupIds(), ['consumer-flex-form'], 'built FlexBox exposes inherited fieldGroupIds')
    assert.equal(apiContract.flexBoxCheckFieldGroupIds('consumer-flex-form'), true, 'built FlexBox checks inherited field group membership')
    assert.deepEqual(apiContract.flexBoxFireValidateFieldGroup(['consumer-flex-form']).parameters.fieldGroupIds, ['consumer-flex-form'], 'built FlexBox fires inherited validateFieldGroup')
    assert.ok(flexBoxRoot?.classList.contains('sapMVBox'), 'built FlexBox renders its configured column direction')
    assert.equal(flexBoxRoot?.querySelectorAll(':scope > .sapMFlexItem').length, 2, 'built FlexBox wraps each default slot item')
    const flexBoxAdded = apiContract.flexBoxAddItem()
    assert.equal(flexBoxAdded.index, 2, 'built FlexBox adds controls to its default aggregation')
    await apiContract.nextTick()
    assert.equal(flexBoxRoot?.querySelectorAll(':scope > .sapMFlexItem').length, 3, 'built FlexBox renders runtime aggregation changes')
    assert.equal(apiContract.flexBoxRemoveItem(2), 'consumer-smoke-flex-box-added', 'built FlexBox removes an aggregation item by index')
    await apiContract.nextTick()
    assert.equal(flexBoxRoot?.querySelectorAll(':scope > .sapMFlexItem').length, 2, 'built FlexBox updates its rendered items after removal')
    assert.equal(apiContract.inputMethod, 'function', 'built Input forwards the EnabledPropagator method')
    assert.equal(apiContract.inputOptOutResult, undefined, 'EnabledPropagator matches SAP void return behavior')
    assert.equal(apiContract.inputEnabled, true, 'Input retains its own enabled state when propagation is disabled')
    const labelRoot = dom.window.document.querySelector('#consumer-smoke-label')
    assert.ok(labelRoot, 'built package exports and mounts Label')
    assert.equal(labelRoot.tagName, 'LABEL', 'built Label renders a native associated label')
    assert.equal(labelRoot.getAttribute('for'), 'consumer-smoke-input', 'built Label associates with its target')
    assert.ok(labelRoot.classList.contains('sapMLabelRequired'), 'built Label renders the required marker state')
    assert.equal(apiContract.labelMetadataName(), 'sap.m.Label', 'built Label exposes SAP metadata')
    assert.equal(apiContract.labelGetText(), 'Consumer label', 'built Label exposes its text getter')
    assert.deepEqual(apiContract.labelAccessibilityInfo(), { description: 'Consumer label', required: true }, 'built Label exposes its accessibility description')
    assert.equal(apiContract.labelTooltip(), 'Consumer label help', 'built Label exposes its inherited tooltip')
    assert.equal(labelRoot.getAttribute('title'), 'Consumer label help', 'built Label renders its inherited tooltip')
    assert.equal(apiContract.labelSetText('Consumer API update'), 'Consumer API update', 'built Label exposes its text setter')
    assert.equal(apiContract.labelSetTooltip('Updated label help'), 'Updated label help', 'built Label exposes the tooltip setter')
    await apiContract.nextTick()
    assert.equal(labelRoot.querySelector('.sapMLabelTextWrapper')?.textContent, 'Consumer API update', 'built Label renders imperative text updates')
    assert.equal(labelRoot.getAttribute('title'), 'Updated label help', 'built Label renders imperative tooltip updates')
    assert.equal(apiContract.labelSetVisible(false), false, 'built Label exposes inherited visibility setter')
    await apiContract.nextTick()
    assert.equal(dom.window.document.querySelector('#consumer-smoke-label'), null, 'built Label hides its rendered root')
    assert.ok(dom.window.document.querySelector('#sap-ui-invisible-consumer-smoke-label')?.classList.contains('sapUiHiddenPlaceholder'), 'built Label renders the SAP hidden placeholder')
    apiContract.labelSetVisible(true)
    await apiContract.nextTick()
    const textRoot = dom.window.document.querySelector('#consumer-smoke-text')
    assert.ok(textRoot, 'built package exports and mounts Text')
    assert.equal(textRoot.textContent, 'Consumer text', 'built Text renders the typed text property')
    assert.ok(textRoot.classList.contains('sapMTextNoWrap'), 'built Text renders its no-wrap property')
    assert.equal(textRoot.getAttribute('title'), 'Consumer text help', 'built Text renders its inherited tooltip')
    assert.equal(apiContract.textMetadataName(), 'sap.m.Text', 'built Text exposes SAP metadata')
    assert.equal(apiContract.textGetText(), 'Consumer text', 'built Text exposes its text getter')
    assert.deepEqual(apiContract.textAccessibilityInfo(), { description: 'Consumer text' }, 'built Text exposes its accessibility description')
    assert.equal(apiContract.textSetProperty('Consumer API update'), 'Consumer API update', 'built Text routes generic property writes')
    assert.equal(apiContract.textSetTooltip('Updated text help'), 'Updated text help', 'built Text exposes the tooltip setter')
    await apiContract.nextTick()
    assert.equal(textRoot.textContent, 'Consumer API update', 'built Text renders generic property updates')
    assert.equal(textRoot.getAttribute('title'), 'Updated text help', 'built Text renders imperative tooltip updates')
    assert.equal(apiContract.textSetVisible(false), false, 'built Text exposes inherited visibility setter')
    await apiContract.nextTick()
    assert.equal(dom.window.document.querySelector('#consumer-smoke-text'), null, 'built Text hides its rendered root')
    assert.ok(dom.window.document.querySelector('#sap-ui-invisible-consumer-smoke-text')?.classList.contains('sapUiHiddenPlaceholder'), 'built Text renders the SAP hidden placeholder')
    apiContract.textSetVisible(true)
    await apiContract.nextTick()
    const ratingRoot = dom.window.document.querySelector('#consumer-smoke-rating-indicator')
    assert.equal(ratingRoot?.getAttribute('role'), 'slider', 'built RatingIndicator exposes slider semantics')
    assert.equal(ratingRoot?.getAttribute('aria-valuenow'), '3.5', 'built RatingIndicator renders its public value')
    assert.equal(ratingRoot?.querySelectorAll('.sapMRISel .sapMRIIconSel').length, 5, 'built RatingIndicator renders its default symbols')
    const menuItemRoot = dom.window.document.querySelector('#consumer-smoke-menu-item')
    assert.equal(menuItemRoot?.tagName, 'LI', 'built package exports and mounts MenuItem as a list item')
    assert.equal(menuItemRoot?.getAttribute('role'), 'menuitem', 'built MenuItem exposes menu semantics')
    assert.equal(menuItemRoot?.querySelector('.sapMMenuItemText')?.textContent, 'Consumer menu item', 'built MenuItem renders its text')
    assert.equal(apiContract.menuItemMetadataName, 'sap.m.MenuItem', 'built MenuItem exposes SAP metadata')
    const menuRoot = dom.window.document.querySelector('#consumer-smoke-menu-rp')
    assert.equal(menuRoot?.getAttribute('role'), 'menu', 'built Menu exposes menu semantics')
    assert.equal(menuRoot?.querySelector('.sapMMenuItemText')?.textContent, 'Consumer action', 'built Menu renders its items')
    assert.equal(apiContract.menuMetadataName, 'sap.m.Menu', 'built Menu exposes SAP metadata')
    assert.equal(apiContract.menuIsOpen(), true, 'built Menu exposes its open state')
    const menuButtonRoot = dom.window.document.querySelector('#consumer-smoke-menu-button')
    assert.equal(menuButtonRoot?.classList.contains('sapMMenuBtnRegular'), true, 'built MenuButton renders the SAP Regular structure')
    assert.equal(menuButtonRoot?.querySelector('.sapMBtnContent')?.textContent, 'Consumer actions', 'built MenuButton renders its label')
    assert.equal(apiContract.menuButtonMetadataName, 'sap.m.MenuButton', 'built MenuButton exposes SAP metadata')
    assert.equal(apiContract.menuButtonMode(), 'Regular', 'built MenuButton exposes its buttonMode')
    const overflowMenuButtonRoot = dom.window.document.querySelector('#consumer-smoke-overflow-menu-button')
    assert.ok(overflowMenuButtonRoot?.classList.contains('sapMMenuBtnRegular'), 'built package exports and mounts OverflowToolbarMenuButton')
    assert.equal(overflowMenuButtonRoot?.querySelector('.sapMBtnContent')?.textContent, undefined, 'OverflowToolbarMenuButton hides text in the toolbar')
    assert.equal(apiContract.overflowMenuButtonMetadataName(), 'sap.m.OverflowToolbarMenuButton', 'OverflowToolbarMenuButton exposes its SAP metadata')
    assert.equal(apiContract.overflowMenuButtonText(), '', 'OverflowToolbarMenuButton API reflects its toolbar label')
    const numericContentRoot = dom.window.document.querySelector('#consumer-smoke-numeric-content')
    assert.ok(numericContentRoot?.classList.contains('sapMNC'), 'built package exports and mounts NumericContent')
    assert.equal(numericContentRoot?.querySelector('.sapMNCValue')?.textContent?.trim(), '42K', 'built NumericContent renders the numeric value and scale')
    assert.equal(apiContract.numericContentMetadataName, 'sap.m.NumericContent', 'built NumericContent exposes SAP metadata')
    assert.equal(apiContract.numericContentValue(), '42', 'built NumericContent exposes its value property')
    const expandableTextRoot = dom.window.document.querySelector('#consumer-smoke-expandable-text')
    assert.ok(expandableTextRoot?.classList.contains('sapMExText'), 'built package exports and mounts ExpandableText')
    assert.equal(expandableTextRoot?.querySelector('.sapMExTextString')?.textContent, 'Consumer text long e', 'built ExpandableText applies maxCharacters')
    assert.equal(expandableTextRoot?.querySelector('.sapMLnk')?.textContent, 'Show More', 'built ExpandableText renders its expand action')
    assert.equal(apiContract.expandableTextMetadataName, 'sap.m.ExpandableText', 'built ExpandableText exposes its SAP metadata identity')
    const newsContentRoot = dom.window.document.querySelector('#consumer-smoke-news-content')
    assert.ok(newsContentRoot?.classList.contains('sapMNwC'), 'built package exports and mounts NewsContent')
    assert.equal(newsContentRoot?.querySelector('.sapMNwCCTxt .sapMFT')?.textContent, 'Consumer news', 'built NewsContent renders its content text')
    assert.equal(apiContract.newsContentGetContentText(), 'Consumer news', 'built NewsContent exposes its content text getter')
    assert.equal(apiContract.newsContentSetContentText('Updated consumer news'), 'Updated consumer news', 'built NewsContent exposes its fluent content text setter')
    await apiContract.nextTick()
    assert.equal(newsContentRoot?.querySelector('.sapMNwCCTxt .sapMFT')?.textContent, 'Updated consumer news', 'built NewsContent renders API-managed content text')
    assert.equal(apiContract.newsContentSetVisible(false), false, 'built NewsContent exposes inherited Control visibility')
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('[data-sap-ui="sap-ui-invisible-consumer-smoke-news-content"]'), 'built NewsContent renders the SAP hidden placeholder')
    apiContract.newsContentSetVisible(true)
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('#consumer-smoke-news-content.sapMNwC'), 'built NewsContent restores its root after showing')
    const actionListItemRoot = dom.window.document.querySelector('#consumer-smoke-action-list-item')
    assert.ok(actionListItemRoot?.classList.contains('sapMALI'), 'built package exports and mounts ActionListItem')
    assert.equal(actionListItemRoot?.querySelector('.sapMALIText')?.textContent, 'Updated action', 'built ActionListItem applies its text setter')
    assert.equal(apiContract.actionListItemMetadataName, 'sap.m.ActionListItem', 'built ActionListItem exposes SAP metadata')
    assert.equal(apiContract.actionListItemContentAnnouncement, 'Updated action', 'built ActionListItem exposes its content announcement')
    assert.equal(apiContract.actionListItemTapCount, 1, 'built ActionListItem fires tap before press')
    assert.equal(apiContract.actionListItemPressCount, 1, 'built ActionListItem fires the UI5 press event')
    assert.equal(apiContract.actionListItemSetType('Navigation'), 'Navigation', 'built ActionListItem updates its inherited type')
    await apiContract.nextTick()
    assert.ok(actionListItemRoot?.querySelector('#consumer-smoke-action-list-item-imgNav.sapMLIBImgNav'), 'built ActionListItem renders the native navigation action')
    assert.deepEqual(apiContract.actionListItemNavigationClick(), { tap: 2, press: 2 }, 'built ActionListItem navigation button fires tap and press exactly once')
    assert.equal(apiContract.actionListItemAddStyleClass(), true, 'built ActionListItem exposes inherited style-class methods')
    assert.ok(actionListItemRoot.classList.contains('consumer-action-list-item-caller'), 'built ActionListItem preserves caller-supplied Vue classes')
    assert.ok(actionListItemRoot.classList.contains('consumer-action-list-item-api'), 'built ActionListItem applies API-managed classes')
    apiContract.actionListItemSetVisible(false)
    await apiContract.nextTick()
    apiContract.actionListItemSetVisible(true)
    await apiContract.nextTick()
    const visibleActionListItem = dom.window.document.querySelector('#consumer-smoke-action-list-item')
    assert.ok(visibleActionListItem?.classList.contains('consumer-action-list-item-api'), 'built ActionListItem retains API classes after hide/show')
    assert.ok(visibleActionListItem?.classList.contains('consumer-action-list-item-caller'), 'built ActionListItem retains caller classes after hide/show')
    const columnListItemRoot = dom.window.document.querySelector('#consumer-smoke-column-list-item')
    assert.ok(columnListItemRoot?.classList.contains('sapMListTblRow'), 'built package exports and mounts ColumnListItem')
    assert.equal(apiContract.columnListItemAddStyleClass(), true, 'built ColumnListItem exposes inherited style-class methods')
    assert.ok(columnListItemRoot.classList.contains('consumer-column-list-item-caller'), 'built ColumnListItem preserves caller-supplied Vue classes')
    assert.ok(columnListItemRoot.classList.contains('consumer-column-list-item-api'), 'built ColumnListItem applies API-managed classes')
    apiContract.columnListItemSetVisible(false)
    await apiContract.nextTick()
    apiContract.columnListItemSetVisible(true)
    await apiContract.nextTick()
    const visibleColumnListItem = dom.window.document.querySelector('#consumer-smoke-column-list-item')
    assert.ok(visibleColumnListItem?.classList.contains('consumer-column-list-item-api'), 'built ColumnListItem retains API classes after hide/show')
    assert.ok(visibleColumnListItem?.classList.contains('consumer-column-list-item-caller'), 'built ColumnListItem retains caller classes after hide/show')
    const pullToRefreshRoot = dom.window.document.querySelector('#consumer-smoke-pull-to-refresh')
    assert.ok(pullToRefreshRoot?.classList.contains('sapMPullDownNontouch'), 'built package exports and mounts PullToRefresh')
    assert.equal(pullToRefreshRoot?.getAttribute('title'), 'Updated consumer tooltip', 'built PullToRefresh applies the inherited tooltip setter')
    assert.equal(pullToRefreshRoot?.getAttribute('data-initial-origin'), 'consumer', 'built PullToRefresh renders inherited CustomData attributes')
    assert.equal(pullToRefreshRoot?.getAttribute('data-refresh-source'), 'consumer', 'built PullToRefresh writes data() updates to the DOM')
    assert.ok(!pullToRefreshRoot?.classList.contains('sapMLoading'), 'built PullToRefresh fireRefresh emits without changing interaction state')
    assert.equal(apiContract.pullToRefreshMetadataName, 'sap.m.PullToRefresh', 'built PullToRefresh exposes SAP metadata')
    assert.equal(apiContract.pullToRefreshTooltip, 'Updated consumer tooltip', 'built PullToRefresh exposes its tooltip API')
    assert.equal(apiContract.pullToRefreshTooltipText, 'Updated consumer tooltip', 'built PullToRefresh exposes inherited tooltip text API')
    assert.equal(apiContract.pullToRefreshTooltipAggregation, 'Updated consumer tooltip', 'built PullToRefresh exposes inherited tooltip aggregation API')
    assert.equal(apiContract.pullToRefreshData['initial-origin'], 'consumer', 'built PullToRefresh exposes inherited custom data values')
    assert.equal(apiContract.pullToRefreshCustomDataAggregation, 2, 'built PullToRefresh exposes CustomData aggregation APIs')
    assert.deepEqual(apiContract.pullToRefreshFieldGroupIds, ['consumer-refresh'], 'built PullToRefresh exposes Control field-group APIs')
    assert.equal(apiContract.pullToRefreshEventSource, 'consumer-smoke-pull-to-refresh', 'built PullToRefresh preserves its source identity')
    assert.equal(apiContract.pullToRefreshGenericEventCalls, 1, 'built PullToRefresh supports inherited generic one-time event listeners')
    assert.equal(apiContract.pullToRefreshManagedEventCalls, 1, 'built PullToRefresh supports inherited ManagedObject events')
    assert.equal(apiContract.pullToRefreshBrowserEventCalls, 1, 'built PullToRefresh supports inherited browser event listeners')
    assert.equal(apiContract.pullToRefreshDelegateCalls, 1, 'built PullToRefresh supports inherited event delegates')
    assert.equal(apiContract.pullToRefreshSelectStartPrevented, true, 'built PullToRefresh supports inherited text-selection control')
    assert.equal(apiContract.pullToRefreshFocusable, false, 'built PullToRefresh reports its unlaid-out consumer DOM as not focusable')
    const breadcrumbsRoot = dom.window.document.querySelector('#consumer-smoke-breadcrumbs')
    assert.equal(breadcrumbsRoot?.tagName, 'NAV', 'built package exports and mounts Breadcrumbs as a navigation landmark')
    assert.equal(breadcrumbsRoot?.querySelector('.sapMBreadcrumbsCurrentLocation')?.textContent, 'Current page', 'built Breadcrumbs renders the current location')
    const barRoot = dom.window.document.querySelector('#consumer-smoke-bar')
    assert.ok(barRoot?.classList.contains('sapMBarTitleAlignCenter'), 'built package exports and mounts Bar with title alignment')
    assert.equal(barRoot?.querySelector('.sapMBarPH')?.textContent, 'Consumer page title', 'built Bar renders its middle slot')
    const formattedTextRoot = dom.window.document.querySelector('#consumer-smoke-formatted-text')
    assert.equal(formattedTextRoot?.querySelector('strong')?.textContent, 'Consumer', 'built package exports and sanitizes FormattedText markup')
    const genericTagRoot = dom.window.document.querySelector('#consumer-smoke-generic-tag')
    assert.equal(genericTagRoot?.querySelector('.sapMGenericTagText')?.textContent, 'Consumer tag', 'built package exports and renders GenericTag')
    assert.equal(genericTagRoot?.getAttribute('role'), 'button', 'built GenericTag has button semantics')
    assert.equal(apiContract.genericTagTooltipAsString(), 'Consumer tag details', 'built GenericTag exposes the inherited TooltipBase string API')
    assert.deepEqual(apiContract.genericTagAssociations(), { labels: ['consumer-tag-label'], removed: 'consumer-tag-label', fieldHelpId: 'consumer-tag-help', reset: null }, 'built GenericTag exposes inherited Element association APIs')
    assert.deepEqual(apiContract.genericTagPropAlias(), { initial: 'Consumer tag', changed: 'Consumer alias', unknown: undefined, restored: 'Consumer tag' }, 'built GenericTag exposes the inherited Element prop getter/setter alias')
    assert.deepEqual(apiContract.genericTagInheritedBusyApi(), [true, true, true, 23, 'Small'], 'built GenericTag exposes inherited Control busy and blocked APIs')
    apiContract.setGenericTagTooltipControl()
    assert.equal(apiContract.genericTagTooltipText(), 'Consumer tag help', 'built GenericTag resolves TooltipBase control text')
    assert.equal(apiContract.genericTagTooltipBase(), 'Consumer tag help', 'built GenericTag preserves its TooltipBase object aggregation')
    assert.deepEqual(await apiContract.genericTagBehavior(), {
      interruptedSpacePresses: 0,
      normalSpacePresses: 1,
      updated: true,
      hiddenPlaceholder: true,
      restored: true,
    }, 'built GenericTag preserves keyboard cancellation, reactive state updates, and visibility lifecycle')
    const radioGroup = dom.window.document.querySelector('#consumer-smoke-radio-group')
    assert.ok(radioGroup, 'built package exports and mounts RadioButtonGroup')
    assert.equal(radioGroup.getAttribute('role'), 'radiogroup', 'built RadioButtonGroup has radio group semantics')
    assert.equal(radioGroup.querySelectorAll('[role="radio"]')[1]?.getAttribute('aria-checked'), 'true', 'built RadioButtonGroup applies its selected index')
    const stepInput = dom.window.document.querySelector('#consumer-smoke-step-input')
    assert.ok(stepInput?.classList.contains('sapMStepInput'), 'built package exports and mounts StepInput')
    assert.equal(stepInput?.querySelector('input')?.value, '2.0', 'built StepInput formats its numeric model value')
    assert.ok(stepInput?.querySelector('#consumer-smoke-step-input-incrementBtn'), 'built StepInput mounts its increment affordance')
    const textArea = dom.window.document.querySelector('#consumer-smoke-text-area-inner')
    assert.ok(textArea, 'built package exports and mounts TextArea')
    assert.equal(textArea.value, 'Consumer note', 'built TextArea renders its controlled model value')
    assert.equal(textArea.getAttribute('rows'), '3', 'built TextArea forwards dimensions')
    assert.equal(textArea.getAttribute('aria-label'), 'Notes', 'built TextArea forwards its accessible label')
    const searchField = dom.window.document.querySelector('#consumer-smoke-search-field')
    assert.ok(searchField?.classList.contains('sapMSF'), 'built package exports and mounts SearchField')
    assert.equal(searchField.querySelector('input[type="search"]')?.value, 'Search consumer package', 'built SearchField renders its controlled value')
    const inputListItem = dom.window.document.querySelector('#consumer-smoke-input-list-item')
    assert.ok(inputListItem?.classList.contains('sapMILI'), 'built package exports and mounts InputListItem')
    assert.equal(inputListItem.querySelector('.sapMILILabel')?.textContent, 'Consumer product')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-input-list-item-input-inner')?.getAttribute('aria-labelledby'), 'consumer-smoke-input-list-item-label', 'InputListItem associates its label with the slotted Input')
    const customListItem = dom.window.document.querySelector('#consumer-smoke-custom-list-item')
    assert.ok(customListItem?.classList.contains('sapMCLI'), 'built package exports and mounts CustomListItem')
    assert.equal(customListItem?.querySelector('.sapMLIBContent')?.textContent, 'Custom package item content')
    assert.equal(apiContract.customListItemMetadataName(), 'sap.m.CustomListItem', 'built CustomListItem exposes its SAP metadata')
    assert.equal(apiContract.customListItemContentAnnouncement(), 'Custom package item', 'built CustomListItem exposes its accessibility announcement')
    const customTreeItem = dom.window.document.querySelector('#consumer-smoke-custom-tree-item')
    assert.ok(customTreeItem?.classList.contains('sapMCTI'), 'built package exports and mounts CustomTreeItem')
    assert.equal(customTreeItem?.getAttribute('role'), 'treeitem', 'built CustomTreeItem applies its tree accessibility role')
    assert.equal(customTreeItem?.querySelector('.sapMLIBContent')?.textContent, 'Custom tree package item content', 'built CustomTreeItem renders its slotted content')
    assert.equal(apiContract.customTreeItemMetadataName(), 'sap.m.CustomTreeItem', 'built CustomTreeItem exposes its SAP metadata')
    assert.equal(apiContract.customTreeItemContentAnnouncement(), 'Custom tree package item content', 'built CustomTreeItem exposes its content announcement')
    const tree = dom.window.document.querySelector('#consumer-smoke-tree')
    assert.ok(tree?.classList.contains('sapMTree'), 'built package exports and mounts Tree')
    // StandardTreeItemRenderer#renderLIContent writes the title as plain text into the item content.
    assert.equal(tree?.querySelector('[role="treeitem"] .sapMLIBContent')?.textContent?.trim(), 'Package tree node', 'built Tree binds JSON tree contexts')
    assert.ok(tree?.querySelector('.sapMLIBSelectM.sapMCb[role="checkbox"]'), 'built Tree renders the shared SAP checkbox control for MultiSelect')
    const treeItemChildren = Array.from(tree?.querySelector('[role="treeitem"]')?.children ?? [])
    assert.ok(treeItemChildren.findIndex(element => element.classList.contains('sapMTreeItemBaseExpander')) < treeItemChildren.findIndex(element => element.classList.contains('sapMLIBSelectM')), 'built Tree renders mode control after its expander like OpenUI5')
    assert.equal(tree?.querySelector('[role="treeitem"]')?.getAttribute('aria-selected'), 'true', 'built Tree reflects binding selection in accessibility state')
    assert.equal(apiContract.treeSelectedContextPaths(), '/nodes/0', 'built Tree exposes selected context paths through its public API')
    assert.equal(apiContract.treeIncludeItemInSelection(), true, 'built Tree exposes inherited includeItemInSelection behavior')
    const wizard = dom.window.document.querySelector('#consumer-smoke-wizard')
    assert.ok(wizard?.classList.contains('sapMWizard'), 'built package exports and mounts Wizard')
    assert.equal(wizard?.querySelectorAll('.sapMWizardProgressNavStep').length, 3, 'built Wizard renders its progress navigation')
    assert.equal(wizard?.querySelectorAll('.sapMWizardStep').length, 3, 'built Wizard mounts each WizardStep control')
    assert.ok(wizard?.querySelector('#consumer-wizard-one-nextButton'), 'built Wizard shows the validated current step action')
    const wizardStep = dom.window.document.querySelector('#consumer-smoke-wizard-step')
    assert.ok(wizardStep?.classList.contains('sapMWizardStep'), 'built package exports and mounts WizardStep directly')
    assert.equal(apiContract.wizardStepMetadataName(), 'sap.m.WizardStep', 'built WizardStep exposes SAP metadata')
    assert.equal(apiContract.wizardStepTitleLevel(), 'H2', 'built WizardStep preserves its title level API')
    assert.equal(apiContract.wizardStepModelApi(), true, 'built WizardStep exposes inherited model APIs')
    assert.equal(apiContract.wizardStepBindingContextApi(), true, 'built WizardStep exposes inherited binding-context APIs')
    assert.deepEqual(await apiContract.wizardStepCustomDataApi(), { count: 1, attribute: 'ok' }, 'built WizardStep exposes inherited CustomData aggregation and DOM serialization')
    assert.equal(apiContract.wizardStepDependentApi(), true, 'built WizardStep exposes inherited dependents ownership and access')
    assert.equal(apiContract.imageContentTooltipAsString(), 'World map', 'built ImageContent exposes the inherited TooltipBase string API')
    apiContract.setImageContentTooltipControl()
    assert.equal(apiContract.imageContentTooltipText(), 'Package tooltip control', 'built ImageContent resolves TooltipBase controls from the tooltip aggregation')
    assert.equal(apiContract.imageContentTooltipBase(), 'Package tooltip control', 'built ImageContent preserves the TooltipBase aggregation object')
    assert.equal(apiContract.linkTooltipAsString(), 'Consumer link', 'built Link exposes the inherited TooltipBase string API')
    apiContract.setLinkTooltipControl()
    assert.equal(apiContract.linkTooltipText(), 'Consumer Link help', 'built Link resolves TooltipBase controls from the tooltip aggregation')
    assert.equal(apiContract.linkTooltipBase(), 'Consumer Link help', 'built Link preserves TooltipBase aggregation controls')
    assert.equal(apiContract.removeLinkTooltip(), 'Consumer Link help', 'built Link exposes inherited tooltip removal')
    const objectListItem = dom.window.document.querySelector('#consumer-smoke-object-list-item')
    assert.equal(objectListItem?.querySelector('.sapMObjLTitle')?.textContent, 'Consumer object', 'built package exports and renders ObjectListItem')
    assert.equal(objectListItem?.querySelector('.sapMObjectNumberText')?.textContent, '42 ', 'built ObjectListItem renders the object number')
    assert.equal(objectListItem?.querySelector('.sapMObjLAttrDiv')?.textContent, 'Package', 'built ObjectListItem renders aggregated attributes')
    const standardListItem = dom.window.document.querySelector('#consumer-smoke-standard-list-item')
    assert.equal(standardListItem?.querySelector('.sapMSLITitle,.sapMSLITitleOnly')?.textContent, 'Consumer task', 'built package exports and renders StandardListItem')
    assert.ok(standardListItem?.querySelector('.sapMLIBImgNav'), 'built StandardListItem renders its navigation action')
    assert.equal(apiContract.standardListItemMetadataName(), 'sap.m.StandardListItem', 'built StandardListItem exposes SAP metadata')
    assert.equal(apiContract.standardListItemExportMetadataName, 'sap.m.StandardListItem', 'built package exports StandardListItem metadata')
    assert.equal(apiContract.standardListItemTitle(), 'Consumer task', 'built StandardListItem exposes its title')
    assert.equal(apiContract.standardListItemEffectiveType(), 'Navigation', 'built StandardListItem resolves the navigation type')
    const displayListItem = dom.window.document.querySelector('#consumer-smoke-display-list-item')
    assert.equal(displayListItem?.querySelector('.sapMDLILabel')?.textContent, 'Consumer label', 'built package exports and renders DisplayListItem')
    assert.equal(displayListItem?.querySelector('.sapMDLIValue')?.textContent, 'Consumer value', 'built DisplayListItem renders its value')
    assert.equal(displayListItem?.querySelector('.sapMDLIValue')?.getAttribute('dir'), 'rtl', 'built DisplayListItem applies valueTextDirection')
    assert.equal(apiContract.displayListItemMetadataName(), 'sap.m.DisplayListItem', 'built DisplayListItem exposes SAP metadata')
    assert.equal(apiContract.displayListItemExportMetadataName, 'sap.m.DisplayListItem', 'built package exports DisplayListItem metadata')
    assert.equal(apiContract.displayListItemLabel(), 'Consumer label', 'built DisplayListItem exposes its label')
    assert.equal(apiContract.displayListItemValueTextDirection(), 'RTL', 'built DisplayListItem exposes its text direction')
    assert.deepEqual(apiContract.displayListItemActionsApi(), ['function', 'function', 'function', 'function', 'function', 'function', 'function'], 'built DisplayListItem exposes the inherited actions aggregation API')
    assert.equal(apiContract.displayListItemAddStyleClass(), true, 'built DisplayListItem exposes inherited style-class methods')
    await apiContract.nextTick()
    assert.ok(displayListItem?.classList.contains('consumer-display-list-item-api'), 'built DisplayListItem renders API-managed style classes')
    apiContract.displayListItemSetVisible(false)
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('[data-sap-ui="sap-ui-invisible-consumer-smoke-display-list-item"]'), 'built DisplayListItem renders SAP hidden placeholder')
    apiContract.displayListItemSetVisible(true)
    await apiContract.nextTick()
    assert.ok(displayListItem?.classList.contains('consumer-display-list-item-api'), 'built DisplayListItem restores API-managed style classes after showing')
    const controlList = dom.window.document.querySelector('#consumer-smoke-control-list-listUl')
    const controlListRoot = dom.window.document.querySelector('#consumer-smoke-control-list')
    assert.ok(controlListRoot?.classList.contains('!w-64'), 'consumer Tailwind utility reaches the List root')
    assert.equal(dom.window.getComputedStyle(controlListRoot).width, '256px', 'important consumer utility overrides the List width property')
    assert.equal(controlList?.children.length, 1, 'built List composes control-based item aggregation without a wrapper row')
    assert.equal(controlList?.firstElementChild?.id, 'consumer-smoke-list-display-item', 'built List preserves the child control root and identity')
    assert.ok(controlList?.firstElementChild?.classList.contains('sapMDLI'), 'built List renders DisplayListItem controls as direct list children')
    const facetFilterList = dom.window.document.querySelector('#consumer-smoke-facet-filter-list')
    const facetFilter = dom.window.document.querySelector('#consumer-smoke-facet-filter')
    assert.ok(facetFilter, 'built package exports and mounts FacetFilter')
    assert.equal(apiContract.facetFilterMetadataName(), 'sap.m.FacetFilter', 'built FacetFilter exposes SAP metadata')
    assert.ok(facetFilterList, 'built package exports and mounts FacetFilterList')
    assert.equal(apiContract.facetFilterListMetadataName(), 'sap.m.FacetFilterList', 'built FacetFilterList exposes SAP metadata')
    assert.equal(apiContract.facetFilterListMode(), 'SingleSelectMaster', 'built FacetFilterList preserves its allowed list mode')
    const facetFilterItem = dom.window.document.querySelector('#consumer-smoke-facet-filter-item')
    assert.ok(facetFilterItem, 'built package exports and mounts FacetFilterItem')
    // ListItemBaseRenderer#getAriaRole: "option" only inside a listbox; FacetFilterList keeps ListBase#getAriaRole "list".
    assert.equal(facetFilterItem?.getAttribute('role'), 'listitem', 'built FacetFilterItem uses the SAP list item role')
    assert.equal(facetFilterItem?.querySelector('.sapMFFLITitle')?.textContent, 'Europe', 'built FacetFilterItem renders its text')
    assert.equal(apiContract.facetFilterItemKey(), 'region-key', 'built FacetFilterItem exposes its key')
    assert.equal(apiContract.facetFilterItemCount(), 3, 'built FacetFilterItem exposes its count')
    const feedListItem = dom.window.document.querySelector('#consumer-smoke-feed-list-item')
    assert.ok(feedListItem?.classList.contains('sapMFeedListItemTitleDiv'), 'built package exports and mounts FeedListItem')
    // FeedListItemRenderer: on desktop the sender link precedes the text inline, with a colon (_getLinkSender(true)).
    assert.equal(feedListItem.querySelector('.sapMFeedListItemTextName')?.textContent, 'Consumer:', 'built FeedListItem renders its sender')
    assert.equal(apiContract.feedListItemMetadataName(), 'sap.m.FeedListItem', 'built FeedListItem exposes its SAP metadata')
    assert.equal(apiContract.feedListItemActionMetadataName(), 'sap.m.FeedListItemAction', 'built package exports the FeedListItemAction element')
    const wheelSlider = dom.window.document.querySelector('#consumer-smoke-wheel-slider')
    assert.ok(wheelSlider?.classList.contains('sapMWS'), 'built package exports and mounts WheelSlider')
    assert.equal(apiContract.wheelSliderMetadataName(), 'sap.m.WheelSlider', 'built WheelSlider exposes its SAP metadata')
    assert.equal(apiContract.wheelSliderSelectedIndex(), 0, 'built WheelSlider resolves its selected item index')
    const titleRoot = dom.window.document.querySelector('#consumer-smoke-title')
    assert.ok(titleRoot, 'built package exports and mounts Title')
    assert.equal(titleRoot.tagName, 'H2', 'built Title renders the requested semantic heading level')
    assert.equal(titleRoot.textContent, 'Consumer title', 'built Title renders its text property')
    const switchRoot = dom.window.document.querySelector('#consumer-smoke-switch')
    assert.ok(switchRoot, 'built package exports and mounts Switch')
    assert.equal(switchRoot.getAttribute('role'), 'switch', 'built Switch exposes switch semantics')
    assert.equal(switchRoot.getAttribute('aria-checked'), 'true', 'built Switch renders its state')
    assert.equal(apiContract.switchManagedPropertyState(), true, 'built Switch reads a managed property through getProperty')
    assert.equal(apiContract.switchTooltipAggregation(), null, 'built Switch keeps tooltip in its inherited aggregation')
    assert.equal(apiContract.switchTooltipPropertyRejected(), true, 'built Switch rejects tooltip as a managed property')
    assert.equal(switchRoot.getAttribute('data-ui5-field-group-ids'), 'consumer-profile', 'built Switch renders inherited fieldGroupIds')
    assert.equal(switchRoot.getAttribute('aria-labelledby'), 'consumer-switch-label consumer-smoke-switch-invisible', 'built Switch appends custom state text to ariaLabelledBy')
    assert.equal(switchRoot.querySelector('#consumer-smoke-switch-invisible')?.textContent, 'Ready', 'built Switch renders its state announcement text')
    assert.deepEqual(apiContract.switchCustomData(), { value: 'ready', domValue: 'ready' }, 'built Switch exposes inherited CustomData values and writes valid data attributes')
    assert.equal(await apiContract.switchWriteCustomData(), 'ok', 'built Switch data() writes custom data to the rendered root')
    assert.equal(apiContract.switchIsControl(), true, 'built Switch inherits Control metadata')
    assert.equal(apiContract.switchParent(), null, 'built Switch exposes inherited parent lookup for a top-level control')
    assert.equal(apiContract.switchGetVisible(), true, 'built Switch inherits the default Control visibility')
    assert.equal(apiContract.switchAddStyleClass(), true, 'built Switch exposes inherited Control style class methods')
    assert.deepEqual(apiContract.switchGetFieldGroupIds(), ['consumer-profile'], 'built Switch exposes inherited fieldGroupIds')
    assert.equal(apiContract.switchCheckFieldGroupIds('consumer-profile'), true, 'built Switch checks inherited field group membership')
    assert.deepEqual(apiContract.switchFireValidateFieldGroup(['consumer-profile']).parameters.fieldGroupIds, ['consumer-profile'], 'built Switch fires the inherited validateFieldGroup event')
    apiContract.switchAttachValidateFieldGroup()
    assert.deepEqual(apiContract.switchTriggerValidateFieldGroup(['consumer-profile']).getParameter('fieldGroupIds'), ['consumer-profile'], 'built Switch exposes inherited validateFieldGroup listener APIs')
    apiContract.switchAttachChange()
    assert.equal(apiContract.switchFireChange(false).getParameter('state'), false, 'built Switch exposes the generated change event API')
    assert.deepEqual(apiContract.switchAddAssociation(), ['consumer-switch-label', 'consumer-second-label'], 'built Switch exposes chainable ariaLabelledBy methods')
    assert.equal(apiContract.switchRemoveAssociation(), 'consumer-second-label', 'built Switch removes an association by ID')
    assert.deepEqual(apiContract.switchRemoveAllAssociations(), ['consumer-switch-label'], 'built Switch removes all ariaLabelledBy associations')
    await apiContract.nextTick()
    assert.equal(switchRoot.hasAttribute('aria-labelledby'), false, 'built Switch clears aria-labelledby after removing associations')
    assert.ok(switchRoot.classList.contains('consumer-switch-override'), 'built Switch renders the inherited style class on its root')
    assert.equal(apiContract.switchSetVisible(false), false, 'built Switch exposes the inherited fluent visibility setter')
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('#sap-ui-invisible-consumer-smoke-switch')?.classList.contains('sapUiHiddenPlaceholder'), 'built Switch renders the SAP hidden placeholder')
    assert.equal(apiContract.switchSetVisible(true), true)
    await apiContract.nextTick()
    assert.equal(dom.window.document.querySelector('#consumer-smoke-switch')?.getAttribute('role'), 'switch')
    const pagingButton = dom.window.document.querySelector('#consumer-smoke-paging-button')
    assert.equal(pagingButton?.querySelectorAll('.sapMBtn').length, 2, 'built PagingButton renders both navigation buttons')
    assert.equal(apiContract.pagingButtonVisible(), true, 'built PagingButton exposes the default visible state')
    assert.equal(apiContract.pagingButtonSetPosition(3), 3, 'built PagingButton applies position updates')
    assert.equal(apiContract.pagingButtonSetVisible(false), false, 'built PagingButton exposes its fluent visible setter')
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('#sap-ui-invisible-consumer-smoke-paging-button')?.classList.contains('sapUiHiddenPlaceholder'), 'built PagingButton renders the SAP hidden placeholder')
    apiContract.pagingButtonSetVisible(true)
    await apiContract.nextTick()
    assert.equal(apiContract.pagingButtonPosition(), 3, 'built PagingButton preserves the updated position when shown')
    let toolbarSpacer = dom.window.document.querySelector('#consumer-smoke-toolbar-spacer')
    assert.ok(toolbarSpacer, 'built package exports and mounts ToolbarSpacer')
    assert.equal(toolbarSpacer.style.width, '2rem', 'built ToolbarSpacer applies its fixed width')
    assert.equal(apiContract.spacerGetWidth(), '2rem', 'built ToolbarSpacer exposes its width getter')
    assert.equal(apiContract.spacerGetPropertyWidth(), '2rem', 'built ToolbarSpacer exposes generic width property access')
    assert.equal(apiContract.spacerSetWidth('4rem'), '4rem', 'built ToolbarSpacer exposes a fluent width setter')
    await apiContract.nextTick()
    assert.equal(toolbarSpacer.style.width, '4rem', 'built ToolbarSpacer renders an imperative width change')
    assert.equal(apiContract.spacerSetWidth(null), '', 'built ToolbarSpacer clears its width through the fluent setter')
    await apiContract.nextTick()
    assert.ok(toolbarSpacer.classList.contains('sapMTBSpacerFlex'), 'built ToolbarSpacer returns to flexible sizing when width is cleared')
    assert.equal(apiContract.spacerGetVisible(), true, 'built ToolbarSpacer exposes the default visible state')
    assert.equal(apiContract.spacerSetVisible(false), false, 'built ToolbarSpacer exposes the inherited visible setter')
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('#sap-ui-invisible-consumer-smoke-toolbar-spacer')?.classList.contains('sapUiHiddenPlaceholder'), 'built ToolbarSpacer renders the SAP hidden placeholder')
    apiContract.spacerSetVisible(true)
    await apiContract.nextTick()
    toolbarSpacer = dom.window.document.querySelector('#consumer-smoke-toolbar-spacer')
    assert.equal(apiContract.spacerLabelTargetId(), 'consumer-smoke-toolbar-spacer', 'built ToolbarSpacer exposes inherited label target ID')
    assert.equal(toolbarSpacer.getAttribute('title'), 'Consumer spacer tooltip', 'built ToolbarSpacer renders its inherited tooltip')
    assert.equal(apiContract.spacerTooltipText(), 'Consumer spacer tooltip', 'built ToolbarSpacer exposes inherited tooltip text')
    apiContract.spacerAddStyleClass('consumer-spacer-class')
    assert.ok(apiContract.spacerHasCustomStyleClass(), 'built ToolbarSpacer exposes inherited custom style class methods')
    assert.ok(toolbarSpacer.classList.contains('consumer-spacer-class'))
    assert.equal(apiContract.spacerMetadataName(), 'sap.m.ToolbarSpacer', 'built ToolbarSpacer exposes its SAP metadata identity')
    const segmentedButton = dom.window.document.querySelector('#consumer-smoke-segmented-button')
    assert.ok(segmentedButton, 'built package exports and mounts SegmentedButton')
    assert.equal(segmentedButton.getAttribute('role'), 'listbox', 'built SegmentedButton exposes listbox semantics')
    assert.equal(segmentedButton.querySelectorAll('[role="option"]').length, 2, 'built SegmentedButton renders its item collection')
    // A SegmentedButtonItem renders through its internal Button, whose id is <item id>-button.
    assert.equal(segmentedButton.querySelector('#consumer-week-button')?.getAttribute('aria-selected'), 'true', 'built SegmentedButton renders the selected item')
    assert.equal(apiContract.segmentedButtonSelectedKey(), 'week', 'built SegmentedButton exposes its selected key')
    assert.equal(apiContract.segmentedButtonSetSelectedKey('day'), 'day', 'built SegmentedButton exposes a functional selected-key setter')
    assert.equal(apiContract.segmentedButtonSetVisible(false), false, 'built SegmentedButton exposes inherited visibility setters')
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('#sap-ui-invisible-consumer-smoke-segmented-button.sapUiHiddenPlaceholder'), 'built SegmentedButton renders SAP hidden placeholder')
    assert.equal(apiContract.segmentedButtonSetVisible(true), true, 'built SegmentedButton restores its visible state')
    await apiContract.nextTick()
    assert.equal(apiContract.segmentedButtonAssociationDefault(), null, 'built SegmentedButton preserves the empty inherited association default')
    assert.deepEqual(apiContract.segmentedButtonAssociationAdd('consumer-segment-label'), ['consumer-segment-label'], 'built SegmentedButton exposes inherited association mutation')
    assert.equal(apiContract.segmentedButtonAssociationRemove('consumer-segment-label'), 'consumer-segment-label', 'built SegmentedButton removes the requested association ID')
    assert.equal(apiContract.segmentedButtonAssociationSetSelection('consumer-week'), 'week', 'built SegmentedButton maps association IDs to selected items')
    assert.equal(apiContract.segmentedButtonMetadataName(), 'sap.m.SegmentedButton', 'built SegmentedButton exposes its SAP metadata identity')
    assert.equal(apiContract.segmentedButtonExportMetadataName, 'sap.m.SegmentedButton', 'built package exports SegmentedButton metadata')
    assert.equal(apiContract.toggleButtonMetadataName, 'sap.m.ToggleButton', 'built ToggleButton exposes its SAP metadata identity')
    assert.equal(apiContract.toggleButtonToolbarInteractive, true, 'built ToggleButton exposes its toolbar interaction contract')
    const toolbarSeparator = dom.window.document.querySelector('#consumer-smoke-toolbar-separator')
    assert.ok(toolbarSeparator, 'built package exports and mounts ToolbarSeparator')
    assert.equal(toolbarSeparator.getAttribute('role'), 'separator', 'built ToolbarSeparator exposes the separator role')
    assert.equal(toolbarSeparator.getAttribute('title'), 'Consumer separator tooltip', 'built ToolbarSeparator renders its inherited tooltip')
    assert.equal(apiContract.separatorTooltipText(), 'Consumer separator tooltip', 'built ToolbarSeparator exposes inherited tooltip text')
    apiContract.separatorAddStyleClass('consumer-separator-class')
    assert.ok(apiContract.separatorHasCustomStyleClass(), 'built ToolbarSeparator exposes inherited custom style class methods')
    assert.ok(toolbarSeparator.classList.contains('consumer-separator-class'))
    assert.ok(toolbarSeparator.classList.contains('sapMTBSeparatorOverflowToolbar'), 'built ToolbarSeparator renders its overflow state')
    assert.equal(apiContract.separatorMetadataName(), 'sap.m.ToolbarSeparator', 'built ToolbarSeparator exposes its SAP metadata identity')
    assert.ok(dom.window.document.querySelector('#consumer-smoke-variant-management button'), 'built package exports and mounts VariantManagement')
    assert.equal(apiContract.variantManagementMetadataName(), 'sap.m.VariantManagement', 'built VariantManagement exposes SAP metadata')
    assert.deepEqual(apiContract.variantManagementFieldGroupIds(), ['consumer-variant-form'], 'built VariantManagement exposes inherited fieldGroupIds')
    assert.equal(apiContract.variantManagementCheckFieldGroupIds('consumer-variant-form'), true, 'built VariantManagement checks inherited field group membership')
    assert.deepEqual(apiContract.variantManagementFireValidateFieldGroup(['consumer-variant-form']).parameters.fieldGroupIds, ['consumer-variant-form'], 'built VariantManagement fires inherited validateFieldGroup')
    assert.equal(apiContract.variantManagementExportMetadataName, 'sap.m.VariantManagement', 'built package exports VariantManagement metadata')
    assert.equal(apiContract.variantManagementSelectedKey(), 'personal', 'built VariantManagement exposes the selected key')
    assert.equal(apiContract.variantManagementIndexOfItem(), 0, 'built VariantManagement exposes indexOfItem')
    assert.deepEqual(apiContract.variantManagementBindingApi(), { bound: true, path: '/Views', bindingInitiallyPending: true }, 'built VariantManagement exports the typed items binding API and aggregation methods')
    assert.equal(apiContract.variantManagementDestroyItems(), 0, 'built VariantManagement exposes destroyItems and returns its API')
    assert.deepEqual(apiContract.variantManagementSetInheritedProperties(), { visible: false, tooltip: 'Variant views' }, 'built VariantManagement exposes inherited visible and tooltip APIs')
    assert.ok(dom.window.document.querySelector('#consumer-smoke-selection-details-button'), 'built package exports and mounts SelectionDetails')
    assert.equal(apiContract.selectionDetailsMetadataName(), 'sap.m.SelectionDetails', 'built SelectionDetails exposes SAP metadata')
    assert.equal(apiContract.selectionDetailsExportMetadataName, 'sap.m.SelectionDetails', 'built package exports SelectionDetails metadata')
    // Like SAPUI5, the dialog controls render an inner Dialog (<id>-dialog) and no element of their own id.
    assert.ok(dom.window.document.querySelector('#consumer-smoke-table-select-dialog-dialog.sapMTableSelectDialog #consumer-smoke-table-select-dialog-table'), 'built package exports and mounts TableSelectDialog with a table')
    assert.ok(dom.window.document.querySelector('#consumer-smoke-dynamic-date-range.sapMDynamicDateRange'), 'built package exports and mounts DynamicDateRange')
    assert.ok(dom.window.document.querySelector('#consumer-smoke-view-settings-dialog-dialog.sapMVSD'), 'built package exports and mounts ViewSettingsDialog')
    assert.equal(apiContract.separatorLabelTargetId(), 'consumer-smoke-toolbar-separator', 'built ToolbarSeparator exposes inherited label target ID')
    assert.ok(apiContract.separatorMetadataInterface(), 'built ToolbarSeparator metadata exposes its overflow interface')
    assert.equal(apiContract.separatorCanOverflow(), true, 'built ToolbarSeparator exposes the overflow contract')
    const overflowToggle = dom.window.document.querySelector('#consumer-smoke-overflow-toggle-button')
    assert.ok(overflowToggle?.classList.contains('sapMOverflowToolbarToggleButton'), 'built package exports and mounts OverflowToolbarToggleButton')
    assert.equal(overflowToggle.querySelector('.sapMBtnContent')?.textContent, 'Follow', 'built OverflowToolbarToggleButton restores its text in overflow')
    assert.equal(apiContract.overflowToggleMetadataName(), 'sap.m.OverflowToolbarToggleButton', 'built OverflowToolbarToggleButton exposes its SAP metadata identity')
    assert.equal(apiContract.overflowToggleText(), 'Follow', 'built OverflowToolbarToggleButton exposes its original text')
    assert.ok(apiContract.overflowToggleIsButton(), 'built OverflowToolbarToggleButton inherits Button type identity')
    const overflowButton = dom.window.document.querySelector('#consumer-smoke-overflow-button')
    // OverflowToolbarButton renders with ButtonRenderer: a plain sap.m.Button root.
    assert.ok(overflowButton?.classList.contains('sapMBtn'), 'built package exports and mounts OverflowToolbarButton')
    assert.equal(overflowButton.querySelector('.sapMBtnContent')?.textContent, 'Save', 'built OverflowToolbarButton restores its text in overflow')
    assert.equal(overflowButton.getAttribute('title'), null, 'built OverflowToolbarButton suppresses duplicate overflow tooltip text')
    assert.equal(apiContract.overflowButtonMetadataName(), 'sap.m.OverflowToolbarButton', 'built OverflowToolbarButton exposes its SAP metadata identity')
    assert.equal(apiContract.overflowButtonText(), 'Save', 'built OverflowToolbarButton exposes its original text')
    assert.equal(apiContract.overflowButtonCanOverflow(), true, 'built OverflowToolbarButton exposes the overflow contract')
    assert.ok(apiContract.overflowButtonIsShellBar(), 'built OverflowToolbarButton exposes the ShellBar interface')
    const tileAttribute = dom.window.document.querySelector('#consumer-smoke-tile-attribute')
    assert.ok(tileAttribute, 'built package exports and mounts TileAttribute')
    assert.equal(tileAttribute.querySelector('.sapMATCLabel')?.textContent, 'Revenue', 'built TileAttribute renders its label')
    assert.equal(tileAttribute.querySelector('.sapMATCValue .sapMText')?.textContent, '$ 125,000', 'built TileAttribute renders its configured value')
    assert.equal(apiContract.tileAttributeKey(), 2, 'built TileAttribute exposes the SAP key property')
    assert.equal(apiContract.tileAttributeLabel(), 'Revenue', 'built TileAttribute exposes the SAP label property')
    assert.equal(apiContract.tileAttributeTooltipText(), 'Attribute help', 'built TileAttribute accepts TooltipBase control objects')
    assert.equal(apiContract.tileAttributeAddStyleClass(), true, 'built TileAttribute exposes inherited style-class methods')
    assert.ok(tileAttribute.classList.contains('consumer-tile-attribute-caller'), 'built TileAttribute preserves caller-supplied Vue classes')
    assert.ok(tileAttribute.classList.contains('consumer-tile-attribute-api'), 'built TileAttribute applies API-managed classes')
    apiContract.tileAttributeSetVisible(false)
    await apiContract.nextTick()
    apiContract.tileAttributeSetVisible(true)
    await apiContract.nextTick()
    const visibleTileAttribute = dom.window.document.querySelector('#consumer-smoke-tile-attribute')
    assert.ok(visibleTileAttribute?.classList.contains('consumer-tile-attribute-api'), 'built TileAttribute retains API classes after hide/show')
    assert.ok(visibleTileAttribute?.classList.contains('consumer-tile-attribute-caller'), 'built TileAttribute retains caller classes after hide/show')
    const feedContent = dom.window.document.querySelector('#consumer-smoke-feed-content')
    assert.ok(feedContent?.classList.contains('sapMFC'), 'built package exports and mounts FeedContent')
    assert.equal(feedContent.getAttribute('aria-label'), 'Current quarter revenue\nQ2\n124.8', 'built FeedContent renders its accessible text')
    assert.equal(feedContent.querySelector('.sapMFCValue')?.textContent, '124', 'built FeedContent truncates its numeric value')
    assert.equal(apiContract.feedContentMetadataName(), 'sap.m.FeedContent', 'built FeedContent exposes SAP metadata')
    assert.equal(apiContract.feedContentAggregationText(), 'Current quarter revenue', 'built FeedContent exposes its hidden default Text aggregation')
    assert.equal(apiContract.feedContentSetContentText('Updated quarter revenue'), 'Updated quarter revenue', 'built FeedContent exposes the fluent setContentText API')
    await apiContract.nextTick()
    assert.equal(apiContract.feedContentAggregationText(), 'Updated quarter revenue', 'built FeedContent synchronizes setContentText with its hidden Text aggregation')
    assert.equal(apiContract.feedContentDestroyAggregation(), true, 'built FeedContent destroys its default Text aggregation and remains fluent')
    assert.equal(apiContract.feedContentSetAggregationNull(), true, 'built FeedContent exposes inherited setAggregation for its hidden Text aggregation')
    assert.equal(apiContract.feedContentHasCustomStyleClass(), true, 'built FeedContent exposes inherited Control style-class methods')
    assert.equal(apiContract.feedContentVisible(), true, 'built FeedContent exposes the default visible state')
    assert.equal(apiContract.feedContentSetVisible(false), false, 'built FeedContent exposes its fluent visible setter')
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('#sap-ui-invisible-consumer-smoke-feed-content')?.classList.contains('sapUiHiddenPlaceholder'), 'built FeedContent renders the SAP hidden placeholder')
    const feedInput = dom.window.document.querySelector('#consumer-smoke-feed-input')
    assert.ok(feedInput?.classList.contains('sapMFeedInBase'), 'built package exports and mounts FeedInput')
    assert.equal(feedInput.getAttribute('role'), 'group', 'built FeedInput renders its group semantics')
    assert.equal(feedInput.querySelector('.sapMTextAreaInner')?.getAttribute('placeholder'), 'Write a post', 'built FeedInput renders its controlled placeholder')
    assert.equal(apiContract.feedInputMetadataName(), 'sap.m.FeedInput', 'built FeedInput exposes SAP metadata')
    const colorPalette = dom.window.document.querySelector('#consumer-smoke-color-palette')
    assert.ok(colorPalette?.classList.contains('sapMColorPalette'), 'built package exports and mounts ColorPalette')
    assert.equal(colorPalette.querySelectorAll('.sapMColorPaletteSquare').length, 2, 'built ColorPalette renders configured swatches')
    assert.equal(apiContract.colorPaletteMetadataName(), 'sap.m.ColorPalette', 'built ColorPalette exposes SAP metadata')
    assert.equal(apiContract.busyDialogMetadataName(), 'sap.m.BusyDialog', 'built BusyDialog exposes SAP metadata')
    assert.equal(apiContract.dialogMetadataName(), 'sap.m.Dialog', 'built Dialog exposes SAP metadata')
    assert.deepEqual(apiContract.dialogGetFieldGroupIds(), ['consumer-dialog-form'], 'built Dialog exposes inherited fieldGroupIds')
    assert.equal(apiContract.dialogCheckFieldGroupIds('consumer-dialog-form'), true, 'built Dialog checks inherited field group membership')
    assert.deepEqual(apiContract.dialogFireValidateFieldGroup(['consumer-dialog-form']).parameters.fieldGroupIds, ['consumer-dialog-form'], 'built Dialog fires inherited validateFieldGroup')
    assert.equal(apiContract.dialogCloseOnNavigation(), true, 'built Dialog applies the closeOnNavigation default')
    assert.equal(apiContract.dialogSetCloseOnNavigation(false), false, 'built Dialog exposes the closeOnNavigation setter')
    assert.deepEqual(apiContract.dialogButtonAggregation(), { index: 0, count: 1, method: 'function', removed: true }, 'built Dialog exposes SAP button aggregation methods')
    assert.deepEqual(apiContract.dialogContentAggregation(), { index: 0, count: 1, method: 'function', removed: true, destroyed: true }, 'built Dialog exposes SAP content aggregation methods')
    assert.deepEqual(apiContract.dialogInheritedProperties(), { visible: false, tooltip: 'Dialog help' }, 'built Dialog exposes inherited visible and tooltip APIs')
    assert.ok(dom.window.document.querySelector('#consumer-smoke-mask-input-inner'), 'built package exports and mounts MaskInput')
    assert.equal(apiContract.maskInputMetadataName(), 'sap.m.MaskInput', 'built MaskInput exposes SAP metadata')
    const tileContent = dom.window.document.querySelector('#consumer-smoke-tile-content')
    assert.ok(tileContent?.classList.contains('sapMTileCnt'), 'built package exports and mounts TileContent')
    assert.equal(tileContent.querySelector('.sapMTileCntContent .sapMText')?.textContent, 'Revenue', 'built TileContent renders its default aggregation slot')
    assert.equal(tileContent.querySelector('.sapMTileCntFtrTxt')?.textContent, 'EUR, Sales', 'built TileContent joins unit and footer in SAP order')
    assert.equal(apiContract.tileContentMetadataName(), 'sap.m.TileContent', 'built TileContent exposes SAP metadata')
    assert.equal(apiContract.tileContentAggregationText(), 'Revenue', 'built TileContent exposes its default aggregation control')
    const genericTile = dom.window.document.querySelector('#consumer-smoke-generic-tile')
    assert.ok(genericTile?.classList.contains('sapMGT'), 'built package exports and mounts GenericTile')
    assert.equal(genericTile.querySelector('.sapMGTHdrTxt')?.textContent, 'Consumer tile', 'built GenericTile renders its header')
    assert.equal(apiContract.genericTileMetadataName(), 'sap.m.GenericTile', 'built GenericTile exposes SAP metadata')
    assert.equal(apiContract.genericTileGetGridItemRole(), undefined, 'built GenericTile exposes GridContainer role getter')
    assert.equal(apiContract.genericTileDropAreaRectMethod(), 'function', 'built GenericTile exposes its drop area geometry API')
    assert.equal(apiContract.genericTileAriaText(), 'Consumer tile\nAction Tile', 'built GenericTile exposes the localized accessibility text API')
    assert.deepEqual(await apiContract.genericTileActionButtonsApi(), [1, 0, 'Open', 1, 0, 'Learn more', true], 'built GenericTile exposes and renders actionButtons and linkTileContents aggregations')
    assert.deepEqual(apiContract.genericTilePressParameters(), { scope: 'Display', action: 'Press', domRef: genericTile, domRefId: 'consumer-smoke-generic-tile' }, 'built GenericTile press event includes its SAP parameters')
    apiContract.genericTileSetGridItemRole('listitem')
    await apiContract.nextTick()
    assert.equal(dom.window.document.querySelector('#consumer-smoke-generic-tile')?.getAttribute('role'), 'listitem', 'built GenericTile applies GridContainer role through its public API')
    const actionTileContent = dom.window.document.querySelector('#consumer-smoke-action-tile-content')
    assert.ok(actionTileContent?.classList.contains('sapMATC'), 'built package exports and mounts ActionTileContent')
    assert.equal(actionTileContent.querySelector('.sapMATCLabel')?.textContent, 'Status', 'built ActionTileContent renders its TileAttribute aggregation')
    assert.equal(apiContract.actionTileContentMetadataName(), 'sap.m.ActionTileContent', 'built ActionTileContent exposes SAP metadata')
    assert.equal(apiContract.actionTileContentAttributeCount(), 1, 'built ActionTileContent exposes its attributes aggregation')
    const objectNumber = dom.window.document.querySelector('#consumer-smoke-object-number')
    assert.ok(objectNumber, 'built package exports and mounts ObjectNumber')
    assert.equal(objectNumber.querySelector('.sapMObjectNumberText')?.textContent, '42 ', 'built ObjectNumber renders its number')
    assert.equal(objectNumber.querySelector('.sapMObjectNumberUnit')?.textContent, 'items', 'built ObjectNumber renders its unit')
    assert.ok(objectNumber.classList.contains('sapMObjectNumberStatusSuccess'), 'built ObjectNumber renders its semantic state')
    assert.equal(apiContract.objectNumberAddStyleClass(), true, 'built ObjectNumber exposes inherited style-class methods')
    assert.ok(objectNumber.classList.contains('consumer-object-number-caller'), 'built ObjectNumber preserves caller-supplied Vue classes')
    assert.ok(objectNumber.classList.contains('consumer-object-number-api'), 'built ObjectNumber applies API-managed classes')
    apiContract.objectNumberSetVisible(false)
    await apiContract.nextTick()
    apiContract.objectNumberSetVisible(true)
    await apiContract.nextTick()
    const visibleObjectNumber = dom.window.document.querySelector('#consumer-smoke-object-number')
    assert.ok(visibleObjectNumber?.classList.contains('consumer-object-number-api'), 'built ObjectNumber retains API classes after hide/show')
    assert.ok(visibleObjectNumber?.classList.contains('consumer-object-number-caller'), 'built ObjectNumber retains caller classes after hide/show')
    const objectHeader = dom.window.document.querySelector('#consumer-smoke-object-header')
    assert.ok(objectHeader?.querySelector('.sapMOH'), 'built package exports and mounts ObjectHeader')
    assert.equal(objectHeader.querySelector('.sapMOHTitle')?.textContent, 'Consumer order', 'built ObjectHeader renders its title')
    assert.equal(objectHeader.querySelector('.sapMOHIntro')?.textContent, 'Open', 'built ObjectHeader renders its intro')
    assert.equal(objectHeader.querySelector('.sapMOH')?.getAttribute('title'), null, 'TooltipBase instances stay out of the native title attribute')
    assert.equal(objectHeader.getAttribute('aria-labelledby'), 'consumer-smoke-object-header-titleText-inner consumer-object-header-label', 'built ObjectHeader includes its title and external labels')
    assert.equal(objectHeader.getAttribute('aria-describedby'), 'consumer-object-header-description', 'built ObjectHeader exposes associated descriptions')
    assert.equal(apiContract.objectHeaderMetadataName(), 'sap.m.ObjectHeader', 'built ObjectHeader exposes SAP metadata')
    assert.equal(apiContract.objectHeaderMetadataExportName, 'sap.m.ObjectHeader', 'built ObjectHeader exports its metadata')
    assert.equal(apiContract.objectHeaderTitle(), 'Consumer order', 'built ObjectHeader exposes its title API')
    assert.equal(apiContract.objectHeaderTooltipText(), 'Consumer object header tooltip', 'built ObjectHeader exposes TooltipBase text')
    assert.deepEqual(apiContract.objectHeaderAriaLabelledBy(), ['consumer-object-header-label'], 'built ObjectHeader exposes labelled-by associations')
    assert.deepEqual(apiContract.objectHeaderAriaDescribedBy(), ['consumer-object-header-description'], 'built ObjectHeader exposes described-by associations')
    const avatar = dom.window.document.querySelector('#consumer-smoke-avatar')
    assert.ok(avatar, 'built package exports and mounts Avatar')
    assert.equal(avatar.getAttribute('role'), 'img', 'built Avatar exposes its image role')
    assert.equal(avatar.querySelector('.sapFAvatarInitialsHolder')?.textContent, 'JD', 'built Avatar renders its initials')
    const image = dom.window.document.querySelector('#consumer-smoke-image')
    assert.ok(image?.classList.contains('sapMImg'), 'built package exports and mounts Image')
    assert.equal(image?.getAttribute('alt'), 'Consumer logo', 'built Image renders accessible alt text')
    assert.equal(image?.style.width, '4rem', 'built Image applies its width')
    assert.equal(apiContract.imageGetSrc(), '/consumer-logo.svg', 'built Image exposes its source')
    assert.equal(apiContract.imageGetAlt(), 'Consumer logo', 'built Image exposes its alt property')
    assert.equal(apiContract.imageHasListeners('press'), false, 'built Image exposes inherited hasListeners')
    assert.equal(apiContract.imageGetMetadataName(), 'sap.m.Image', 'built Image reports its SAP metadata')
    const toolbar = dom.window.document.querySelector('#consumer-smoke-toolbar')
    assert.ok(toolbar, 'built package exports and mounts Toolbar')
    assert.ok(toolbar.classList.contains('sapMTB-Solid-CTX'), 'built Toolbar applies its design')
    assert.equal(toolbar.querySelector('button')?.textContent, 'Toolbar action', 'built Toolbar renders its default content aggregation')
    const messageStrip = dom.window.document.querySelector('#consumer-smoke-message-strip')
    assert.ok(messageStrip, 'built package exports and mounts MessageStrip')
    assert.equal(messageStrip.getAttribute('role'), 'note', 'built MessageStrip exposes its note role')
    assert.ok(messageStrip.querySelector('.sapMMsgStripIcon'), 'built MessageStrip renders its semantic icon')
    apiContract.messageStripSetLink()
    await apiContract.nextTick()
    assert.equal(apiContract.messageStripLink(), 'More details', 'built MessageStrip exposes the link aggregation API')
    assert.ok(messageStrip.querySelector('.sapMMsgStripMessage')?.textContent?.includes('More details'), 'built MessageStrip renders the link aggregation')
    apiContract.closeMessageStrip()
    await apiContract.nextTick()
    assert.equal(dom.window.document.querySelector('#consumer-smoke-message-strip'), null, 'built MessageStrip close API hides the control')
    const objectStatus = dom.window.document.querySelector('#consumer-smoke-object-status')
    assert.ok(objectStatus?.classList.contains('sapMObjStatusSuccess'), 'built ObjectStatus renders its semantic state')
    assert.ok(objectStatus?.classList.contains('w-64'), 'consumer utility class reaches the ObjectStatus root')
    assert.equal(dom.window.getComputedStyle(objectStatus).width, '256px', 'consumer utility width overrides the ObjectStatus root width')
    assert.equal(objectStatus?.getAttribute('role'), 'button', 'built active ObjectStatus exposes its button role')
    assert.equal(apiContract.objectStatusGetState(), 'Success', 'built ObjectStatus exposes its state API')
    apiContract.objectStatusSetText('Ready')
    await apiContract.nextTick()
    assert.equal(objectStatus?.querySelector('.sapMObjStatusText')?.textContent, 'Ready', 'built ObjectStatus exposes text setter')
    apiContract.objectStatusFirePress()
    assert.ok(objectStatus?.querySelector('.sapMObjStatusText'), 'built ObjectStatus remains mounted after press')
    const vbox = dom.window.document.querySelector('#consumer-smoke-vbox')
    assert.ok(vbox?.classList.contains('sapMVBox'), 'built package exports and mounts VBox')
    assert.equal(vbox?.querySelectorAll(':scope > .sapMFlexItem').length, 2, 'built VBox renders both child items')
    assert.equal(vbox?.style.gap, '0.5rem', 'built VBox forwards the inherited FlexBox gap property')
    assert.equal(apiContract.vboxGetDirection(), 'Column', 'built VBox defaults to vertical layout')
    assert.equal(apiContract.vboxGetMetadataName(), 'sap.m.VBox', 'built VBox reports its own metadata')
    const hbox = dom.window.document.querySelector('#consumer-smoke-hbox')
    assert.ok(hbox?.classList.contains('sapMHBox'), 'built package exports and mounts HBox')
    assert.equal(hbox?.querySelectorAll(':scope > .sapMFlexItem').length, 2, 'built HBox renders both child items')
    assert.equal(hbox?.style.gap, '0.5rem', 'built HBox forwards the inherited FlexBox gap property')
    assert.equal(apiContract.hboxGetDirection(), 'Row', 'built HBox defaults to horizontal layout')
    assert.equal(apiContract.hboxGetMetadataName(), 'sap.m.HBox', 'built HBox reports its own metadata')
    const link = dom.window.document.querySelector('#consumer-smoke-link')
    assert.ok(link, 'built package exports and mounts Link')
    assert.equal(link.getAttribute('href'), '/details', 'built Link renders its target URL')
    assert.equal(apiContract.linkAccessKeysFocusTarget(), link, 'built Link exposes its rendered anchor as the access-key focus target')
    assert.equal(apiContract.linkSetVisible(false), false, 'built Link exposes inherited visibility setter')
    await apiContract.nextTick()
    assert.equal(dom.window.document.querySelector('#consumer-smoke-link'), null, 'built Link hides its rendered anchor')
    assert.ok(dom.window.document.querySelector('#sap-ui-invisible-consumer-smoke-link')?.classList.contains('sapUiHiddenPlaceholder'), 'built Link renders the SAP hidden placeholder')
    assert.equal(apiContract.linkSetVisible(true), true, 'built Link can be made visible through its inherited setter')
    await apiContract.nextTick()
    const visibleLink = dom.window.document.querySelector('#consumer-smoke-link')
    assert.ok(visibleLink, 'built Link restores its anchor when made visible')
    assert.equal(apiContract.linkAccessKeysFocusTarget(), visibleLink, 'built Link exposes the restored rendered anchor as its access-key focus target')
    const linkTileContent = dom.window.document.querySelector('#consumer-smoke-link-tile-content-container')
    assert.ok(linkTileContent?.classList.contains('sapLTC'), 'built package exports and mounts LinkTileContent')
    assert.equal(linkTileContent?.querySelector('.sapMLnk')?.textContent, 'Explore products', 'built LinkTileContent renders its nested Link')
    assert.equal(apiContract.linkTileContentMetadataName(), 'sap.m.LinkTileContent', 'built LinkTileContent exposes SAP metadata')
    assert.equal(apiContract.linkTileContentMetadataExportName, 'sap.m.LinkTileContent', 'built package exports LinkTileContent metadata')
    assert.equal(apiContract.linkTileContentText(), 'Explore products', 'built LinkTileContent exposes its text property')
    assert.equal(apiContract.linkTileContentInstanceIsHBox(), true, 'built LinkTileContent exposes its HBox instance')
    const busyIndicator = dom.window.document.querySelector('#consumer-smoke-busy-indicator')
    assert.ok(busyIndicator?.querySelector('.sapMBusyIndicatorBusyArea'), 'built package exports and mounts BusyIndicator')
    assert.equal(busyIndicator?.style.fontSize, '2rem', 'built BusyIndicator applies its fluent size setter')
    assert.equal(busyIndicator?.querySelector('.sapMLabel')?.textContent, 'Loading consumer', 'built BusyIndicator applies its fluent text setter')
    assert.equal(apiContract.busyIndicatorMetadataName, 'sap.m.BusyIndicator', 'built BusyIndicator exposes SAP metadata')
    assert.equal(apiContract.busyIndicatorText, 'Loading consumer', 'built BusyIndicator exposes its text getter')
    assert.equal(apiContract.busyIndicatorSize, '2rem', 'built BusyIndicator exposes its size getter')
    assert.equal(apiContract.busyIndicatorAccessibilityDescription, 'Loading consumer', 'built BusyIndicator exposes accessibility information')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-draft-indicator .sapMLabel')?.textContent, 'Draft updated', 'built package exports and mounts DraftIndicator')
    assert.equal(apiContract.draftIndicatorMetadataName, 'sap.m.DraftIndicator', 'built DraftIndicator exposes SAP metadata')
    assert.equal(apiContract.draftIndicatorState, 'Saved', 'built DraftIndicator exposes its current state')
    assert.equal(apiContract.draftIndicatorMinDisplayTime, 0, 'built DraftIndicator exposes its minimum display time')
    assert.equal(apiContract.draftIndicatorSetMinDisplayTime(250), 250, 'built DraftIndicator applies its fluent minimum display time setter')
    assert.equal(apiContract.draftIndicatorLabelText, 'Draft updated', 'built DraftIndicator exposes its label aggregation')
    assert.ok(dom.window.document.querySelector('#consumer-smoke-split-container .sapMSplitContainerMaster'), 'built package exports and mounts SplitContainer master area')
    assert.ok(dom.window.document.querySelector('#consumer-smoke-split-container .sapMSplitContainerDetail'), 'built package exports and mounts SplitContainer detail area')
    assert.equal(apiContract.splitContainerMetadataName, 'sap.m.SplitContainer', 'built SplitContainer exposes SAP metadata')
    assert.equal(apiContract.splitContainerInitialMode, 'ShowHideMode', 'built SplitContainer exposes its default mode')
    assert.equal(apiContract.splitContainerModeAfterSet, 'HideMode', 'built SplitContainer applies its fluent mode setter')
    assert.equal(apiContract.splitContainerMasterPageCount, 1, 'built SplitContainer exposes master pages')
    assert.equal(apiContract.splitContainerDetailPageCount, 1, 'built SplitContainer exposes detail pages')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-progress-indicator')?.getAttribute('aria-valuenow'), '75', 'built package exports and mounts ProgressIndicator')
    assert.equal(apiContract.progressIndicatorMetadataName, 'sap.m.ProgressIndicator', 'built ProgressIndicator exposes SAP metadata')
    assert.equal(apiContract.progressIndicatorTooltip, 'Consumer progress details', 'built ProgressIndicator exposes inherited tooltip API')
    assert.equal(apiContract.progressIndicatorLabelledBy, 'consumer-progress-label', 'built ProgressIndicator exposes ARIA association API')
    assert.equal(apiContract.progressIndicatorLayoutDataWidth, '12rem', 'built ProgressIndicator exposes inherited layoutData API')
    assert.equal(apiContract.titleMetadataName, 'sap.m.Title', 'built Title exposes SAP metadata')
    assert.equal(apiContract.titleTooltipText, 'Consumer title control tooltip', 'built Title exposes TooltipBase API')
    assert.equal(apiContract.titleLayoutDataShrinkable, true, 'built Title exposes inherited layoutData API')
    assert.equal(apiContract.objectNumberNumber(), '42', 'built ObjectNumber exposes the SAP number property')
    apiContract.setObjectNumberTooltipControl()
    assert.equal(apiContract.objectNumberTooltipText(), 'Consumer number help', 'built ObjectNumber resolves TooltipBase control text')
    assert.equal(apiContract.objectNumberTooltipBase(), 'Consumer number help', 'built ObjectNumber preserves its TooltipBase object aggregation')
    assert.equal(apiContract.removeObjectNumberTooltip(), 'Consumer number help', 'built ObjectNumber exposes inherited tooltip removal')
    assert.equal(apiContract.objectNumberMetadataName(), 'sap.m.ObjectNumber', 'built ObjectNumber exposes SAP runtime metadata')
    assert.equal(apiContract.objectNumberIsControl(), true, 'built ObjectNumber reports Control identity')
    assert.equal(apiContract.objectNumberMetadataExportName, 'sap.m.ObjectNumber', 'built package exports ObjectNumber metadata')
    assert.equal(apiContract.objectNumberSetTextDirection('RTL'), 'RTL', 'built ObjectNumber exposes fluent text direction setters')
    assert.equal(apiContract.objectNumberSetTooltip('Built consumer tooltip'), 'Built consumer tooltip', 'built ObjectNumber exposes tooltip setters')
    assert.equal(apiContract.objectNumberAccessibilityDescription(), '42 items Value State Success', 'built ObjectNumber exposes accessibility information')
    assert.deepEqual(apiContract.objectNumberSetAriaLabelledBy('consumer-number-label'), ['consumer-number-label'], 'built ObjectNumber exposes association APIs')
    assert.equal(apiContract.objectNumberUnit(), 'items', 'built ObjectNumber exposes the unit property')
    assert.equal(apiContract.objectNumberNumberUnit(), 'pieces', 'built ObjectNumber exposes the deprecated numberUnit property separately')
    assert.equal(apiContract.objectStatusTooltipAsString(), 'Status details', 'built ObjectStatus exposes TooltipBase string API')
    apiContract.setObjectStatusTooltipControl()
    assert.equal(apiContract.objectStatusTooltipText(), 'Consumer status help', 'built ObjectStatus resolves TooltipBase controls from the tooltip aggregation')
    assert.equal(apiContract.objectStatusTooltipBase(), 'Consumer status help', 'built ObjectStatus preserves TooltipBase aggregation controls')
    assert.equal(apiContract.objectIdentifierTooltipAsString(), 'Identifier details', 'built ObjectIdentifier exposes TooltipBase string API')
    apiContract.setObjectIdentifierTooltipControl()
    assert.equal(apiContract.objectIdentifierTooltipText(), 'Consumer identifier help', 'built ObjectIdentifier resolves TooltipBase control text')
    assert.equal(apiContract.objectIdentifierTooltipBase(), 'Consumer identifier help', 'built ObjectIdentifier preserves its TooltipBase object aggregation')
    assert.equal(apiContract.objectMarkerTooltipAsString(), 'Marker details', 'built ObjectMarker exposes TooltipBase string API')
    apiContract.setObjectMarkerTooltipControl()
    assert.equal(apiContract.objectMarkerTooltipText(), 'Consumer marker help', 'built ObjectMarker resolves TooltipBase control text')
    assert.equal(apiContract.objectMarkerTooltipBase(), 'Consumer marker help', 'built ObjectMarker preserves its TooltipBase object aggregation')
    const objectAttributeRoot = dom.window.document.querySelector('#consumer-smoke-object-attribute')
    assert.ok(objectAttributeRoot, 'built package exports and mounts ObjectAttribute')
    assert.equal(apiContract.objectAttributeMetadataName(), 'sap.m.ObjectAttribute', 'built ObjectAttribute exposes SAP class metadata')
    assert.equal(apiContract.objectAttributeGetText(), 'Northwind', 'built ObjectAttribute exposes its text property')
    assert.equal(apiContract.objectAttributeTooltipAsString(), 'Customer attribute', 'built ObjectAttribute exposes the inherited TooltipBase string API')
    apiContract.setObjectAttributeTooltipControl()
    assert.equal(apiContract.objectAttributeTooltipText(), 'Consumer attribute help', 'built ObjectAttribute resolves TooltipBase control text')
    assert.equal(apiContract.objectAttributeTooltipBase(), 'Consumer attribute help', 'built ObjectAttribute preserves its TooltipBase object aggregation')
    apiContract.setObjectAttributeCustomContent()
    await apiContract.nextTick()
    assert.equal(apiContract.objectAttributeCustomContentText(), 'Consumer details', 'built ObjectAttribute exposes its customContent aggregation')
    assert.equal(objectAttributeRoot.querySelector('.sapMLnk')?.textContent, 'Consumer details', 'built ObjectAttribute renders API-provided custom content')
    assert.equal(apiContract.removeObjectAttributeCustomContent(), true, 'built ObjectAttribute removes customContent aggregations')
    await apiContract.nextTick()
    assert.equal(objectAttributeRoot.querySelector('.sapMObjectAttributeText')?.textContent, 'Northwind', 'built ObjectAttribute restores property text when custom content is removed')
    objectAttributeRoot.querySelector('.sapMObjectAttributeText')?.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
    assert.equal(apiContract.objectAttributePressCount(), 1, 'built ObjectAttribute emits the active press event')
    const objectIdentifierRoot = dom.window.document.querySelector('#consumer-smoke-object-identifier')
    assert.ok(objectIdentifierRoot, 'built package exports and mounts ObjectIdentifier')
    assert.equal(apiContract.objectIdentifierMetadataName(), 'sap.m.ObjectIdentifier', 'built ObjectIdentifier exposes SAP class metadata')
    assert.equal(apiContract.objectIdentifierGetTitle(), 'Notebook', 'built ObjectIdentifier exposes its title property')
    objectIdentifierRoot.querySelector('.sapMObjectIdentifierTitle .sapMLnk')?.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))
    assert.equal(apiContract.objectIdentifierPressCount(), 1, 'built ObjectIdentifier emits active title presses')
    const objectMarkerRoot = dom.window.document.querySelector('#consumer-smoke-object-marker')
    assert.ok(objectMarkerRoot, 'built package exports and mounts ObjectMarker')
    assert.equal(apiContract.objectMarkerMetadataName(), 'sap.m.ObjectMarker', 'built ObjectMarker exposes SAP class metadata')
    assert.equal(apiContract.objectMarkerGetAdditionalInfo(), 'Alex', 'built ObjectMarker exposes its additionalInfo property')
    apiContract.objectMarkerFirePress()
    assert.equal(apiContract.objectMarkerPressCount(), 1, 'built ObjectMarker fires its press event')
    assert.equal(apiContract.inputLastValueMethod, 'function', 'built Input forwards inherited InputBase helper methods')
    assert.equal(apiContract.inputLastValue(), 'HT-1000', 'built Input exposes the inherited last-value state')
    assert.equal(apiContract.inputSuggestionItemCount(), 1, 'built Input exposes its suggestion aggregation')
    apiContract.openInputSuggestions()
    await apiContract.nextTick()
    await apiContract.nextTick()
    await apiContract.nextTick()
    const suggestionPopup = dom.window.document.querySelector('#consumer-smoke-input-suggestions')
    assert.ok(suggestionPopup, 'built Input teleports the suggestion popup into the document')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-input-inner')?.getAttribute('aria-expanded'), 'true')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-input-inner')?.getAttribute('aria-haspopup'), 'dialog')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-input')?.contains(suggestionPopup), false, 'suggestion popup is outside the control root')
    apiContract.closeInputSuggestions()
    await apiContract.nextTick()

    const root = dom.window.document.querySelector('#consumer-smoke-input')
    assert.ok(root, 'built package mounts its Input control')
    assert.ok(root.classList.contains('!w-64'), 'consumer Tailwind utility reaches the control root')
    assert.equal(dom.window.getComputedStyle(root).width, '256px', 'consumer utility overrides the SAP control width')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-input-inner')?.value, 'HT-1000')
    const inputBaseRoot = dom.window.document.querySelector('#consumer-smoke-input-base')
    assert.ok(inputBaseRoot, 'built package mounts the InputBase control directly')
    assert.ok(inputBaseRoot.classList.contains('w-64'), 'consumer Tailwind utility reaches the InputBase root')
    assert.equal(dom.window.getComputedStyle(inputBaseRoot).width, '256px', 'consumer utility overrides the InputBase width')
    assert.equal(dom.window.document.querySelector('#consumer-smoke-input-base-inner')?.value, 'BASE-2000')
    const comboInput = dom.window.document.querySelector('#consumer-smoke-combo-text-field-inner')
    assert.ok(comboInput, 'built package exports and mounts ComboBoxTextField')
    assert.equal(apiContract.comboTextFieldGetValueMethod, 'function', 'ComboBoxTextField exposes live getValue')
    comboInput.value = 'LIVE-4000'
    assert.equal(apiContract.comboTextFieldValue(), 'LIVE-4000', 'ComboBoxTextField reads the live input DOM value')
    apiContract.commitComboTextFieldEnter()
    assert.equal(apiContract.comboTextFieldManagedValue(), 'LIVE-4000', 'ComboBoxTextField Enter commits the live value')
    const comboBoxInput = dom.window.document.querySelector('#consumer-smoke-combo-box-inner')
    assert.ok(comboBoxInput, 'built package exports and mounts ComboBox')
    assert.equal(comboBoxInput.getAttribute('role'), 'combobox', 'ComboBox exposes its accessible input role')
    assert.equal(apiContract.comboBoxSelectedKey(), '1000', 'ComboBox resolves its selected key from the bound value')
    assert.equal(apiContract.comboBoxMetadataName(), 'sap.m.ComboBox', 'ComboBox exposes SAP class metadata')
    assert.equal(apiContract.comboBoxItemText(), 'Market Hall', 'ComboBox exposes its selected item')
    const selectRoot = dom.window.document.querySelector('#consumer-smoke-select')
    assert.ok(selectRoot, 'built package exports and mounts Select')
    assert.equal(selectRoot.querySelector('.sapMSltLabel')?.textContent, 'Market Hall • 1000', 'built Select applies its exported two-column separator prop')
    assert.equal(selectRoot.getAttribute('aria-readonly'), 'true', 'built Select retains its read-only state')
    assert.ok(selectRoot.classList.contains('sapMSltAutoAdjustedWidth'), 'built Select exports the autoAdjustWidth property')
    assert.equal(selectRoot.style.width, '', 'autoAdjustWidth ignores width')
    assert.equal(selectRoot.style.maxWidth, '200px', 'built Select preserves SAP maxWidth rendering with autoAdjustWidth')
    assert.equal(apiContract.selectGetProperty('selectedKey'), '1000', 'built Select reads selectedKey through ManagedObject property access')
    assert.equal(apiContract.selectMetadataName(), 'sap.m.Select', 'built Select exposes SAP class metadata')
    assert.equal(apiContract.selectMetadataItemsType(), 'sap.ui.core.Item', 'built Select metadata describes its items aggregation')
    assert.equal(apiContract.selectHasContent(), true, 'built Select reports item aggregation content')
    assert.equal(apiContract.selectIsControl(), true, 'built Select reflects its inherited Control type')
    assert.equal(apiContract.selectGetVisible(), true, 'built Select exposes inherited Control visibility')
    apiContract.selectSetVisible(false)
    await apiContract.nextTick()
    assert.equal(selectRoot.style.display, 'none', 'built Select hides when inherited visibility is false')
    apiContract.selectSetVisible(true)
    await apiContract.nextTick()
    apiContract.selectSetProperty('selectedKey', '2000')
    await apiContract.nextTick()
    assert.equal(apiContract.selectGetProperty('selectedKey'), '2000', 'built Select writes selectedKey through ManagedObject property access')
    assert.equal(selectRoot.querySelector('.sapMSltLabel')?.textContent, 'Other City • 2000')
    assert.equal(apiContract.searchNextSelectItemByText('Market'), 'Market Hall', 'built Select searches next matching item with wraparound')
    apiContract.selectAddStyleClass('consumer-select-style')
    await apiContract.nextTick()
    assert.equal(apiContract.selectHasStyleClass('consumer-select-style'), true, 'built Select exposes inherited style-class helpers')
    assert.ok(selectRoot.classList.contains('consumer-select-style'))
    const checkBoxRoot = dom.window.document.querySelector('#consumer-smoke-checkbox')
    assert.ok(checkBoxRoot, 'built package exports and mounts CheckBox')
    assert.equal(checkBoxRoot.getAttribute('aria-checked'), 'mixed', 'built CheckBox exposes its mixed selected state')
    assert.equal(checkBoxRoot.getAttribute('aria-required'), 'true', 'built CheckBox exposes its required state')
    assert.equal(apiContract.checkBoxSelected(), true)
    assert.equal(apiContract.checkBoxToString(), 'Element sap.m.CheckBox#consumer-smoke-checkbox', 'built CheckBox matches the inherited Element string representation')
    assert.equal(apiContract.checkBoxPartial(), true)
    assert.equal(apiContract.checkBoxAccessibility().role, 'checkbox')
    assert.equal(apiContract.checkBoxVisible(), true, 'built CheckBox exposes inherited Control visibility')
    assert.equal(apiContract.checkBoxAddStyleClass(), true, 'built CheckBox exposes inherited Element style classes')
    assert.deepEqual(apiContract.checkBoxFieldGroupIds(), [])
    apiContract.setCheckBoxFieldGroupIds(['consumer-group', 'secondary-group'])
    await apiContract.nextTick()
    assert.equal(apiContract.checkCheckBoxFieldGroupIds('consumer-group,secondary-group'), true)
    assert.equal(apiContract.checkCheckBoxFieldGroupIds(['consumer-group', 'missing-group']), false)
    assert.equal(checkBoxRoot.getAttribute('data-ui5-field-group-ids'), 'consumer-group,secondary-group')
    apiContract.triggerCheckBoxFieldGroup(['consumer-group'])
    assert.deepEqual(apiContract.checkBoxFieldGroupIds(), ['consumer-group', 'secondary-group'])
    await apiContract.nextTick()
    assert.ok(checkBoxRoot.classList.contains('consumer-checkbox-style'))
    apiContract.setCheckBoxSelected(false)
    await apiContract.nextTick()
    assert.equal(apiContract.checkBoxSelected(), false, 'built CheckBox exposes SAP selected setters')
    assert.equal(checkBoxRoot.getAttribute('aria-checked'), 'false')
    apiContract.setCheckBoxVisible(false)
    await apiContract.nextTick()
    assert.ok(dom.window.document.querySelector('[data-sap-ui="sap-ui-invisible-consumer-smoke-checkbox"]'), 'built CheckBox renders the SAP hidden placeholder')
    apiContract.setCheckBoxVisible(true)
    await apiContract.nextTick()
    const restoredCheckBoxRoot = dom.window.document.querySelector('#consumer-smoke-checkbox.sapMCb')
    assert.ok(restoredCheckBoxRoot, 'built CheckBox restores its control root after becoming visible')
    assert.ok(restoredCheckBoxRoot.classList.contains('consumer-checkbox-style'), 'built CheckBox restores API-managed classes after showing')
    assert.deepEqual(apiContract.selectFieldGroupIds(), ['consumer-initial-group'])
    assert.equal(apiContract.checkSelectFieldGroupIds('consumer-initial-group'), true)
    assert.deepEqual(apiContract.controlsBySelectFieldGroupId('consumer-initial-group'), [])
    apiContract.addSelectFieldGroupDependent()
    assert.deepEqual(apiContract.selectFieldGroupControlIds(), ['consumer-select-dependent', 'consumer-select-nested-dependent'])
    assert.deepEqual(apiContract.selectFieldGroupControlIds('consumer-nested-group'), ['consumer-select-nested-dependent'])
    apiContract.setSelectFieldGroupIds(['consumer-group'])
    await apiContract.nextTick()
    assert.deepEqual(apiContract.selectFieldGroupIds(), ['consumer-group'])
    assert.equal(selectRoot.getAttribute('data-ui5-field-group-ids'), 'consumer-group')
    apiContract.triggerSelectFieldGroup(['consumer-group'])
    assert.deepEqual(apiContract.selectValidationGroups(), ['consumer-group'])
    assert.deepEqual(apiContract.selectAriaLabelledBy(), [])
    apiContract.addSelectAriaLabelledBy('consumer-select-label')
    await apiContract.nextTick()
    assert.deepEqual(apiContract.selectAriaLabelledBy(), ['consumer-select-label'])
    assert.equal(selectRoot.getAttribute('aria-labelledby'), 'consumer-select-label')
    assert.equal(apiContract.removeSelectAriaLabelledBy(0), 'consumer-select-label')
    await apiContract.nextTick()
    assert.deepEqual(apiContract.selectAriaLabelledBy(), [])
    apiContract.addSelectAriaLabelledBy('consumer-select-label')
    await apiContract.nextTick()
    assert.deepEqual(apiContract.removeAllSelectAriaLabelledBy(), ['consumer-select-label'])
    await apiContract.nextTick()
    const iconOnlySelect = dom.window.document.querySelector('#consumer-smoke-icon-only-select')
    assert.ok(iconOnlySelect?.classList.contains('sapMSltIconOnly'), 'built package exports the IconOnly Select type')
    assert.equal(iconOnlySelect?.getAttribute('role'), 'button', 'closed IconOnly Select is exposed as a button')
    assert.equal(iconOnlySelect?.querySelector('.sapMSltIcon')?.getAttribute('data-sap-ui-icon-content'), '\uE00D', 'built IconOnly Select renders the SAP search icon')
    assert.equal(apiContract.inputBaseMethod, 'function', 'built InputBase exposes the EnabledPropagator method')
    assert.equal(apiContract.inputBaseOptOutResult, undefined, 'EnabledPropagator matches SAP void return behavior')
    assert.equal(apiContract.inputBaseEnabled, true, 'InputBase retains its own enabled state when propagation is disabled')
    apiContract.setInputBaseName(42)
    assert.equal(apiContract.inputBaseName(), '42', 'built InputBase applies SAP string-property coercion')
    assert.throws(() => apiContract.setInputBaseValueState('Critical'), /expected sap\.ui\.core\.ValueState/, 'built InputBase rejects invalid enum values')
    assert.equal(apiContract.inputBaseValueState(), 'None', 'invalid enum values do not mutate built InputBase state')
    assert.throws(() => apiContract.setInputBaseEnabled('false'), /expected boolean/, 'built InputBase rejects invalid boolean values')
    assert.equal(apiContract.getInputBaseEnabled(), true, 'invalid boolean values do not change built InputBase state')
    assert.throws(() => apiContract.getUnknownInputBaseProperty(), /Property "unknown" does not exist/, 'built InputBase rejects unknown ManagedObject properties')
    assert.equal(apiContract.destroyInputBase(), undefined, 'built InputBase destroy matches SAP void return behavior')
    assert.equal(dom.window.document.getElementById('consumer-smoke-input-base'), null, 'built InputBase synchronously detaches from the document')
    await apiContract.nextTick()
    assert.equal(dom.window.document.getElementById('consumer-smoke-input-base'), null, 'Vue finishes destroying the detached built InputBase cleanly')
  }
  finally {
    dom.window.__ui5ConsumerApiContract?.unmountApp()
    dom.window.close()
    for (const [name, descriptor] of previousGlobals) {
      if (descriptor)
        Object.defineProperty(globalThis, name, descriptor)
      else
        delete globalThis[name]
    }
  }

  console.log('Built package consumer smoke passed: Avatar/Image/ImageContent/Bar/FormattedText/GenericTag/Toolbar, Breadcrumbs, Dialog/MaskInput/BusyDialog/BusyIndicator/CheckBox, ColorPalette/ColorPalettePopover, CustomListItem/CustomTreeItem/Tree/Wizard/WizardStep/ObjectListItem/StandardListItem/FacetFilter/FacetFilterList/FacetFilterItem, DataStateIndicator/DraftIndicator, FeedContent/FeedInput/FlexBox/TileContent/GenericTile/ActionTileContent/LinkTileContent, Input/InputBase/InputListItem/SearchField/StepInput/TextArea, Label/Link/ListItemAction/Menu/MenuButton/MenuItem/OverflowToolbarMenuButton/MessageStrip/NumericContent/ObjectAttribute/ObjectHeader/ObjectIdentifier/ObjectMarker/ObjectStatus/ObjectNumber/OverflowToolbarButton/OverflowToolbarToggleButton/PagingButton/PlanningCalendar/SinglePlanningCalendar/ProgressIndicator/RatingIndicator/RadioButton/RadioButtonGroup/SegmentedButton/Switch/TileAttribute/Title/ToolbarSpacer/ToolbarSeparator/HBox/VBox, NotificationList/NotificationListItem/NotificationListGroup, SelectionDetails/VariantManagement/TableSelectDialog/DynamicDateRange/ViewSettingsDialog/ResponsiveTable, ComboBoxTextField, Select field-group/association API, suggestion popup teleport/accessibility, ManagedObject validation, Horizon CSS/fonts, and Tailwind utility overrides.')
}
finally {
  await rm(consumerRoot, { recursive: true, force: true })
}
