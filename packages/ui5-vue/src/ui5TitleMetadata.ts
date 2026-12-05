import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.Title metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5TitleMetadata = createMetadata(
  'sap.m.Title',
  'sap.m',
  ui5ControlMetadata,
  {
    text: { name: 'text', type: 'string', defaultValue: null, group: 'Appearance' },
    level: { name: 'level', type: 'sap.ui.core.TitleLevel', defaultValue: 'Auto', group: 'Appearance' },
    titleStyle: { name: 'titleStyle', type: 'sap.ui.core.TitleLevel', defaultValue: 'Auto', group: 'Appearance' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    textAlign: { name: 'textAlign', type: 'sap.ui.core.TextAlign', defaultValue: 'Initial', group: 'Appearance' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    wrapping: { name: 'wrapping', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.52' },
    wrappingType: { name: 'wrappingType', type: 'sap.m.WrappingType', defaultValue: 'Normal', group: 'Appearance', since: '1.60' },
  },
  { content: { name: 'content', type: 'sap.ui.core.ITitleContent', multiple: false } },
  { title: { name: 'title', type: 'sap.ui.core.Title', multiple: false } },
  {},
  {},
  [
    'getAccessibilityInfo',
    'getTextsToBeHyphenated',
    'getDomRefsForHyphenatedTexts',
    '_getToolbarInteractive',
  ],
  {
    stereotype: 'control',
    interfaces: ['sap.ui.core.ITitle', 'sap.ui.core.IShrinkable', 'sap.m.IHyphenation', 'sap.m.IToolbarInteractiveControl'],
    defaultAggregationName: 'content',
  },
)
