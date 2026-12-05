import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Metadata from OpenUI5 1.153.0 sap.m.BusyDialog. */
export const ui5BusyDialogMetadata = createMetadata(
  'sap.m.BusyDialog',
  'sap.m',
  ui5ControlMetadata,
  {
    text: { name: 'text', type: 'string', defaultValue: '', group: 'Appearance' },
    title: { name: 'title', type: 'string', defaultValue: '', group: 'Appearance' },
    customIcon: { name: 'customIcon', type: 'sap.ui.core.URI', defaultValue: '', group: 'Appearance' },
    customIconRotationSpeed: { name: 'customIconRotationSpeed', type: 'int', defaultValue: 1000, group: 'Appearance' },
    customIconDensityAware: { name: 'customIconDensityAware', type: 'boolean', defaultValue: true },
    customIconWidth: { name: 'customIconWidth', type: 'sap.ui.core.CSSSize', defaultValue: '44px', group: 'Appearance' },
    customIconHeight: { name: 'customIconHeight', type: 'sap.ui.core.CSSSize', defaultValue: '44px', group: 'Appearance' },
    cancelButtonText: { name: 'cancelButtonText', type: 'string', defaultValue: '', group: 'Misc' },
    showCancelButton: { name: 'showCancelButton', type: 'boolean', defaultValue: false, group: 'Appearance' },
    titleAlignment: { name: 'titleAlignment', type: 'sap.m.TitleAlignment', defaultValue: 'Auto', group: 'Misc', since: '1.72.0' },
  },
  {},
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' } },
  { close: { name: 'close', type: 'sap.m.BusyDialog.CloseEvent', parameters: { cancelPressed: { name: 'cancelPressed', type: 'boolean' } } } },
  {},
  ['open', 'close', 'setTooltip', 'getTooltip', 'getDomRef', 'addStyleClass', 'removeStyleClass', 'hasStyleClass', 'toggleStyleClass'],
  { stereotype: 'control' },
)
