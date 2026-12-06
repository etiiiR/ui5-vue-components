export interface Ui5PaletteCommand {
  id: string
  label: string
  description?: string
  group?: string
  keywords?: readonly string[]
  shortcut?: string
  disabled?: boolean
}

export type Ui5CommandProvider = (query: string, signal: AbortSignal) => readonly Ui5PaletteCommand[] | Promise<readonly Ui5PaletteCommand[]>

export interface Ui5CommandPaletteProps {
  commands?: readonly Ui5PaletteCommand[]
  search?: Ui5CommandProvider
  title?: string
  placeholder?: string
  globalShortcut?: boolean
  maxResults?: number
}
