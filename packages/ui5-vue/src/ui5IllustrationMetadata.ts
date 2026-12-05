import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Metadata from OpenUI5 1.153.0 sap.m.Illustration. */
export const ui5IllustrationMetadata = createMetadata(
  'sap.m.Illustration',
  'sap.m',
  ui5ControlMetadata,
  {
    set: { name: 'set', type: 'string', defaultValue: null },
    media: { name: 'media', type: 'string', defaultValue: null },
    type: { name: 'type', type: 'string', defaultValue: null },
    decorative: { name: 'decorative', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.138.0' },
  },
  {},
  {
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy', since: '1.106.0' },
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy', since: '1.133.0' },
  },
  {},
  {},
  ['getDomRef', 'addStyleClass', 'removeStyleClass', 'hasStyleClass', 'toggleStyleClass', 'hasListeners'],
  { stereotype: 'control' },
)
