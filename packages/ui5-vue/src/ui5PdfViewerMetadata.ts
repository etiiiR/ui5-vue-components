import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5PdfViewerMetadata = createMetadata(
  'sap.m.PDFViewer',
  'sap.m',
  ui5ControlMetadata,
  {
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
    source: { name: 'source', type: 'sap.ui.core.URI', defaultValue: null, group: 'Misc' },
    errorMessage: { name: 'errorMessage', type: 'string', defaultValue: null, group: 'Misc', deprecated: true },
    errorPlaceholderMessage: { name: 'errorPlaceholderMessage', type: 'string', defaultValue: null, group: 'Misc' },
    popupHeaderTitle: { name: 'popupHeaderTitle', type: 'string', defaultValue: null, group: 'Misc', deprecated: true },
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Misc' },
    showDownloadButton: { name: 'showDownloadButton', type: 'boolean', defaultValue: true, group: 'Misc' },
    displayType: { name: 'displayType', type: 'sap.m.PDFViewerDisplayType', defaultValue: 'Auto', group: 'Misc' },
    isTrustedSource: { name: 'isTrustedSource', type: 'boolean', defaultValue: false, group: 'Misc' },
  },
  {
    errorPlaceholder: { name: 'errorPlaceholder', type: 'sap.ui.core.Control', multiple: false },
    popupButtons: { name: 'popupButtons', type: 'sap.m.Button', multiple: true, singularName: 'popupButton' },
  },
  {},
  {
    loaded: { name: 'loaded', parameters: {} },
    error: { name: 'error', parameters: { target: { name: 'target', type: 'any' } } },
    sourceValidationFailed: { name: 'sourceValidationFailed', parameters: {}, deprecated: true },
  },
  {},
  ['getAccessibilityInfo', 'open'],
  { stereotype: 'control' },
)
