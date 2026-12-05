<script setup lang="ts">
import type { VNodeChild } from 'vue'
import type { Ui5NavigationInfo, Ui5NavigationPopoverBeforePopoverOpensEvent, Ui5NavigationPopoverHandlerProps, Ui5NavigationPopoverInnerNavigateEvent, Ui5NavigationPopoverNavigateEvent, Ui5NavigationPopoverNavigationTargetsObtainedEvent, Ui5NavigationPopoverResult, Ui5NavigationPopoverShowArguments, Ui5SemanticAttributesOfSemanticObjects, Ui5SemanticObjectControllerClient } from './ui5NavigationPopover'
import { retrieveUi5NavigationAnnotations } from '@ui5-vue/odata/navigationAnnotations'
import { computed, getCurrentInstance, h, inject, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import {
  applyUi5NavigationTargetsResult,
  calculateUi5SemanticAttributes,
  getUi5StorableAvailableActions,
  navigateUi5Href,
  parseUi5NavigationPopoverShowArguments,
  retrieveUi5NavigationTargets,
  Ui5LinkData,
  ui5NavigationPopoverDirectLink,
  ui5NavigationPopoverMainLink,
  ui5NavigationPopoverStableId,
  ui5NavigationServiceKey,
  ui5PersonalizationEnabled,
  ui5SemanticObjectControllerKey,
  ui5WhitespaceReplacer,
  updateUi5ActionVisibility,
} from './ui5NavigationPopover'
import Ui5NavigationPopover from './Ui5NavigationPopover.vue'
import { ui5NavigationPopoverHandlerMetadata } from './ui5NavigationPopoverMetadata'

/**
 * sap.ui.comp.navpopover.NavigationPopoverHandler (SAPUI5 1.153, deprecated since 1.121): determines the navigation
 * targets of a semantic object and shows them with further information in a NavigationPopover. It calculates the semantic
 * attributes from the context, fires beforePopoverOpens, retrieves the targets from the launchpad navigation service,
 * fires navigationTargetsObtained and shows the popover; a popover with only one link navigates directly.
 */
const props = withDefaults(defineProps<Ui5NavigationPopoverHandlerProps>(), {
  id: undefined,
  semanticObject: '',
  additionalSemanticObjects: () => [],
  semanticObjectController: null,
  fieldName: '',
  mapFieldToSemanticObject: true,
  contactAnnotationPath: undefined,
  enableAvailableActionsPersonalization: true,
  beforeNavigationCallback: null,
  navigationTargetsObtainedCallback: null,
  control: null,
  context: null,
  semanticObjectMappings: null,
  semanticObjectUnavailableActions: null,
  popoverForms: () => [],
  navigationService: null,
})
const emit = defineEmits<{
  beforePopoverOpens: [event: Ui5NavigationPopoverBeforePopoverOpensEvent]
  navigationTargetsObtained: [event: Ui5NavigationPopoverNavigationTargetsObtainedEvent]
  innerNavigate: [event: Ui5NavigationPopoverInnerNavigateEvent]
  availableActionsPersonalizationChange: [changes: Array<{ key: string, visible: boolean }>]
}>()
const instance = getCurrentInstance()
const generatedId = useId()
const id = computed(() => props.id || `ui5-navigation-popover-handler-${generatedId}`)
const injectedController = inject(ui5SemanticObjectControllerKey, null)
const injectedService = inject(ui5NavigationServiceKey, null)
const controller = computed(() => props.semanticObjectController ?? injectedController)
const service = computed(() => props.navigationService ?? injectedService)

// Listeners attached by a SemanticObjectController (the events of the handler can also be consumed there).
const beforePopoverOpensListeners = new Set<(event: Ui5NavigationPopoverBeforePopoverOpensEvent) => void>()
const navigationTargetsObtainedListeners = new Set<(event: Ui5NavigationPopoverNavigationTargetsObtainedEvent) => void>()
const innerNavigateListeners = new Set<(event: Ui5NavigationPopoverInnerNavigateEvent) => void>()
function hasEventListener(name: 'onBeforePopoverOpens' | 'onNavigationTargetsObtained') {
  return Boolean(instance?.vnode.props?.[name])
}
const controlElement = computed(() => typeof props.control === 'string' ? document.getElementById(props.control) : props.control)
const originalId = computed(() => typeof props.control === 'string' ? props.control : props.control?.id || undefined)

const semanticAttributes = shallowRef<Ui5SemanticAttributesOfSemanticObjects | undefined>(undefined)
function calculateSemanticAttributes(mappings = props.semanticObjectMappings) {
  const mapField = controller.value?.getMapFieldToSemanticObject() ?? props.mapFieldToSemanticObject
  return calculateUi5SemanticAttributes({
    semanticObject: props.semanticObject,
    additionalSemanticObjects: props.additionalSemanticObjects,
    fieldName: props.fieldName,
    mapFieldToSemanticObject: mapField ?? props.mapFieldToSemanticObject,
    context: props.context,
    semanticObjectMappings: mappings,
    fieldSemanticObjectMap: controller.value?.getFieldSemanticObjectMap() ?? null,
  })
}
// The semantic attributes are initialized after all properties have been set and updated with the binding context.
semanticAttributes.value = calculateSemanticAttributes()
watch(() => [props.semanticObject, props.additionalSemanticObjects, props.fieldName, props.mapFieldToSemanticObject, props.context, props.semanticObjectMappings], () => {
  semanticAttributes.value = calculateSemanticAttributes()
  destroyPopover()
})

// The state of the popover: it is created for one determination of the navigation targets and destroyed when closed.
const rendered = ref(false)
const open = ref(false)
const result = shallowRef<Ui5NavigationPopoverResult | null>(null)
const resultVersion = ref(0)
const popoverActions = shallowRef<Ui5LinkData[]>([])
const personalizationEnabled = ref(false)
const stableId = computed(() => {
  const baseId = ui5NavigationPopoverStableId(props.semanticObject, props.additionalSemanticObjects)
  return props.appComponent?.createId(baseId) ?? baseId
})
const personalizationOverrides = new Map<string, Map<string, boolean>>()

function savePersonalization(changes: Array<{ key: string, visible: boolean }>) {
  const visibility = personalizationOverrides.get(stableId.value) ?? new Map<string, boolean>()
  for (const change of changes)
    visibility.set(change.key, change.visible)
  personalizationOverrides.set(stableId.value, visibility)
  emit('availableActionsPersonalizationChange', changes)
}
const extraContent = computed<VNodeChild | undefined>(() => {
  void resultVersion.value
  return result.value?.extraContent
})
const mainNavigationId = computed(() => {
  void resultVersion.value
  return result.value?.mainNavigationId ?? null
})
const mainNavigation = computed(() => {
  void resultVersion.value
  return result.value?.mainNavigation ?? null
})
const popover = ref<InstanceType<typeof Ui5NavigationPopover> | null>(null)

function destroyPopover() {
  rendered.value = false
  open.value = false
  result.value = null
}

function getSemanticObjectValue() {
  return semanticAttributes.value?.[props.semanticObject]?.[props.semanticObject]
}
function attributesOf(semanticObject: string) {
  return semanticAttributes.value ? semanticAttributes.value[semanticObject] : undefined
}
function hasAttributes(attributes: Record<string, unknown> | undefined) {
  return Boolean(attributes && Object.keys(attributes).length)
}

/** NavigationPopoverHandler#_fireBeforePopoverOpens: the application can change the semantic attributes and set an app state key. */
function fireBeforePopoverOpens(attributes: Ui5SemanticAttributesOfSemanticObjects) {
  return new Promise<{ semanticAttributes: Ui5SemanticAttributesOfSemanticObjects, appStateKey: string | undefined }>((resolve) => {
    const output = { semanticAttributes: attributes, appStateKey: undefined as string | undefined }
    if (!hasEventListener('onBeforePopoverOpens') && !beforePopoverOpensListeners.size) {
      resolve(output)
      return
    }
    const event: Ui5NavigationPopoverBeforePopoverOpensEvent = {
      originalId: originalId.value,
      semanticObject: props.semanticObject,
      semanticAttributes: hasAttributes(attributes[props.semanticObject]) ? attributes[props.semanticObject]! : null,
      semanticAttributesOfSemanticObjects: Object.values(attributes).some(hasAttributes) ? attributes : null,
      setSemanticAttributes: (newAttributes, semanticObject) => {
        output.semanticAttributes[semanticObject ?? props.semanticObject] = newAttributes
      },
      setAppStateKey: (appStateKey) => {
        output.appStateKey = appStateKey
      },
      open: () => resolve(output),
    }
    if (hasEventListener('onBeforePopoverOpens'))
      emit('beforePopoverOpens', event)
    for (const listener of beforePopoverOpensListeners)
      listener(event)
  })
}

/** NavigationPopoverHandler#_fireNavigationTargetsObtained: the application can change the targets and the extra content. */
async function fireNavigationTargetsObtained(initial: Ui5NavigationPopoverResult, targets: { mainNavigation?: Ui5LinkData, ownNavigation?: Ui5LinkData, availableActions: Ui5LinkData[] }, forms: VNodeChild[]) {
  const params = {
    mainNavigation: targets.mainNavigation,
    actions: targets.availableActions,
    ownNavigation: targets.ownNavigation,
    popoverForms: forms,
    semanticObject: props.semanticObject,
    semanticAttributes: attributesOf(props.semanticObject),
    originalId: originalId.value,
  }
  const callback = props.navigationTargetsObtainedCallback ?? controller.value?.getNavigationTargetsObtainedCallback()
  if (callback) {
    // The navigationTargetsObtained event handling is ignored if the callback is set.
    const callbackObject = { ...params, mainNavigationId: initial.mainNavigationId, extraContent: initial.extraContent }
    const fromCallback = await callback(callbackObject)
    const base: Ui5NavigationPopoverResult = { mainNavigationId: callbackObject.mainNavigationId, mainNavigation: callbackObject.mainNavigation, availableActions: callbackObject.actions, extraContent: callbackObject.extraContent }
    const applied = fromCallback ?? callbackObject
    return applyUi5NavigationTargetsResult(base, { mainNavigationId: applied.mainNavigationId ?? null, mainNavigation: applied.mainNavigation, actions: applied.actions, extraContent: applied.extraContent })
  }
  if (!hasEventListener('onNavigationTargetsObtained') && !navigationTargetsObtainedListeners.size)
    return initial
  return new Promise<Ui5NavigationPopoverResult>((resolve) => {
    const event: Ui5NavigationPopoverNavigationTargetsObtainedEvent = {
      ...params,
      show: (...args: Ui5NavigationPopoverShowArguments) => {
        const parsed = parseUi5NavigationPopoverShowArguments(args)
        resolve(applyUi5NavigationTargetsResult(initial, { mainNavigationId: parsed.mainNavigationId ?? null, mainNavigation: parsed.mainNavigation, actions: parsed.actions, extraContent: parsed.extraContent }))
      },
    }
    if (hasEventListener('onNavigationTargetsObtained'))
      emit('navigationTargetsObtained', event)
    for (const listener of navigationTargetsObtainedListeners)
      listener(event)
  })
}

async function convertToExternal(href: string) {
  const navigation = service.value
  if (!navigation)
    return href
  return navigation.getHref({ target: { shellHash: href } })
}

/** Prepares the popover from the field annotations and available navigation targets. */
async function determineTargets(): Promise<Ui5NavigationPopoverResult> {
  if (!controlElement.value)
    console.error('[Ui5NavigationPopoverHandler] Cannot anchor the popover without a control element.')
  const metadata = props.metadataModel && props.metadataFieldPath
    ? await retrieveUi5NavigationAnnotations({
        model: props.metadataModel,
        fieldPath: props.metadataFieldPath,
        semanticObject: props.semanticObject,
        context: props.context,
        contactPath: props.contactAnnotationPath,
      }).catch(() => undefined)
    : undefined
  const mappings = metadata && Object.keys(metadata.mappings).length ? metadata.mappings : undefined
  semanticAttributes.value = calculateSemanticAttributes(props.semanticObjectMappings ?? mappings)
  const before = await fireBeforePopoverOpens(semanticAttributes.value)
  semanticAttributes.value = before.semanticAttributes
  // Without a navigation target the text of the control (or the semantic object value) is the main navigation.
  const mainNavigationId = controlElement.value?.textContent?.trim() || (getSemanticObjectValue() === undefined ? undefined : String(getSemanticObjectValue()))
  const targets = await retrieveUi5NavigationTargets({
    service: service.value,
    semanticObject: props.semanticObject,
    additionalSemanticObjects: props.additionalSemanticObjects,
    appStateKey: before.appStateKey,
    semanticAttributes: before.semanticAttributes,
    mainNavigationId,
    unavailableActions: props.semanticObjectUnavailableActions ?? metadata?.unavailableActions,
  })
  if (!service.value)
    console.error('Service \'Navigation\' or \'URLParsing\' could not be obtained')
  const contact = metadata?.contactDetails.map(detail => h('p', { key: detail }, detail)) ?? []
  const forms = props.popoverForms.length ? props.popoverForms : contact
  const initial: Ui5NavigationPopoverResult = {
    mainNavigationId,
    mainNavigation: targets.mainNavigation,
    availableActions: targets.availableActions,
    extraContent: forms.length ? forms : undefined,
  }
  const obtained = await fireNavigationTargetsObtained(initial, targets, forms)
  for (const action of obtained.availableActions) {
    const text = action.getText()
    if (text)
      action.setText(ui5WhitespaceReplacer(text))
    const href = action.getHref()
    if (href) {
      action.setInternalHref(href)
      action.setHref(await convertToExternal(href))
    }
  }
  const main = obtained.mainNavigation
  if (main) {
    const description = main.getDescription()
    if (description)
      main.setDescription(ui5WhitespaceReplacer(description))
    const text = main.getText()
    if (text)
      main.setText(ui5WhitespaceReplacer(text))
    const href = main.getHref()
    if (href) {
      main.setInternalHref(href)
      main.setHref(await convertToExternal(href))
    }
  }
  if (obtained.mainNavigationId)
    obtained.mainNavigationId = ui5WhitespaceReplacer(obtained.mainNavigationId)
  return obtained
}

/** The visibility of the actions and the personalization link, updated after the targets are known. */
function applyResult(obtained: Ui5NavigationPopoverResult) {
  const json = Ui5LinkData.convert2Json(obtained.availableActions)
  const enabled = ui5PersonalizationEnabled(json, props.enableAvailableActionsPersonalization, controller.value?.getEnableAvailableActionsPersonalization(), props.fieldName)
  const visible = updateUi5ActionVisibility(json, enabled)
  const overrides = personalizationOverrides.get(stableId.value)
  obtained.availableActions.forEach((action, index) => {
    const key = action.getKey()
    action.setVisible(key == null ? visible[index]!.visible : overrides?.get(key) ?? visible[index]!.visible)
  })
  personalizationEnabled.value = ui5PersonalizationEnabled(visible, props.enableAvailableActionsPersonalization, controller.value?.getEnableAvailableActionsPersonalization(), props.fieldName)
  popoverActions.value = obtained.availableActions
  result.value = obtained
  resultVersion.value++
}

/**
 * Opens the popover with the navigation targets in an asynchronous manner. A popover with only one link is not opened:
 * the navigation to this link happens directly. The returned promise resolves when the popover is shown.
 */
async function openPopover(domRef?: string | HTMLElement) {
  const obtained = await determineTargets()
  applyResult(obtained)
  const main = ui5NavigationPopoverMainLink(obtained.mainNavigationId, obtained.mainNavigation)
  const direct = ui5NavigationPopoverDirectLink(main, obtained.availableActions.length, Boolean(obtained.extraContent))
  if (direct) {
    const link = direct.kind === 'main'
      ? { text: main.title ?? null, href: main.href ?? null, internalHref: main.internalHref ?? null }
      : { text: obtained.availableActions[direct.index]!.getText(), href: obtained.availableActions[direct.index]!.getHref(), internalHref: obtained.availableActions[direct.index]!.getInternalHref() }
    fireInnerNavigate(link)
    destroyPopover()
    return
  }
  rendered.value = true
  open.value = true
  await Promise.resolve()
  if (domRef)
    popover.value?.show(domRef)
  else if (controlElement.value)
    popover.value?.show(controlElement.value)
}

/** NavigationPopoverHandler#_fireInnerNavigate: the beforeNavigationCallback can stop the navigation. */
function fireInnerNavigate(link: Ui5NavigationPopoverNavigateEvent) {
  let semanticObject = props.semanticObject
  const additional = props.additionalSemanticObjects.find(name => link.href?.includes(name))
  if (additional)
    semanticObject = additional
  const info: Ui5NavigationInfo = { text: link.text, href: link.href, originalId: originalId.value, semanticObject, semanticAttributes: attributesOf(semanticObject) }
  const callback = props.beforeNavigationCallback
  const proceed = () => {
    const event: Ui5NavigationPopoverInnerNavigateEvent = { ...info, internalHref: link.internalHref }
    emit('innerNavigate', event)
    for (const listener of innerNavigateListeners)
      listener(event)
    // Without a SemanticObjectController the handler navigates itself.
    if (!controller.value && link.internalHref)
      void navigateUi5Href(link.internalHref, service.value)
  }
  if (callback) {
    void callback({ ...info, semanticAttributes: info.semanticAttributes ? { ...info.semanticAttributes } : info.semanticAttributes }).then((navigate) => {
      if (navigate === true)
        proceed()
    })
  }
  else {
    proceed()
  }
}

function onNavigate(event: Ui5NavigationPopoverNavigateEvent) {
  fireInnerNavigate(event)
}

const client: Ui5SemanticObjectControllerClient = {
  getControl: () => props.control,
  attachBeforePopoverOpens: listener => void beforePopoverOpensListeners.add(listener),
  detachBeforePopoverOpens: listener => void beforePopoverOpensListeners.delete(listener),
  attachNavigationTargetsObtained: listener => void navigationTargetsObtainedListeners.add(listener),
  detachNavigationTargetsObtained: listener => void navigationTargetsObtainedListeners.delete(listener),
  attachInnerNavigate: listener => void innerNavigateListeners.add(listener),
  detachInnerNavigate: listener => void innerNavigateListeners.delete(listener),
  getBeforeNavigationCallback: () => props.beforeNavigationCallback,
}
let registeredController: typeof controller.value = null
function registerController() {
  const next = controller.value
  if (registeredController && registeredController !== next)
    registeredController.unregisterControl(client)
  registeredController = next
  if (next && !next.isControlRegistered(client))
    next.registerControl(client)
}
onMounted(registerController)
watch(controller, registerController)
onBeforeUnmount(() => {
  registeredController?.unregisterControl(client)
  registeredController = null
})

defineExpose({
  getId: () => id.value,
  getMetadata: () => ui5NavigationPopoverHandlerMetadata,
  isA: (name: string | string[]) => ui5NavigationPopoverHandlerMetadata.isA(name),
  openPopover,
  getSemanticObjectValue,
  getNavigationPopoverStableId: () => stableId.value,
  getSemanticAttributes: () => semanticAttributes.value,
  getStorableAvailableActions: () => getUi5StorableAvailableActions(Ui5LinkData.convert2Json(popoverActions.value)),
})
</script>

<template>
  <Ui5NavigationPopover
    v-if="rendered"
    :id="stableId"
    ref="popover"
    v-model:open="open"
    :source="control"
    :main-navigation-id="mainNavigationId"
    :title="mainNavigationId ?? undefined"
    :main-navigation="mainNavigation"
    :available-actions="popoverActions"
    :enable-available-actions-personalization="personalizationEnabled"
    _container
    @navigate="onNavigate"
    @available-actions-personalization-change="savePersonalization"
    @after-close="destroyPopover"
  >
    <template v-if="extraContent" #extraContent>
      <component :is="() => extraContent" />
    </template>
  </Ui5NavigationPopover>
</template>
