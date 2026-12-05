import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.ObjectIdentifier metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ObjectIdentifierMetadata = createMetadata(
  'sap.m.ObjectIdentifier',
  'sap.m',
  ui5ControlMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Data' },
    text: { name: 'text', type: 'string', defaultValue: null, group: 'Data' },
    badgeNotes: { name: 'badgeNotes', type: 'boolean', defaultValue: null, group: 'Misc', deprecatedSince: '1.24.0' },
    badgePeople: { name: 'badgePeople', type: 'boolean', defaultValue: null, group: 'Misc', deprecatedSince: '1.24.0' },
    badgeAttachments: { name: 'badgeAttachments', type: 'boolean', defaultValue: null, group: 'Misc', deprecatedSince: '1.24.0' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance' },
    titleActive: { name: 'titleActive', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.26.0' },
    reactiveAreaMode: { name: 'reactiveAreaMode', type: 'sap.m.ReactiveAreaMode', defaultValue: 'Inline', group: 'Appearance', since: '1.133.0' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.28.0' },
    emptyIndicatorMode: { name: 'emptyIndicatorMode', type: 'sap.m.EmptyIndicatorMode', defaultValue: 'Off', group: 'Appearance', since: '1.89.0' },
  },
  {
    _titleControl: { name: '_titleControl', type: 'sap.ui.core.Control', multiple: false, visibility: 'hidden' },
    _textControl: { name: '_textControl', type: 'sap.ui.core.Control', multiple: false, visibility: 'hidden' },
  },
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' } },
  { titlePress: { name: 'titlePress', type: 'sap.m.ObjectIdentifier.TitlePressEvent', parameters: { domRef: { name: 'domRef', type: 'object' } } } },
  {},
  ['getAccessibilityInfo'],
  { stereotype: 'control' },
)
