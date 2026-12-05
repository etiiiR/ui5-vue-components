import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.Link metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5LinkMetadata = createMetadata(
  'sap.m.Link',
  'sap.m',
  ui5ControlMetadata,
  {
    text: { name: 'text', type: 'string', defaultValue: '', group: 'Data' },
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: '', group: 'Appearance', since: '1.128' },
    endIcon: { name: 'endIcon', type: 'sap.ui.core.URI', defaultValue: '', group: 'Appearance', since: '1.128' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    target: { name: 'target', type: 'string', defaultValue: null, group: 'Behavior' },
    rel: { name: 'rel', type: 'string', defaultValue: null, group: 'Behavior', since: '1.84' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    href: { name: 'href', type: 'sap.ui.core.URI', defaultValue: null, group: 'Data' },
    validateUrl: { name: 'validateUrl', type: 'boolean', defaultValue: false, group: 'Data', since: '1.54' },
    wrapping: { name: 'wrapping', type: 'boolean', defaultValue: false, group: 'Appearance' },
    textAlign: { name: 'textAlign', type: 'sap.ui.core.TextAlign', defaultValue: 'Initial', group: 'Appearance', since: '1.28' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.28' },
    subtle: { name: 'subtle', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.22' },
    emphasized: { name: 'emphasized', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.22' },
    ariaHasPopup: { name: 'ariaHasPopup', type: 'sap.ui.core.aria.HasPopup', defaultValue: 'None', group: 'Accessibility', since: '1.86' },
    accessibleRole: { name: 'accessibleRole', type: 'sap.m.LinkAccessibleRole', defaultValue: 'Default', group: 'Accessibility', since: '1.104' },
    reactiveAreaMode: { name: 'reactiveAreaMode', type: 'sap.m.ReactiveAreaMode', defaultValue: 'Inline', group: 'Appearance', since: '1.133' },
    emptyIndicatorMode: { name: 'emptyIndicatorMode', type: 'sap.m.EmptyIndicatorMode', defaultValue: 'Off', group: 'Appearance', since: '1.89' },
    highlightAccKeysRef: { name: 'highlightAccKeysRef', type: 'boolean', defaultValue: false, visibility: 'hidden' },
    accesskey: { name: 'accesskey', type: 'string', defaultValue: '', visibility: 'hidden' },
  },
  {
    _icon: { name: '_icon', type: 'sap.ui.core.Icon', multiple: false, visibility: 'hidden' },
    _endIcon: { name: '_endIcon', type: 'sap.ui.core.Icon', multiple: false, visibility: 'hidden' },
  },
  {
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
  },
  {
    press: { name: 'press', type: 'sap.ui.base.Event', parameters: { ctrlKey: { name: 'ctrlKey', type: 'boolean', since: '1.58' }, metaKey: { name: 'metaKey', type: 'boolean', since: '1.58' } } },
  },
  {},
  ['getAccessibilityInfo', '_getToolbarInteractive', '_getTabindex', '_determineSelfReferencePresence', 'getFormDoNotAdjustWidth', 'getFormFormattedValue', 'getFormValueProperty', 'getFormObservingProperties', 'getFormRenderAsControl', 'hasLabelableHTMLElement', 'setIcon', 'setEndIcon'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IShrinkable', 'sap.ui.core.IFormContent', 'sap.ui.core.ISemanticFormContent', 'sap.ui.core.IAccessKeySupport', 'sap.m.IToolbarInteractiveControl', 'sap.ui.core.ILabelable'] },
)
