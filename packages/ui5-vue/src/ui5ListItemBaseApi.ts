import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5ListItemBaseProps, Ui5ListItemType } from './ui5ListItemBase'
import type { Ui5ListItemBaseMessageKey } from './ui5ListItemBaseLocaleData'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { inject, shallowRef } from 'vue'
import { ui5ListBaseListItemContextKey } from './ui5ListBaseActionContext'
import { ui5ListItemBaseMessages } from './ui5ListItemBaseLocaleData'

export type Ui5ListItemBaseProperty = Exclude<keyof Ui5ListItemBaseProps, 'id' | 'ariaLabelledBy'>
export type Ui5ListItemBasePropertyValue = string | number | boolean | null
export type Ui5ListItemBaseActionNode = VNode

export function getListItemBaseMessage(language: string, key: Ui5ListItemBaseMessageKey) {
  const normalizedLanguage = language.replace(/-/g, '_').toLowerCase()
  const languageCode = normalizedLanguage.split('_')[0] ?? 'en'
  const localeAlias = normalizedLanguage === 'zh_hans' ? 'zh_cn' : normalizedLanguage === 'zh_hant' ? 'zh_tw' : undefined
  const alias = languageCode === 'he' ? 'iw' : languageCode === 'nb' ? 'no' : languageCode === 'zh' ? 'zh_cn' : languageCode
  return ui5ListItemBaseMessages[normalizedLanguage]?.[key]
    ?? (localeAlias ? ui5ListItemBaseMessages[localeAlias]?.[key] : undefined)
    ?? ui5ListItemBaseMessages[alias]?.[key]
    ?? ui5ListItemBaseMessages.en?.[key]
    ?? key
}

export interface Ui5ListItemBaseAccessibilityInfo {
  type: string
  description: string
  focusable: boolean
}

export type Ui5ListItemBaseEventName = 'tap' | 'detailTap' | 'press' | 'detailPress'

export interface Ui5ListItemBaseEvent<TApi> {
  readonly type: Ui5ListItemBaseEventName
  readonly target: TApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => Ui5ListItemBaseEventName
  getSource: () => TApi
  getParameter: (name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export type Ui5ListItemBaseEventHandler<TApi> = (event: Ui5ListItemBaseEvent<TApi>, data?: unknown) => unknown
export type Ui5ListItemBaseAttachEvent<TApi> = ((handler: Ui5ListItemBaseEventHandler<TApi>, listener?: unknown) => TApi) & ((data: unknown, handler: Ui5ListItemBaseEventHandler<TApi>, listener?: unknown) => TApi)

export interface Ui5ListItemBaseContext {
  getAriaRole?: () => string | undefined
  getShowUnread?: () => boolean
  getGroupAnnouncement?: () => string
  getCustomActionsAnnouncement?: () => string
  getIncludeItemInSelection?: () => boolean
  isDesktop?: () => boolean
  informSelectedChange?: (selected: boolean) => void
}

export interface Ui5ListItemBasePropertyApi<TApi> {
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  getBindingContextPath: (modelName?: string) => string | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => TApi
  getType: () => NonNullable<Ui5ListItemBaseProps['type']>
  setType: (value: NonNullable<Ui5ListItemBaseProps['type']>) => TApi
  getEffectiveType: () => NonNullable<Ui5ListItemBaseProps['type']>
  hasActiveType: () => boolean
  isGroupHeader: () => boolean
  getVisible: () => boolean
  setVisible: (value: boolean) => TApi
  getUnread: () => boolean
  setUnread: (value: boolean) => TApi
  getSelected: () => boolean
  isSelected: () => boolean
  setSelected: (value: boolean) => TApi
  isSelectable: () => boolean
  isIncludedIntoSelection: () => boolean
  isActionable: (checkDevice?: boolean) => boolean
  getCounter: () => number | null
  setCounter: (value: number | null) => TApi
  getHighlight: () => NonNullable<Ui5ListItemBaseProps['highlight']>
  setHighlight: (value: NonNullable<Ui5ListItemBaseProps['highlight']> | null) => TApi
  getHighlightText: () => string
  setHighlightText: (value: string) => TApi
  getNavigated: () => boolean
  setNavigated: (value: boolean) => TApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: string) => TApi
  removeAriaLabelledBy: (value: string | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAccessibilityInfo: () => Ui5ListItemBaseAccessibilityInfo
  getActions: () => Ui5ListItemBaseActionNode[]
  addAction: (action: Ui5ListItemBaseActionNode) => TApi
  insertAction: (action: Ui5ListItemBaseActionNode, index: number) => TApi
  removeAction: (action: Ui5ListItemBaseActionNode | number) => Ui5ListItemBaseActionNode | null
  removeAllActions: () => Ui5ListItemBaseActionNode[]
  destroyActions: () => TApi
  indexOfAction: (action: Ui5ListItemBaseActionNode) => number
  attachTap: Ui5ListItemBaseAttachEvent<TApi>
  detachTap: (handler: Ui5ListItemBaseEventHandler<TApi>, listener?: unknown) => TApi
  fireTap: () => TApi
  attachDetailTap: Ui5ListItemBaseAttachEvent<TApi>
  detachDetailTap: (handler: Ui5ListItemBaseEventHandler<TApi>, listener?: unknown) => TApi
  fireDetailTap: () => TApi
  attachPress: Ui5ListItemBaseAttachEvent<TApi>
  detachPress: (handler: Ui5ListItemBaseEventHandler<TApi>, listener?: unknown) => TApi
  firePress: () => TApi
  attachDetailPress: Ui5ListItemBaseAttachEvent<TApi>
  detachDetailPress: (handler: Ui5ListItemBaseEventHandler<TApi>, listener?: unknown) => TApi
  fireDetailPress: () => TApi
}

interface Ui5ListItemBaseEventListener<TApi> {
  handler: Ui5ListItemBaseEventHandler<TApi>
  data?: unknown
  listener?: unknown
}

export function createUi5ListItemBaseEventApi<TApi>(
  getApi: () => TApi,
  emit: (eventName: Ui5ListItemBaseEventName, event: Ui5ListItemBaseEvent<TApi>) => void,
): Pick<Ui5ListItemBasePropertyApi<TApi>, 'attachTap' | 'detachTap' | 'fireTap' | 'attachDetailTap' | 'detachDetailTap' | 'fireDetailTap' | 'attachPress' | 'detachPress' | 'firePress' | 'attachDetailPress' | 'detachDetailPress' | 'fireDetailPress'> {
  const listeners: Record<Ui5ListItemBaseEventName, Ui5ListItemBaseEventListener<TApi>[]> = {
    tap: [],
    detailTap: [],
    press: [],
    detailPress: [],
  }

  function attachEvent(eventName: Ui5ListItemBaseEventName, ...args: [Ui5ListItemBaseEventHandler<TApi>, unknown?] | [unknown, Ui5ListItemBaseEventHandler<TApi>, unknown?]) {
    const [dataOrHandler, handlerOrListener, listener] = args
    const hasData = typeof dataOrHandler !== 'function'
    const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5ListItemBaseEventHandler<TApi>
    listeners[eventName].push({
      handler,
      data: hasData ? dataOrHandler : undefined,
      listener: hasData ? listener : handlerOrListener,
    })
    return getApi()
  }

  function detachEvent(eventName: Ui5ListItemBaseEventName, handler: Ui5ListItemBaseEventHandler<TApi>, listener?: unknown) {
    const index = listeners[eventName].findIndex(item => item.handler === handler && item.listener === listener)
    if (index >= 0)
      listeners[eventName].splice(index, 1)
    return getApi()
  }

  function fireEvent(eventName: Ui5ListItemBaseEventName) {
    const source = getApi()
    const parameters = Object.freeze({}) as Readonly<Record<string, never>>
    const event: Ui5ListItemBaseEvent<TApi> = {
      type: eventName,
      target: source,
      parameters,
      getId: () => eventName,
      getSource: () => source,
      getParameter: () => undefined,
      getParameters: () => parameters,
    }
    for (const item of [...listeners[eventName]])
      item.handler.call(item.listener || source, event, item.data)
    emit(eventName, event)
    return source
  }

  return {
    attachTap: ((...args: [Ui5ListItemBaseEventHandler<TApi>, unknown?] | [unknown, Ui5ListItemBaseEventHandler<TApi>, unknown?]) => attachEvent('tap', ...args)) as Ui5ListItemBaseAttachEvent<TApi>,
    detachTap: (handler, listener) => detachEvent('tap', handler, listener),
    fireTap: () => fireEvent('tap'),
    attachDetailTap: ((...args: [Ui5ListItemBaseEventHandler<TApi>, unknown?] | [unknown, Ui5ListItemBaseEventHandler<TApi>, unknown?]) => attachEvent('detailTap', ...args)) as Ui5ListItemBaseAttachEvent<TApi>,
    detachDetailTap: (handler, listener) => detachEvent('detailTap', handler, listener),
    fireDetailTap: () => fireEvent('detailTap'),
    attachPress: ((...args: [Ui5ListItemBaseEventHandler<TApi>, unknown?] | [unknown, Ui5ListItemBaseEventHandler<TApi>, unknown?]) => attachEvent('press', ...args)) as Ui5ListItemBaseAttachEvent<TApi>,
    detachPress: (handler, listener) => detachEvent('press', handler, listener),
    firePress: () => fireEvent('press'),
    attachDetailPress: ((...args: [Ui5ListItemBaseEventHandler<TApi>, unknown?] | [unknown, Ui5ListItemBaseEventHandler<TApi>, unknown?]) => attachEvent('detailPress', ...args)) as Ui5ListItemBaseAttachEvent<TApi>,
    detachDetailPress: (handler, listener) => detachEvent('detailPress', handler, listener),
    fireDetailPress: () => fireEvent('detailPress'),
  }
}

function haveEqualVNodeProps(left: Ui5ListItemBaseActionNode['props'], right: Ui5ListItemBaseActionNode['props']) {
  const leftProps = left ?? {}
  const rightProps = right ?? {}
  const leftKeys = Object.keys(leftProps)
  const rightKeys = Object.keys(rightProps)
  return leftKeys.length === rightKeys.length
    && leftKeys.every(key => Object.is(leftProps[key], rightProps[key]))
}

export function createUi5ListItemBasePropertyApi<TApi>(
  values: Ui5ListItemBaseProps,
  setProperty: (name: Ui5ListItemBaseProperty, value: Ui5ListItemBasePropertyValue) => TApi,
  getApi: () => TApi,
  getMode: () => string,
  emitAssociationUpdate: (value: string[]) => void,
  accessibilityContext: Ui5ListItemBaseContext = {},
  getActionNodes: () => Ui5ListItemBaseActionNode[] = () => [],
  emitBaseEvent: (eventName: Ui5ListItemBaseEventName, event: Ui5ListItemBaseEvent<TApi>) => void = () => {},
  emitActionUpdate: (actions: Ui5ListItemBaseActionNode[]) => void = () => {},
): Ui5ListItemBasePropertyApi<TApi> {
  const baseEventApi = createUi5ListItemBaseEventApi(getApi, emitBaseEvent)
  const actionOverride = shallowRef<Ui5ListItemBaseActionNode[] | null>(null)
  const listContext = inject(ui5ListBaseListItemContextKey, null)
  const modelContext = useUi5ModelContext(listContext?.getModelContext?.())

  function currentMode() {
    return listContext?.getMode() ?? getMode()
  }

  function getActions() {
    return actionOverride.value ? [...actionOverride.value] : getActionNodes()
  }

  function setActions(actions: Ui5ListItemBaseActionNode[]) {
    actionOverride.value = [...actions]
    emitActionUpdate([...actionOverride.value])
  }
  function setAriaLabelledBy(value: string[]) {
    values.ariaLabelledBy = [...value]
    emitAssociationUpdate([...value])
  }

  function isSelectable() {
    const mode = currentMode()
    return mode !== 'None' && mode !== 'Delete'
  }

  function getEffectiveType(): Ui5ListItemType {
    const type = values.type ?? 'Inactive'
    if (type === 'Navigation')
      return type

    const hasNavigationAction = getActions().some((action) => {
      const component = typeof action.type === 'object' && action.type !== null
        ? action.type as { name?: string, __name?: string }
        : undefined
      const componentName = component?.name ?? component?.__name
      return (componentName === 'Ui5ListItemAction' || componentName === 'ListItemAction')
        && action.props?.type === 'Navigation'
        && action.props.visible !== false
    })
    return hasNavigationAction ? 'Navigation' : type
  }

  function getSelected() {
    return isSelectable() && Boolean(values.selected)
  }

  function isIncludedIntoSelection() {
    if (!isSelectable())
      return false

    const mode = currentMode()
    return mode === 'SingleSelectMaster' || (
      Boolean(accessibilityContext.getIncludeItemInSelection?.() ?? listContext?.getIncludeItemInSelection())
      && ['SingleSelectLeft', 'SingleSelect', 'MultiSelect'].includes(mode)
    )
  }

  function isActionable(checkDevice = false) {
    if (checkDevice) {
      const isDesktop = accessibilityContext.isDesktop?.()
        ?? (typeof window === 'undefined' || !window.matchMedia?.('(pointer: coarse)')?.matches)
      if (!isDesktop)
        return false
    }

    if (isIncludedIntoSelection())
      return true

    return !['Inactive', 'Detail'].includes(getEffectiveType())
  }

  function getAccessibilityInfo(): Ui5ListItemBaseAccessibilityInfo {
    const language = (typeof document !== 'undefined' ? document.documentElement.lang : typeof navigator !== 'undefined' ? navigator.language : 'en').toLowerCase()
    const text: Record<string, string> = {
      selected: getListItemBaseMessage(language, 'LIST_ITEM_SELECTED'),
      notSelected: getListItemBaseMessage(language, 'LIST_ITEM_NOT_SELECTED'),
      unread: getListItemBaseMessage(language, 'LIST_ITEM_UNREAD'),
      navigation: getListItemBaseMessage(language, 'LIST_ITEM_NAVIGATION'),
      active: getListItemBaseMessage(language, 'LIST_ITEM_ACTIVE'),
      counter: getListItemBaseMessage(language, 'LIST_ITEM_COUNTER'),
      Information: getListItemBaseMessage(language, 'LIST_ITEM_STATE_INFORMATION'),
      Error: getListItemBaseMessage(language, 'LIST_ITEM_STATE_ERROR'),
      Warning: getListItemBaseMessage(language, 'LIST_ITEM_STATE_WARNING'),
      Success: getListItemBaseMessage(language, 'LIST_ITEM_STATE_SUCCESS'),
      listItem: getListItemBaseMessage(language, 'ACC_CTR_TYPE_LISTITEM'),
    }
    const ariaRole = accessibilityContext.getAriaRole?.() ?? listContext?.getAriaRole()
    const isTree = ariaRole === 'tree'
    const description: string[] = []
    if (getSelected() && !isTree)
      description.push(text.selected)
    const highlight = values.highlight ?? 'None'
    if (highlight !== 'None') {
      const highlightText = values.highlightText || text[highlight]
      if (highlightText)
        description.push(highlightText)
    }
    if (values.unread && (accessibilityContext.getShowUnread?.() ?? listContext?.getShowUnread()))
      description.push(text.unread)
    if (values.counter)
      description.push(text.counter.replace('{0}', String(values.counter)))
    const effectiveType = getEffectiveType()
    if (effectiveType === 'Navigation')
      description.push(text.navigation)
    else if (effectiveType === 'Active' || effectiveType === 'DetailAndActive')
      description.push(text.active)
    const api = getApi() as TApi & { isGroupHeader?: () => boolean, getContentAnnouncement?: () => string }
    const groupAnnouncement = api.isGroupHeader?.() ? '' : accessibilityContext.getGroupAnnouncement?.() ?? ''
    if (groupAnnouncement)
      description.push(groupAnnouncement)
    const contentAnnouncement = api.getContentAnnouncement?.()?.trim()
    if (contentAnnouncement)
      description.push(contentAnnouncement)
    const customActionsAnnouncement = accessibilityContext.getCustomActionsAnnouncement?.()
    if (customActionsAnnouncement)
      description.push(customActionsAnnouncement)
    if (ariaRole === 'list' && !isTree && isSelectable() && !getSelected())
      description.push(text.notSelected)
    return {
      type: ariaRole === 'list' ? text.listItem : '',
      description: description.join(' . '),
      focusable: true,
    }
  }

  function indexOfAction(action: Ui5ListItemBaseActionNode) {
    return getActions().findIndex((candidate) => {
      if (candidate === action)
        return true
      if (candidate.key != null || action.key != null)
        return candidate.key != null && candidate.key === action.key
      return candidate.type === action.type
        && candidate.children === action.children
        && haveEqualVNodeProps(candidate.props, action.props)
    })
  }

  function removeAction(action: Ui5ListItemBaseActionNode | number) {
    const actions = getActions()
    const index = typeof action === 'number' ? action : indexOfAction(action)
    if (index < 0 || index >= actions.length)
      return null
    const [removed] = actions.splice(index, 1)
    setActions(actions)
    return removed ?? null
  }

  function removeAllActions() {
    const actions = getActions()
    setActions([])
    return actions
  }

  return {
    ...baseEventApi,
    getBindingContext: modelName => modelContext.getBindingContext(modelName),
    getBindingContextPath: (modelName) => {
      const effectiveModelName = !modelName ? listContext?.getItemsModelName?.() ?? modelName : modelName
      return modelContext.getBindingContext(effectiveModelName)?.getPath()
    },
    setBindingContext: (context, modelName) => {
      modelContext.setBindingContext(context, modelName)
      listContext?.onItemBindingContextChange?.(getApi() as TApi & {
        getBindingContextPath: (name?: string) => string | undefined
        getSelected: () => boolean
        isSelectable: () => boolean
        setSelected: (selected: boolean) => unknown
      })
      return getApi()
    },
    getType: () => values.type ?? 'Inactive',
    setType: value => setProperty('type', value),
    getEffectiveType,
    hasActiveType: () => ['Active', 'Navigation', 'DetailAndActive'].includes(getEffectiveType()),
    isGroupHeader: () => false,
    getVisible: () => values.visible ?? true,
    setVisible: value => setProperty('visible', value),
    getUnread: () => Boolean(values.unread),
    setUnread: value => setProperty('unread', value),
    getSelected,
    isSelected: getSelected,
    setSelected: (value) => {
      if (!isSelectable() || getSelected() === value)
        return getApi()
      accessibilityContext.informSelectedChange?.(value)
      return setProperty('selected', value)
    },
    isSelectable,
    isIncludedIntoSelection,
    isActionable,
    getCounter: () => values.counter ?? null,
    setCounter: value => setProperty('counter', value),
    getHighlight: () => values.highlight ?? 'None',
    setHighlight: (value) => {
      const normalizedValue = value ?? 'None'
      const validValue = ['None', 'Error', 'Warning', 'Success', 'Information'].includes(normalizedValue)
        || /^Indication(?:0[1-9]|10)$/.test(normalizedValue)
      if (!validValue)
        throw new Error(`"${normalizedValue}" is not a value of the enums sap/ui/core/message/MessageType or sap.ui.core.IndicationColor for property "highlight" of ${getApi()}`)
      return setProperty('highlight', normalizedValue)
    },
    getHighlightText: () => values.highlightText ?? '',
    setHighlightText: value => setProperty('highlightText', value),
    getNavigated: () => Boolean(values.navigated),
    setNavigated: value => setProperty('navigated', value),
    getAriaLabelledBy: () => [...(values.ariaLabelledBy ?? [])],
    addAriaLabelledBy: (value) => {
      setAriaLabelledBy([...(values.ariaLabelledBy ?? []), value])
      return getApi()
    },
    removeAriaLabelledBy: (value) => {
      const current = [...(values.ariaLabelledBy ?? [])]
      const index = typeof value === 'number' ? value : current.indexOf(value)
      if (index < 0 || index >= current.length)
        return null
      const [removed] = current.splice(index, 1)
      setAriaLabelledBy(current)
      return removed ?? null
    },
    removeAllAriaLabelledBy: () => {
      const current = [...(values.ariaLabelledBy ?? [])]
      setAriaLabelledBy([])
      return current
    },
    getAccessibilityInfo,
    getActions,
    addAction: (action) => {
      setActions([...getActions(), action])
      return getApi()
    },
    insertAction: (action, index) => {
      const actions = getActions()
      const insertAt = Math.max(0, Math.min(actions.length, Math.trunc(index)))
      actions.splice(insertAt, 0, action)
      setActions(actions)
      return getApi()
    },
    removeAction,
    removeAllActions,
    destroyActions: () => {
      removeAllActions()
      return getApi()
    },
    indexOfAction,
  }
}
