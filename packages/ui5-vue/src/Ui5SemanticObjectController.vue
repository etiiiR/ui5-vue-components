<script setup lang="ts">
import type { Ui5NavigationPopoverBeforePopoverOpensEvent, Ui5NavigationPopoverInnerNavigateEvent, Ui5NavigationPopoverNavigationTargetsObtainedEvent, Ui5SemanticObjectControllerClient, Ui5SemanticObjectControllerProps, Ui5SemanticObjectControllerPublicApi } from './ui5NavigationPopover'
import { computed, getCurrentInstance, inject, onBeforeUnmount, provide, useId } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { navigateUi5Href, ui5IgnoredFields, ui5NavigationServiceKey, ui5SemanticObjectControllerKey } from './ui5NavigationPopover'
import { ui5SemanticObjectControllerMetadata } from './ui5NavigationPopoverMetadata'

/**
 * sap.ui.comp.navpopover.SemanticObjectController (SAPUI5 1.153): the single entry point for the
 * NavigationPopoverHandler controls below it. The events of the handlers can be consumed there in one place and the
 * controller overrides the field mapping, the personalization and the navigation callbacks. It renders no DOM.
 */
const props = withDefaults(defineProps<Ui5SemanticObjectControllerProps>(), {
  id: undefined,
  ignoredFields: null,
  fieldSemanticObjectMap: null,
  entitySet: null,
  contactAnnotationPaths: null,
  enableAvailableActionsPersonalization: null,
  mapFieldToSemanticObject: undefined,
  forceLinkRendering: null,
  beforeNavigationCallback: null,
  replaceSmartLinkNavigationTargetsObtained: false,
  navigationTargetsObtainedCallback: null,
  navigationService: null,
})
const emit = defineEmits<{
  beforePopoverOpens: [event: Ui5NavigationPopoverBeforePopoverOpensEvent]
  navigationTargetsObtained: [event: Ui5NavigationPopoverNavigationTargetsObtainedEvent]
  navigate: [event: Ui5NavigationPopoverInnerNavigateEvent]
  prefetchDone: [event: { semanticObjects: Record<string, string[]> }]
}>()
defineSlots<{ default?: () => unknown }>()
const instance = getCurrentInstance()
const generatedId = useId()
const id = computed(() => props.id || `ui5-semantic-object-controller-${generatedId}`)
const injectedService = inject(ui5NavigationServiceKey, null)
const service = computed(() => props.navigationService ?? injectedService)
const registered: Ui5SemanticObjectControllerClient[] = []

function hasEventListener(name: 'onBeforePopoverOpens' | 'onNavigationTargetsObtained' | 'onNavigate') {
  return Boolean(instance?.vnode.props?.[name])
}
function onBeforePopoverOpens(event: Ui5NavigationPopoverBeforePopoverOpensEvent) {
  if (hasEventListener('onBeforePopoverOpens'))
    emit('beforePopoverOpens', { ...event })
  else
    event.open()
}
function onNavigationTargetsObtained(event: Ui5NavigationPopoverNavigationTargetsObtainedEvent) {
  if (!hasEventListener('onNavigationTargetsObtained')) {
    event.show()
    return
  }
  emit('navigationTargetsObtained', { ...event })
}
/** The navigation info of an inner navigation: the controller's beforeNavigationCallback applies when the handler has none. */
function onInnerNavigate(client: Ui5SemanticObjectControllerClient, event: Ui5NavigationPopoverInnerNavigateEvent) {
  const info = { text: event.text, href: event.href, originalId: event.originalId, semanticObject: event.semanticObject, semanticAttributes: event.semanticAttributes ? { ...event.semanticAttributes } : event.semanticAttributes }
  const proceed = () => {
    emit('navigate', event)
    if (event.internalHref)
      void navigateUi5Href(event.internalHref, service.value)
  }
  if (props.beforeNavigationCallback && !client.getBeforeNavigationCallback()) {
    void props.beforeNavigationCallback(info).then((navigate) => {
      if (navigate === true)
        proceed()
    })
  }
  else {
    proceed()
  }
}

const listeners = new Map<Ui5SemanticObjectControllerClient, (event: Ui5NavigationPopoverInnerNavigateEvent) => void>()
function isControlRegistered(client: Ui5SemanticObjectControllerClient | null | undefined) {
  return Boolean(client) && registered.includes(client!)
}
function registerControl(client: Ui5SemanticObjectControllerClient | null | undefined) {
  if (!client) {
    console.warn('[Ui5SemanticObjectController] Register a navigation handler before opening the popover.')
    return
  }
  if (isControlRegistered(client))
    return
  client.attachBeforePopoverOpens(onBeforePopoverOpens)
  client.attachNavigationTargetsObtained(onNavigationTargetsObtained)
  const innerNavigate = (event: Ui5NavigationPopoverInnerNavigateEvent) => onInnerNavigate(client, event)
  listeners.set(client, innerNavigate)
  client.attachInnerNavigate(innerNavigate)
  registered.push(client)
}
function unregisterControl(client: Ui5SemanticObjectControllerClient | null | undefined) {
  if (!client || !isControlRegistered(client))
    return
  client.detachBeforePopoverOpens(onBeforePopoverOpens)
  client.detachNavigationTargetsObtained(onNavigationTargetsObtained)
  const innerNavigate = listeners.get(client)
  if (innerNavigate)
    client.detachInnerNavigate(innerNavigate)
  listeners.delete(client)
  registered.splice(registered.indexOf(client), 1)
}

// The distinct semantic objects and the actions of their navigation targets are read once.
const semanticObjects: Record<string, object> = {}
let semanticObjectsPromise: Promise<Record<string, object>> | null = null
let targetActions: Record<string, string[]> | null = null
function getDistinctSemanticObjects() {
  semanticObjectsPromise ??= (async () => {
    const navigation = service.value
    if (!navigation) {
      console.error('[Ui5SemanticObjectController] A navigation service is needed to list semantic objects.')
      return semanticObjects
    }
    try {
      for (const name of await navigation.getSemanticObjects())
        semanticObjects[name] = {}
    }
    catch {
      console.error('[Ui5SemanticObjectController] The navigation service failed to list semantic objects.')
    }
    return semanticObjects
  })()
  return semanticObjectsPromise
}
async function getNavigationTargetActions(names: Record<string, object>) {
  if (targetActions)
    return targetActions
  const navigation = service.value
  if (!navigation) {
    console.error('[Ui5SemanticObjectController] A navigation service is needed to resolve target actions.')
    return {}
  }
  const actions: Record<string, string[]> = {}
  try {
    const semanticObjectNames = Object.keys(names)
    const links = await navigation.getLinks(semanticObjectNames.map(semanticObject => ({ semanticObject })))
    semanticObjectNames.forEach((semanticObject, index) => {
      actions[semanticObject] = []
      for (const link of links[index] ?? []) {
        const shellHash = navigation.parseShellHash(link.intent)
        if (shellHash.semanticObject === semanticObject && shellHash.action)
          actions[semanticObject]!.push(shellHash.action)
      }
    })
  }
  catch {
    console.error('[Ui5SemanticObjectController] The navigation service failed to resolve target actions.')
    return {}
  }
  targetActions = actions
  return actions
}

const api: Ui5SemanticObjectControllerPublicApi = {
  getId: () => id.value,
  getMetadata: () => ui5SemanticObjectControllerMetadata,
  isA: name => ui5SemanticObjectControllerMetadata.isA(name),
  getIgnoredFields: () => props.ignoredFields,
  getFieldSemanticObjectMap: () => props.fieldSemanticObjectMap,
  getEntitySet: () => props.entitySet,
  getContactAnnotationPaths: () => props.contactAnnotationPaths,
  getEnableAvailableActionsPersonalization: () => props.enableAvailableActionsPersonalization,
  getMapFieldToSemanticObject: () => props.mapFieldToSemanticObject,
  getForceLinkRendering: () => props.forceLinkRendering,
  getBeforeNavigationCallback: () => props.beforeNavigationCallback,
  getReplaceSmartLinkNavigationTargetsObtained: () => props.replaceSmartLinkNavigationTargetsObtained,
  getNavigationTargetsObtainedCallback: () => props.navigationTargetsObtainedCallback,
  isControlRegistered,
  registerControl,
  unregisterControl,
  hasSemanticObjectLinks: semanticObject => Boolean(semanticObjects[semanticObject]),
  getDistinctSemanticObjects,
  getNavigationTargetActions,
  isFieldIgnored: fieldName => ui5IgnoredFields(props.ignoredFields).includes(fieldName),
}
provide(ui5SemanticObjectControllerKey, api)
// The handlers below the controller use its navigation service.
if (service.value)
  provide(ui5NavigationServiceKey, service.value)
onBeforeUnmount(() => {
  for (const client of [...registered])
    unregisterControl(client)
})
defineExpose(withUi5ControlBase(api, ui5SemanticObjectControllerMetadata, { instance }))
</script>

<template>
  <slot />
</template>
