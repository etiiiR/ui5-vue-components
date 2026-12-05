import type { Ui5CalendarLegendFilter } from './ui5CalendarLegend'

export interface Ui5CalendarLegendState {
  filter: Ui5CalendarLegendFilter | null
  typeLabels: Record<string, string>
}

type StateListener = (state: Ui5CalendarLegendState) => void

const states = new Map<string, Ui5CalendarLegendState>()
const listeners = new Map<string, Set<StateListener>>()

function publish(id: string) {
  for (const listener of listeners.get(id) ?? [])
    listener(states.get(id) ?? { filter: null, typeLabels: {} })
}

export function registerCalendarLegend(id: string) {
  if (!states.has(id))
    states.set(id, { filter: null, typeLabels: {} })
  publish(id)
  return () => {
    states.delete(id)
    publish(id)
  }
}

export function setCalendarLegendFilter(id: string, filter: Ui5CalendarLegendFilter | null) {
  const state = states.get(id)
  if (!state)
    return
  states.set(id, { ...state, filter })
  publish(id)
}

export function setCalendarLegendTypeLabels(id: string, typeLabels: Record<string, string>) {
  const state = states.get(id)
  if (!state)
    return
  states.set(id, { ...state, typeLabels })
  publish(id)
}

export function subscribeCalendarLegend(id: string, listener: StateListener) {
  const idListeners = listeners.get(id) ?? new Set<StateListener>()
  idListeners.add(listener)
  listeners.set(id, idListeners)
  listener(states.get(id) ?? { filter: null, typeLabels: {} })
  return () => {
    idListeners.delete(listener)
    if (!idListeners.size)
      listeners.delete(id)
  }
}
