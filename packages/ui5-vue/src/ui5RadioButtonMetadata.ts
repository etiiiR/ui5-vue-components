import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.RadioButton metadata based on the pinned OpenUI5 API. */
export const ui5RadioButtonMetadata = createMetadata(
  'sap.m.RadioButton',
  'sap.m',
  ui5ControlMetadata,
  {
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    selected: { name: 'selected', type: 'boolean', defaultValue: false, group: 'Data' },
    groupName: { name: 'groupName', type: 'string', defaultValue: 'sapMRbDefaultGroup', group: 'Behavior' },
    text: { name: 'text', type: 'string', defaultValue: null, group: 'Appearance' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '', group: 'Dimension' },
    useEntireWidth: { name: 'useEntireWidth', type: 'boolean', defaultValue: false, group: 'Appearance' },
    activeHandling: { name: 'activeHandling', type: 'boolean', defaultValue: true, group: 'Appearance' },
    editable: { name: 'editable', type: 'boolean', defaultValue: true, group: 'Behavior' },
    valueState: { name: 'valueState', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Data' },
    textAlign: { name: 'textAlign', type: 'sap.ui.core.TextAlign', defaultValue: 'Begin', group: 'Appearance' },
    wrapping: { name: 'wrapping', type: 'boolean', defaultValue: false, group: 'Appearance' },
    wrappingType: { name: 'wrappingType', type: 'sap.m.WrappingType', defaultValue: 'Normal', group: 'Appearance', since: '1.126' },
    editableParent: { name: 'editableParent', type: 'boolean', defaultValue: true, group: 'Behavior', visibility: 'hidden' },
    valueStateText: { name: 'valueStateText', type: 'string', defaultValue: null, group: 'Misc', visibility: 'hidden' },
  },
  {},
  {
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
  },
  { select: { name: 'select', type: 'sap.ui.base.Event', parameters: { selected: { name: 'selected', type: 'boolean' } } } },
  {},
  ['focus', 'getSelected', 'setSelected'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent', 'sap.m.IToolbarInteractiveControl'] },
)
