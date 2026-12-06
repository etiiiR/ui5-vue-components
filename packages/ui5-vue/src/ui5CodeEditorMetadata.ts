import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5CodeEditorMetadata = createMetadata('sap.ui.codeeditor.CodeEditor', 'sap.ui.codeeditor', ui5ControlMetadata, {
  value: { name: 'value', type: 'string', group: 'Misc', defaultValue: '' },
  type: { name: 'type', type: 'string', group: 'Appearance', defaultValue: 'javascript' },
  width: { name: 'width', type: 'sap.ui.core.CSSSize', group: 'Appearance', defaultValue: '100%' },
  height: { name: 'height', type: 'sap.ui.core.CSSSize', group: 'Appearance', defaultValue: '100%' },
  editable: { name: 'editable', type: 'boolean', group: 'Behavior', defaultValue: true },
  lineNumbers: { name: 'lineNumbers', type: 'boolean', group: 'Behavior', defaultValue: true },
  valueSelection: { name: 'valueSelection', type: 'boolean', group: 'Behavior', defaultValue: false },
  maxLines: { name: 'maxLines', type: 'int', group: 'Behavior', defaultValue: 0, since: '1.48.1' },
  colorTheme: { name: 'colorTheme', type: 'string', group: 'Behavior', defaultValue: 'default' },
  syntaxHints: { name: 'syntaxHints', type: 'boolean', group: 'Behavior', defaultValue: true },
}, {}, {}, {
  change: { name: 'change', type: 'sap.ui.codeeditor.CodeEditor.ChangeEvent', parameters: { value: { name: 'value', type: 'string' }, oldValue: { name: 'oldValue', type: 'string' } } },
  liveChange: { name: 'liveChange', type: 'sap.ui.codeeditor.CodeEditor.LiveChangeEvent', parameters: { value: { name: 'value', type: 'string' }, editorEvent: { name: 'editorEvent', type: 'object' } } },
}, {}, ['addCustomCompleter', 'getAceEditor', 'getCurrentValue', 'getIdForLabel', 'prettyPrint'], { stereotype: 'control' })
