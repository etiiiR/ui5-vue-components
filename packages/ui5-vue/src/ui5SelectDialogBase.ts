import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { ui5SelectDialogBaseMetadata } from './ui5SelectDialogBaseMetadata'

export type Ui5SelectDialogInitialFocus = 'List' | 'SearchField'
export type Ui5SelectDialogBaseEventName = 'updateStarted' | 'updateFinished' | 'selectionChange'

export interface Ui5SelectDialogBaseEvent<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly type: Ui5SelectDialogBaseEventName
  readonly target: Ui5SelectDialogBasePublicApi
  readonly parameters: Readonly<T>
  getId: () => Ui5SelectDialogBaseEventName
  getSource: () => Ui5SelectDialogBasePublicApi
  getParameter: (name: keyof T) => T[keyof T] | undefined
  getParameters: () => Readonly<T>
}

export interface Ui5SelectDialogListLike {
  getSelectedItem?: () => unknown
  getItems?: () => unknown[]
  focus?: () => void
}

export interface Ui5SelectDialogAriaDialogLike {
  getContent: () => unknown[]
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (id: string) => unknown
  removeAriaDescribedBy: (id: string) => unknown
  data?: (key: string, value: unknown) => unknown
}

export interface Ui5SelectDialogCustomDataLike {
  getKey: () => string
  getValue: () => unknown
}

export interface Ui5SelectDialogInvisibleTextLike {
  getId: () => string
  getText: () => string
  setText: (value: string) => Ui5SelectDialogInvisibleTextLike
}

export interface Ui5SelectDialogBaseTextHelpers {
  getInvisibleText: () => Ui5SelectDialogInvisibleTextLike
  getSelectionIndicatorInvisibleText: () => Ui5SelectDialogInvisibleTextLike
}

/** Creates the two shared invisible-text controls used by both concrete dialogs. */
export function createUi5SelectDialogBaseTextHelpers(listLabelId: string, listLabelText: string, selectionIndicatorId: string): Ui5SelectDialogBaseTextHelpers {
  function createText(id: string, initialText: string): Ui5SelectDialogInvisibleTextLike {
    let text = initialText
    const control: Ui5SelectDialogInvisibleTextLike = {
      getId: () => id,
      getText: () => text,
      setText: (value) => {
        text = value
        return control
      },
    }
    return control
  }
  const listText = createText(listLabelId, listLabelText)
  const selectionText = createText(selectionIndicatorId, '')
  const api = {
    getInvisibleText: () => listText,
    getSelectionIndicatorInvisibleText: () => selectionText,
  }
  return api
}

export interface Ui5SelectDialogBasePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getInitialFocus: () => Ui5SelectDialogInitialFocus
  setInitialFocus: (value: Ui5SelectDialogInitialFocus) => Ui5SelectDialogBasePublicApi
  getInitialFocusControl: () => unknown
  updateDialogAriaDescribedBy: () => Ui5SelectDialogBasePublicApi
  addCustomData: (...customData: Ui5SelectDialogCustomDataLike[]) => Ui5SelectDialogBasePublicApi
  fireUpdateStarted: (parameters: { reason?: string, actual?: number, total?: number }) => Ui5SelectDialogBasePublicApi
  fireUpdateFinished: (parameters: { reason?: string, actual?: number, total?: number }) => Ui5SelectDialogBasePublicApi
  fireSelectionChange: (parameters: { listItem?: unknown, listItems?: unknown[], selected?: boolean, selectAll?: boolean }) => Ui5SelectDialogBasePublicApi
}

export interface Ui5SelectDialogBaseControllerOptions {
  id: string
  initialFocus?: Ui5SelectDialogInitialFocus
  getDialog: () => Ui5SelectDialogAriaDialogLike | null
  getSearchField: () => unknown
  getSelectionIndicatorText: () => string
  getSelectionIndicatorTextId: () => string
  addCustomData?: (customData: Ui5SelectDialogCustomDataLike[]) => void
  getData?: (key: string) => unknown
  emit?: (name: Ui5SelectDialogBaseEventName, event: Ui5SelectDialogBaseEvent) => void
  emitInitialFocus?: (value: Ui5SelectDialogInitialFocus) => void
  getEventSource?: () => Ui5SelectDialogBasePublicApi
}

/** Shared behavior for SAP's abstract, non-rendering SelectDialogBase. */
export function createUi5SelectDialogBaseController(options: Ui5SelectDialogBaseControllerOptions) {
  let initialFocus = options.initialFocus ?? 'List'
  let api!: Ui5SelectDialogBasePublicApi

  function makeEvent<T extends Record<string, unknown>>(type: Ui5SelectDialogBaseEventName, values: T): Ui5SelectDialogBaseEvent<T> {
    const parameters = Object.freeze({ ...values })
    return {
      type,
      target: options.getEventSource?.() ?? api,
      parameters,
      getId: () => type,
      getSource: () => options.getEventSource?.() ?? api,
      getParameter: name => parameters[name],
      getParameters: () => parameters,
    }
  }

  function fire<T extends Record<string, unknown>>(type: Ui5SelectDialogBaseEventName, parameters: T) {
    options.emit?.(type, makeEvent(type, parameters))
    return api
  }

  function getInitialFocusControl() {
    if (initialFocus === 'SearchField')
      return options.getSearchField()
    const list = options.getDialog()?.getContent()[1] as Ui5SelectDialogListLike | undefined
    return list?.getSelectedItem?.() || list?.getItems?.()?.[0] || list || null
  }

  function updateDialogAriaDescribedBy() {
    const dialog = options.getDialog()
    if (!dialog)
      return api
    const id = options.getSelectionIndicatorTextId()
    const current = dialog.getAriaDescribedBy()
    if (options.getSelectionIndicatorText()) {
      if (!current.includes(id))
        dialog.addAriaDescribedBy(id)
    }
    else if (current.includes(id)) {
      dialog.removeAriaDescribedBy(id)
    }
    return api
  }

  function addCustomData(...customData: Ui5SelectDialogCustomDataLike[]) {
    options.addCustomData?.(customData)
    const settings = options.getData?.('sap-ui-custom-settings') as Record<string, unknown> | undefined
    const designTime = settings?.['sap.ui.dt'] as Record<string, unknown> | undefined
    if (designTime?.designtime && options.getDialog())
      options.getDialog()!.data?.('sap-ui-custom-settings', { 'sap.ui.dt': { designtime: designTime.designtime } })
    return api
  }

  api = {
    getId: () => options.id,
    getDomRef: () => null,
    getMetadata: () => ui5SelectDialogBaseMetadata,
    isA: name => ui5SelectDialogBaseMetadata.isA(name),
    getInitialFocus: () => initialFocus,
    setInitialFocus: (value) => {
      initialFocus = value
      options.emitInitialFocus?.(value)
      return api
    },
    getInitialFocusControl,
    updateDialogAriaDescribedBy,
    addCustomData,
    fireUpdateStarted: parameters => fire('updateStarted', parameters),
    fireUpdateFinished: parameters => fire('updateFinished', parameters),
    fireSelectionChange: parameters => fire('selectionChange', parameters),
  }
  return api
}

export const ui5SelectDialogInitialFocus = Object.freeze({ List: 'List', SearchField: 'SearchField' } satisfies Record<Ui5SelectDialogInitialFocus, Ui5SelectDialogInitialFocus>)
