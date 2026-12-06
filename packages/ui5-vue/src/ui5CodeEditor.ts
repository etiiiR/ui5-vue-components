import type { Ace } from 'ace-builds'

export interface Ui5CodeEditorProps {
  id?: string
  modelValue?: string
  value?: string
  type?: string
  width?: string
  height?: string
  editable?: boolean
  lineNumbers?: boolean
  valueSelection?: boolean
  maxLines?: number
  colorTheme?: string
  syntaxHints?: boolean
  tooltip?: string
}

export interface Ui5CodeEditorEvent<Parameters> {
  type: 'change' | 'liveChange'
  parameters: Readonly<Parameters>
  getId: () => 'change' | 'liveChange'
  getParameter: <Key extends keyof Parameters>(name: Key) => Parameters[Key]
  getParameters: () => Readonly<Parameters>
}

export type Ui5CodeEditorChangeEvent = Ui5CodeEditorEvent<{ value: string, oldValue: string }>
export type Ui5CodeEditorLiveChangeEvent = Ui5CodeEditorEvent<{ value: string, editorEvent: Ace.Delta }>

export interface Ui5CodeEditorCompleter {
  getCompletions: (callback: (error: null | Error, completions: Ace.Completion[]) => void, context: { oPos: Ace.Point, sPrefix: string }) => void
}
