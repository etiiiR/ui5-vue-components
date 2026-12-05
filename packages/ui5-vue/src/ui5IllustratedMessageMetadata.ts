import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Metadata from OpenUI5 1.153.0 sap.m.IllustratedMessage. */
export const ui5IllustratedMessageMetadata = createMetadata(
  'sap.m.IllustratedMessage',
  'sap.m',
  ui5ControlMetadata,
  {
    description: { name: 'description', type: 'string', defaultValue: '', group: 'Misc' },
    enableDefaultTitleAndDescription: { name: 'enableDefaultTitleAndDescription', type: 'boolean', defaultValue: true, group: 'Appearance', since: '1.111.0' },
    enableFormattedText: { name: 'enableFormattedText', type: 'boolean', defaultValue: false, group: 'Appearance' },
    enableVerticalResponsiveness: { name: 'enableVerticalResponsiveness', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.104.0' },
    illustrationSize: { name: 'illustrationSize', type: 'sap.m.IllustratedMessageSize', defaultValue: 'Auto', group: 'Appearance' },
    illustrationType: { name: 'illustrationType', type: 'string', defaultValue: 'sapIllus-NoSearchResults', group: 'Appearance' },
    src: { name: 'src', type: 'sap.ui.core.URI', defaultValue: '', group: 'Data', since: '1.132.0' },
    title: { name: 'title', type: 'string', defaultValue: '', group: 'Misc' },
    ariaTitleLevel: { name: 'ariaTitleLevel', type: 'sap.ui.core.TitleLevel', defaultValue: 'Auto', group: 'Appearance', since: '1.111.0' },
    decorative: { name: 'decorative', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.138.0' },
  },
  { additionalContent: { name: 'additionalContent', type: 'sap.ui.core.Control', multiple: true } },
  {
    illustrationAriaLabelledBy: { name: 'illustrationAriaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'illustrationAriaLabelledBy', since: '1.106.0' },
    illustrationAriaDescribedBy: { name: 'illustrationAriaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'illustrationAriaDescribedBy', since: '1.133.0' },
  },
  {},
  {},
  ['getDomRef', 'getAccessibilityReferences', 'getAccessibilityInfo', 'removeAllAriaLabelledBy', 'removeAllAriaDescribedBy', 'addStyleClass', 'removeStyleClass', 'hasStyleClass', 'toggleStyleClass'],
  { stereotype: 'control' },
)
