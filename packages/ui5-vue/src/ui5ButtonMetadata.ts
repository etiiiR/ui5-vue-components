import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.Button metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5ButtonMetadata = createMetadata(
  'sap.m.Button',
  'sap.m',
  ui5ControlMetadata,
  {
    text: { name: 'text', type: 'string', defaultValue: '', group: 'Misc' },
    type: { name: 'type', type: 'sap.m.ButtonType', defaultValue: 'Default', group: 'Appearance' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Misc' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: '', group: 'Appearance' },
    iconFirst: { name: 'iconFirst', type: 'boolean', defaultValue: true, group: 'Appearance' },
    activeIcon: { name: 'activeIcon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Misc' },
    iconDensityAware: { name: 'iconDensityAware', type: 'boolean', defaultValue: true, group: 'Misc' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.28.0' },
    ariaHasPopup: { name: 'ariaHasPopup', type: 'sap.ui.core.aria.HasPopup', defaultValue: 'None', group: 'Accessibility', since: '1.84.0' },
    accessibleRole: { name: 'accessibleRole', type: 'sap.m.ButtonAccessibleRole', defaultValue: 'Default', group: 'Accessibility', since: '1.114.0' },
    highlightAccKeysRef: { name: 'highlightAccKeysRef', type: 'boolean', defaultValue: false, visibility: 'hidden' },
    accesskey: { name: 'accesskey', type: 'string', defaultValue: '', visibility: 'hidden' },
    badgeStyle: { name: 'badgeStyle', type: 'sap.m.BadgeStyle', defaultValue: 'Default', group: 'Misc', since: '1.132.0' },
  },
  {},
  {
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
  },
  {
    tap: { name: 'tap', type: 'sap.m.Button.TapEvent', deprecatedSince: '1.20' },
    press: { name: 'press', type: 'sap.m.Button.PressEvent' },
  },
  {},
  ['getAccessibilityInfo', 'getFocusDomRef', 'focus'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent', 'sap.ui.core.IAccessKeySupport', 'sap.m.IToolbarInteractiveControl'] },
)
