import type { ODataMessage, ODataMessageSeverity } from '@ui5-vue/odata/messages'
import { ref, shallowRef } from 'vue'

export type Ui5DataStateIndicatorFilter = (message: ODataMessage, table?: unknown) => boolean

export interface Ui5DataStateIndicatorMessage {
  text: string
  type: Exclude<ODataMessageSeverity, 'None'>
}

export interface Ui5DataStateIndicatorEvent {
  getSource: () => Ui5DataStateIndicator
  getParameter: (name: string) => unknown
  getParameters: () => Record<string, unknown>
  isDefaultPrevented: () => boolean
  preventDefault: () => void
}

export interface Ui5DataStateIndicatorDataState {
  getProperty: (name: string) => unknown
  getMessages: () => ODataMessage[]
  getAllMessages: () => ODataMessage[]
  getModelMessages: () => ODataMessage[]
  getControlMessages: () => ODataMessage[]
  getValue: () => undefined
  getOriginalValue: () => undefined
  getInvalidValue: () => undefined
  isDirty: () => false
  isControlDirty: () => false
  isLaundering: () => false
  getChanges: () => Partial<{
    messages: { value: ODataMessage[], oldValue: ODataMessage[] }
    modelMessages: { value: ODataMessage[], oldValue: ODataMessage[] }
  }>
}

type Ui5DataStateIndicatorEventName = 'applyFilter' | 'clearFilter' | 'close' | 'dataStateChange'
type Ui5DataStateIndicatorEventHandler = (event: Ui5DataStateIndicatorEvent) => void
interface Ui5DataStateIndicatorEventRegistration { handler: Ui5DataStateIndicatorEventHandler, listener?: unknown }

/** Vue setup equivalent of sap.m.plugins.DataStateIndicator for Ui5GridTable. */
export class Ui5DataStateIndicator {
  readonly type = 'sap.m.plugins.DataStateIndicator'
  readonly enabled = ref(true)
  readonly enableFiltering = ref(false)
  readonly filtering = ref(false)
  readonly filter = shallowRef<Ui5DataStateIndicatorFilter>()
  readonly manualMessage = shallowRef<Ui5DataStateIndicatorMessage>()
  readonly dismissed = ref(false)
  readonly revision = ref(0)
  readonly refreshRevision = ref(0)
  private readonly eventHandlers = new Map<Ui5DataStateIndicatorEventName, Ui5DataStateIndicatorEventRegistration[]>()

  getEnabled(): boolean { return this.enabled.value }

  setEnabled(value: boolean): this {
    this.enabled.value = Boolean(value)
    return this
  }

  getEnableFiltering(): boolean { return this.enableFiltering.value }

  setEnableFiltering(value: boolean): this {
    this.enableFiltering.value = Boolean(value)
    return this
  }

  getFilter(): Ui5DataStateIndicatorFilter | undefined { return this.filter.value }

  setFilter(value?: Ui5DataStateIndicatorFilter): this {
    this.filter.value = value
    return this
  }

  isFiltering(): boolean { return this.filtering.value }

  /** Keep the setup plugin state synchronized with its owning table binding. */
  setFiltering(value: boolean): this {
    this.filtering.value = Boolean(value)
    return this
  }

  /** Set or clear a user-provided strip message, matching the UI5 plugin method. */
  showMessage(text = '', type: Exclude<ODataMessageSeverity, 'None'> = 'Information'): this {
    this.manualMessage.value = text ? { text, type } : undefined
    this.dismissed.value = false
    this.revision.value++
    return this
  }

  /** Re-evaluate the binding messages and reveal the strip again after dismissal. */
  refresh(): this {
    this.dismissed.value = false
    this.revision.value++
    this.refreshRevision.value++
    return this
  }

  close(): this {
    this.dismissed.value = true
    this.fire('close')
    return this
  }

  attachApplyFilter(handler: Ui5DataStateIndicatorEventHandler, listener?: unknown): this {
    return this.attach('applyFilter', handler, listener)
  }

  detachApplyFilter(handler: Ui5DataStateIndicatorEventHandler, listener?: unknown): this {
    return this.detach('applyFilter', handler, listener)
  }

  attachClearFilter(handler: Ui5DataStateIndicatorEventHandler, listener?: unknown): this {
    return this.attach('clearFilter', handler, listener)
  }

  detachClearFilter(handler: Ui5DataStateIndicatorEventHandler, listener?: unknown): this {
    return this.detach('clearFilter', handler, listener)
  }

  attachDataStateChange(handler: Ui5DataStateIndicatorEventHandler, listener?: unknown): this {
    return this.attach('dataStateChange', handler, listener)
  }

  detachDataStateChange(handler: Ui5DataStateIndicatorEventHandler, listener?: unknown): this {
    return this.detach('dataStateChange', handler, listener)
  }

  attachClose(handler: Ui5DataStateIndicatorEventHandler, listener?: unknown): this {
    return this.attach('close', handler, listener)
  }

  detachClose(handler: Ui5DataStateIndicatorEventHandler, listener?: unknown): this {
    return this.detach('close', handler, listener)
  }

  fireApplyFilter(parameters: { filter: unknown, revert: () => unknown }): boolean {
    return this.fire('applyFilter', parameters, true) as boolean
  }

  fireClearFilter(): boolean {
    return this.fire('clearFilter', {}, true) as boolean
  }

  fireDataStateChange(parameters: { dataState: Ui5DataStateIndicatorDataState, filteredMessages: ODataMessage[] }): boolean {
    return this.fire('dataStateChange', parameters, true) as boolean
  }

  private attach(eventName: Ui5DataStateIndicatorEventName, handler: Ui5DataStateIndicatorEventHandler, listener?: unknown): this {
    const registrations = this.eventHandlers.get(eventName) ?? []
    registrations.push({ handler, listener })
    this.eventHandlers.set(eventName, registrations)
    return this
  }

  private detach(eventName: Ui5DataStateIndicatorEventName, handler: Ui5DataStateIndicatorEventHandler, listener?: unknown): this {
    const registrations = this.eventHandlers.get(eventName)
    if (registrations) {
      this.eventHandlers.set(eventName, registrations.filter(registration => registration.handler !== handler || (listener !== undefined && registration.listener !== listener)))
    }
    return this
  }

  private fire(eventName: Ui5DataStateIndicatorEventName, parameters: Record<string, unknown> = {}, allowPreventDefault = false): this | boolean {
    let defaultPrevented = false
    const event: Ui5DataStateIndicatorEvent = {
      getSource: () => this,
      getParameter: name => parameters[name],
      getParameters: () => parameters,
      isDefaultPrevented: () => defaultPrevented,
      preventDefault: () => { defaultPrevented = true },
    }
    for (const registration of this.eventHandlers.get(eventName) ?? [])
      registration.handler.call(registration.listener ?? this, event)
    return allowPreventDefault && defaultPrevented ? false : this
  }
}
