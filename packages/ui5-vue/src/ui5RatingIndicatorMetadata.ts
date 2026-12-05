import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.RatingIndicator metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5RatingIndicatorMetadata = createMetadata(
  'sap.m.RatingIndicator',
  'sap.m',
  ui5ControlMetadata,
  {
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    maxValue: { name: 'maxValue', type: 'int', defaultValue: 5, group: 'Behavior' },
    value: { name: 'value', type: 'float', defaultValue: 0, group: 'Behavior', bindable: true },
    iconSize: { name: 'iconSize', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Behavior' },
    iconSelected: { name: 'iconSelected', type: 'sap.ui.core.URI', defaultValue: null, group: 'Behavior' },
    iconUnselected: { name: 'iconUnselected', type: 'sap.ui.core.URI', defaultValue: null, group: 'Behavior' },
    iconHovered: { name: 'iconHovered', type: 'sap.ui.core.URI', defaultValue: null, group: 'Behavior' },
    visualMode: { name: 'visualMode', type: 'sap.m.RatingIndicatorVisualMode', defaultValue: 'Half', group: 'Behavior' },
    displayOnly: { name: 'displayOnly', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.50' },
    editable: { name: 'editable', type: 'boolean', defaultValue: true, group: 'Behavior', since: '1.52' },
    required: { name: 'required', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.116' },
  },
  {},
  {
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
  },
  {
    change: { name: 'change', type: 'sap.ui.base.Event', parameters: { value: { name: 'value', type: 'int' } } },
    liveChange: { name: 'liveChange', type: 'sap.ui.base.Event', parameters: { value: { name: 'value', type: 'float' } } },
  },
  {},
  ['setValue', 'getAccessibilityInfo'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent'] },
)
