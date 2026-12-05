import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.MenuButton metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5MenuButtonMetadata = createMetadata(
  'sap.m.MenuButton',
  'sap.m',
  ui5ControlMetadata,
  {
    text: { name: 'text', type: 'string', defaultValue: null, group: 'Misc' },
    type: { name: 'type', type: 'sap.m.ButtonType', defaultValue: 'Default', group: 'Appearance' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Misc' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Appearance' },
    activeIcon: { name: 'activeIcon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Misc' },
    iconDensityAware: { name: 'iconDensityAware', type: 'boolean', defaultValue: true, group: 'Misc' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    buttonMode: { name: 'buttonMode', type: 'sap.m.MenuButtonMode', defaultValue: 'Regular', group: 'Misc' },
    menuPosition: { name: 'menuPosition', type: 'sap.ui.core.Popup.Dock', defaultValue: 'BeginBottom', group: 'Misc', since: '1.56.0' },
    useDefaultActionOnly: { name: 'useDefaultActionOnly', type: 'boolean', defaultValue: false, group: 'Behavior' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance' },
  },
  {
    menu: { name: 'menu', type: 'sap.m.Menu', multiple: false, singularName: 'menu', bindable: true },
    _button: { name: '_button', type: 'sap.ui.core.Control', multiple: false, visibility: 'hidden' },
  },
  {
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
  },
  {
    defaultAction: { name: 'defaultAction', type: 'sap.ui.base.Event' },
    beforeMenuOpen: { name: 'beforeMenuOpen', type: 'sap.ui.base.Event', since: '1.94.0' },
  },
  {},
  ['setButtonMode', 'openMenuByKeyboard', 'getFocusDomRef', 'getIdForLabel', 'getToolbarInteractive', 'getFormDoNotAdjustWidth'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent', 'sap.m.IToolbarInteractiveControl'], defaultAggregationName: 'menu' },
)
