import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.FeedInput metadata from the pinned OpenUI5 source. */
export const ui5FeedInputMetadata = createMetadata(
  'sap.m.FeedInput',
  'sap.m',
  ui5ControlMetadata,
  {
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    rows: { name: 'rows', type: 'int', defaultValue: 2, group: 'Appearance' },
    showExceededText: { name: 'showExceededText', type: 'boolean', defaultValue: false, group: 'Behavior' },
    maxLength: { name: 'maxLength', type: 'int', defaultValue: 0, group: 'Behavior' },
    growing: { name: 'growing', type: 'boolean', defaultValue: false, group: 'Behavior' },
    growingMaxLines: { name: 'growingMaxLines', type: 'int', defaultValue: 0, group: 'Behavior' },
    placeholder: { name: 'placeholder', type: 'string', defaultValue: 'Post something here', group: 'Appearance' },
    value: { name: 'value', type: 'string', defaultValue: null, group: 'Data', bindable: true },
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Data' },
    iconDisplayShape: { name: 'iconDisplayShape', type: 'sap.m.AvatarShape', defaultValue: 'Circle' },
    iconInitials: { name: 'iconInitials', type: 'string', defaultValue: '' },
    iconSize: { name: 'iconSize', type: 'sap.m.AvatarSize', defaultValue: 'M' },
    showIcon: { name: 'showIcon', type: 'boolean', defaultValue: true, group: 'Behavior' },
    iconDensityAware: { name: 'iconDensityAware', type: 'boolean', defaultValue: true, group: 'Appearance', deprecatedSince: '1.88.0' },
    buttonTooltip: { name: 'buttonTooltip', type: 'any', defaultValue: 'Submit', group: 'Accessibility' },
    ariaLabelForPicture: { name: 'ariaLabelForPicture', type: 'string', defaultValue: null, group: 'Accessibility', deprecatedSince: '1.88.0' },
  },
  {
    _avatar: { name: '_avatar', type: 'sap.m.Avatar', multiple: false, visibility: 'hidden' },
    actions: { name: 'actions', type: 'sap.ui.core.Control', multiple: true },
  },
  {},
  { post: { name: 'post', type: 'sap.m.FeedInput.PostEvent', parameters: { value: { name: 'value', type: 'string' } } } },
  {},
  ['enablePostButton'],
  { stereotype: 'control', defaultAggregationName: 'actions' },
)
