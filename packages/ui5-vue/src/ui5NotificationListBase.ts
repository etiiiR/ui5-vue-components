import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps } from './ui5ListItemBase'
import type { Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'
import { createUi5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

export type Ui5NotificationPriority = 'None' | 'Low' | 'Medium' | 'High'

export interface Ui5NotificationListBaseProps extends Ui5ListItemBaseProps {
  priority?: Ui5NotificationPriority
  title?: string
  datetime?: string
  showButtons?: boolean
  showCloseButton?: boolean
  authorName?: string
  authorPicture?: string
}

export type Ui5NotificationListBaseProperty = 'priority' | 'title' | 'datetime' | 'showButtons' | 'showCloseButton' | 'authorName' | 'authorPicture'
export type Ui5NotificationListBaseButton = object

export interface Ui5NotificationListBaseCloseEvent {
  readonly type: 'close'
  readonly target: Ui5NotificationListBasePublicApi
  getId: () => 'close'
  getSource: () => Ui5NotificationListBasePublicApi
  getParameter: (name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export interface Ui5NotificationListBasePublicApi extends Ui5ListItemBasePropertyApi<Ui5NotificationListBasePublicApi> {
  getId: () => string
  getDomRef: () => null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getPriority: () => Ui5NotificationPriority
  setPriority: (value: Ui5NotificationPriority) => Ui5NotificationListBasePublicApi
  getTitle: () => string
  setTitle: (value: string) => Ui5NotificationListBasePublicApi
  getDatetime: () => string
  setDatetime: (value: string) => Ui5NotificationListBasePublicApi
  getShowButtons: () => boolean
  setShowButtons: (value: boolean) => Ui5NotificationListBasePublicApi
  getShowCloseButton: () => boolean
  setShowCloseButton: (value: boolean) => Ui5NotificationListBasePublicApi
  getAuthorName: () => string
  setAuthorName: (value: string) => Ui5NotificationListBasePublicApi
  getAuthorPicture: () => string | undefined
  setAuthorPicture: (value: string | undefined) => Ui5NotificationListBasePublicApi
  getButtons: () => Ui5NotificationListBaseButton[]
  addButton: (button: Ui5NotificationListBaseButton) => Ui5NotificationListBasePublicApi
  insertButton: (button: Ui5NotificationListBaseButton, index: number) => Ui5NotificationListBasePublicApi
  removeButton: (button: Ui5NotificationListBaseButton | number) => Ui5NotificationListBaseButton | null
  removeAllButtons: () => Ui5NotificationListBaseButton[]
  destroyButtons: () => Ui5NotificationListBasePublicApi
  close: () => Ui5NotificationListBasePublicApi
}

export function createUi5NotificationListBaseApi(
  id: string,
  values: Ui5NotificationListBaseProps,
  metadata: Ui5ManagedObjectMetadata,
  setProperty: (name: Ui5NotificationListBaseProperty, value: unknown) => void,
  emitClose: (event: Ui5NotificationListBaseCloseEvent) => void,
): Ui5NotificationListBasePublicApi {
  const buttons: Ui5NotificationListBaseButton[] = []
  let api!: Ui5NotificationListBasePublicApi
  const updateProperty = (name: Ui5NotificationListBaseProperty, value: unknown) => {
    Object.assign(values, { [name]: value })
    setProperty(name, value)
  }
  const inheritedApi = createUi5ListItemBasePropertyApi(
    values,
    (name, value) => {
      updateProperty(name as Ui5NotificationListBaseProperty, value)
      return api
    },
    () => api,
    () => '',
    () => {},
  )
  const set = <K extends Ui5NotificationListBaseProperty>(name: K, value: Ui5NotificationListBaseProps[K]) => {
    updateProperty(name, value)
    return api
  }
  api = {
    ...inheritedApi,
    getId: () => id,
    getDomRef: () => null,
    getMetadata: () => metadata,
    isA: name => Array.isArray(name) ? name.some(type => metadata.isA(type)) : metadata.isA(name),
    getPriority: () => values.priority ?? 'None',
    setPriority: value => set('priority', value),
    getTitle: () => values.title ?? '',
    setTitle: value => set('title', value),
    getDatetime: () => values.datetime ?? '',
    setDatetime: value => set('datetime', value),
    getShowButtons: () => values.showButtons ?? true,
    setShowButtons: value => set('showButtons', value),
    getShowCloseButton: () => values.showCloseButton ?? true,
    setShowCloseButton: value => set('showCloseButton', value),
    getAuthorName: () => values.authorName ?? '',
    setAuthorName: value => set('authorName', value),
    getAuthorPicture: () => values.authorPicture,
    setAuthorPicture: value => set('authorPicture', value),
    getButtons: () => [...buttons],
    addButton(button) {
      buttons.push(button)
      return api
    },
    insertButton(button, index) {
      buttons.splice(Math.max(0, Math.min(index, buttons.length)), 0, button)
      return api
    },
    removeButton(button) {
      const index = typeof button === 'number' ? button : buttons.indexOf(button)
      return index >= 0 && index < buttons.length ? buttons.splice(index, 1)[0] ?? null : null
    },
    removeAllButtons: () => buttons.splice(0),
    destroyButtons() {
      buttons.splice(0)
      return api
    },
    close() {
      const parameters = Object.freeze({}) as Readonly<Record<string, never>>
      const event: Ui5NotificationListBaseCloseEvent = Object.freeze({
        type: 'close',
        target: api,
        getId: () => 'close',
        getSource: () => api,
        getParameter: () => undefined,
        getParameters: () => parameters,
      })
      emitClose(event)
      return api
    },
  } as Ui5NotificationListBasePublicApi
  return api
}
