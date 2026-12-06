export interface Ui5RichTextEditorProps {
  modelValue?: string
  value?: string
  ariaLabel?: string
  textDirection?: 'Inherit' | 'LTR' | 'RTL'
  width?: string
  height?: string
  editable?: boolean
  showGroupFontStyle?: boolean
  showGroupTextAlign?: boolean
  showGroupStructure?: boolean
  showGroupFont?: boolean
  showGroupClipboard?: boolean
  showGroupInsert?: boolean
  showGroupLink?: boolean
  showGroupUndo?: boolean
  wrapping?: boolean
  required?: boolean
  prefixHttps?: boolean
  sanitizeValue?: boolean
  customToolbar?: boolean
  placeholder?: string
}
