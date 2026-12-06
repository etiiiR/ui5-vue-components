<script setup lang="ts">
import type { ODataControlMetadataRequest, ODataObjectPageAction, ODataObjectPageFacet, ODataObjectPageFacetGroup, ODataObjectPageMetadata } from '@ui5-vue/odata/controlMetadata'
import type { ODataDraftEditor } from '@ui5-vue/odata/draftEditor'
import type { ODataDraftRowStatus } from '@ui5-vue/odata/draftStatus'
import type { ODataContext } from '@ui5-vue/odata/model'
import type { Ui5FioriObjectDraftAction, Ui5FioriObjectDraftScope, Ui5FioriObjectPageProps, Ui5FioriObjectPageSlotContext, Ui5FioriObjectSection, Ui5FioriObjectSubSection, Ui5FioriObjectTableVariants } from './ui5FioriFloorplans'
import type { ODataTableVariantCollection } from './ui5ODataTableVariants'
import { formatUi5Message } from '@ui5-vue/core/ui5Messages'
import { getODataControlMetadataTarget, resolveODataObjectPageMetadata } from '@ui5-vue/odata/controlMetadata'
import { resolveODataDraftRowStatus } from '@ui5-vue/odata/draftStatus'
import { computed, nextTick, shallowRef, useId, useTemplateRef, watch } from 'vue'
import Ui5DraftRowStatus from './internal/Ui5DraftRowStatus.vue'
import FioriObjectSectionContent from './internal/Ui5FioriObjectSection.vue'
import Ui5ObjectActionParameters from './internal/Ui5ObjectActionParameters.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5DraftIndicator from './Ui5DraftIndicator.vue'
import Ui5DynamicPage from './Ui5DynamicPage.vue'
import Ui5DynamicPageHeader from './Ui5DynamicPageHeader.vue'
import Ui5DynamicPageTitle from './Ui5DynamicPageTitle.vue'
import { useUi5FioriFloorplanMessages } from './ui5FioriFloorplanMessages'
import Ui5IconTabBar from './Ui5IconTabBar.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import Ui5ObjectPageLayout from './Ui5ObjectPageLayout.vue'
import Ui5ObjectPageSection from './Ui5ObjectPageSection.vue'
import Ui5ObjectPageSubSection from './Ui5ObjectPageSubSection.vue'
import Ui5ODataDraft from './Ui5ODataDraft.vue'
import { useUi5ODataDraftMessages } from './ui5ODataDraftMessages'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'
import { useFioriEntityActions } from './useFioriEntityActions'

const props = withDefaults(defineProps<Ui5FioriObjectPageProps>(), { variantManagement: true, refreshAfterAction: true })
const emit = defineEmits<{ discarded: [], activated: [context: ODataContext], actionExecuted: [action: ODataObjectPageAction, context: ODataContext, result: unknown], tableActionExecuted: [action: ODataObjectPageAction, context: ODataContext, result: unknown], tableOpen: [context: ODataContext, section: Ui5FioriObjectSection, subSection?: Ui5FioriObjectSubSection], error: [error: unknown] }>()
defineSlots<Partial<Record<'default' | 'title' | 'actions' | 'annotationActions' | 'determiningActions' | 'breadcrumbs' | 'header' | 'headerContent' | 'beforeSections' | 'sections' | 'afterSections' | 'footer', (scope: Ui5FioriObjectPageSlotContext) => unknown>>
& Partial<Record<'draftEdit' | 'draftActions' | 'draftMessage' | 'draftIndicator', (scope: Ui5FioriObjectPageSlotContext & { draft: Ui5FioriObjectDraftScope }) => unknown>> & {
  draftStatus?: (scope: Ui5FioriObjectPageSlotContext & { status?: ODataDraftRowStatus }) => unknown
  actionError?: (scope: Ui5FioriObjectPageSlotContext & { message: string, dismiss: () => void }) => unknown
  navigation?: (scope: Ui5FioriObjectPageSlotContext & { selectedKey?: string, select: (key: string) => void, panelId: string }) => unknown
}
& Partial<Record<'section' | `section-${string}`, (scope: Ui5FioriObjectPageSlotContext & { section: Ui5FioriObjectSection }) => unknown>>
& Partial<Record<'subSection' | 'subSectionHeading' | `subSection-${string}`, (scope: Ui5FioriObjectPageSlotContext & { section: Ui5FioriObjectSection, subSection: Ui5FioriObjectSubSection }) => unknown>>
& Partial<Record<`headerFacet-${string}`, (scope: Ui5FioriObjectPageSlotContext & { facet: Ui5FioriObjectSubSection }) => unknown>>>()
const messages = useUi5ODataDraftMessages()
const floorplan = useUi5FioriFloorplanMessages()
const tableVariants = defineModel<Ui5FioriObjectTableVariants>('tableVariants', { default: () => ({}) })
const variantKeys = shallowRef<Record<string, string | undefined>>({})

function tableKey(section: string, subSection?: string) {
  return subSection === undefined ? `/${encodeURIComponent(section)}` : `/${encodeURIComponent(section)}/${encodeURIComponent(subSection)}`
}

function setTableVariants(key: string, value: ODataTableVariantCollection | undefined) {
  const next = { ...tableVariants.value }
  if (value)
    next[key] = value
  else
    delete next[key]
  tableVariants.value = next
}

function setVariantKey(key: string, value: string | undefined) {
  variantKeys.value = { ...variantKeys.value, [key]: value }
}
const entity = computed(() => props.editor?.session.context.value ?? props.context ?? props.metadata?.context)
const model = computed(() => props.model ?? entity.value?.getModel())
const local = computed(() => props.editor?.session.mode === 'local')
const editing = computed(() => props.editor?.session.state.value === 'editing')
const rowDraftStatus = computed<ODataDraftRowStatus | undefined>(() => {
  if (editing.value && !local.value)
    return { kind: 'draft' }
  if (props.editor?.session.state.value === 'locked')
    return { kind: 'locked', owner: props.editor.session.lockedBy.value }
  return resolveODataDraftRowStatus(entity.value)
})
const annotated = shallowRef<ODataObjectPageMetadata>()
const { actions, pending, isEnabled, canStart, invokeAction, actionError, clearActionError, parameterRequest, finishParameters } = useFioriEntityActions(
  props,
  () => entity.value,
  () => annotated.value?.actions ?? [],
  (action, context, result) => emit('actionExecuted', action, context, result),
  error => emit('error', error),
  { blocked: () => !!props.editor?.busy.value || editing.value },
)
const titleActions = computed(() => actions.value.filter(action => !action.determining))
const footerActions = computed(() => actions.value.filter(action => action.determining))
const title = computed(() => {
  const path = props.titlePath ?? annotated.value?.titlePath
  const name = path ? String(entity.value?.getProperty(path) ?? '') : ''
  if (props.title !== undefined)
    return props.title
  if (name.trim() || !editing.value)
    return name
  if (entity.value?.getProperty('HasActiveEntity') === false)
    return annotated.value?.typeName ? formatUi5Message(floorplan.value.newTyped, annotated.value.typeName) : floorplan.value.newObject
  return floorplan.value.unnamedObject
})
const subtitle = computed(() => props.subtitle ?? (annotated.value?.descriptionPath
  ? String(entity.value?.getProperty(annotated.value.descriptionPath) ?? '')
  : ''))

const pageMetadata = computed(() => props.metadata && { ...props.metadata, context: entity.value })
watch([
  () => pageMetadata.value?.version,
  () => pageMetadata.value?.model,
  () => getODataControlMetadataTarget(pageMetadata.value),
], async (_, _previous, onCleanup) => {
  let active = true
  onCleanup(() => {
    active = false
  })
  const metadata = pageMetadata.value
  annotated.value = undefined
  if (!metadata)
    return
  try {
    const resolved = await resolveODataObjectPageMetadata(metadata)
    if (active)
      annotated.value = resolved
  }
  catch (error) {
    if (active)
      emit('error', error)
  }
}, { immediate: true })

function buildSections(groups: readonly ODataObjectPageFacetGroup[], metadata: ODataControlMetadataRequest): Ui5FioriObjectSection[] {
  const visible = (facet: ODataObjectPageFacet) => !facet.hidden && !facet.hiddenPaths?.some(path => entity.value?.getProperty(path) === true)
  const reference = (facet: ODataObjectPageFacet) => ({
    key: facet.key,
    title: facet.label,
    metadata: { ...metadata, path: facet.path || metadata.path, term: facet.term, qualifier: facet.qualifier, context: entity.value },
    table: facet.term === 'LineItem' || facet.term === 'PresentationVariant' || facet.term === 'SelectionPresentationVariant' ? { title: facet.label } : undefined,
  })

  return groups.flatMap<Ui5FioriObjectSection>((group) => {
    const facets = group.facets.filter(visible)
    if (!facets.length)
      return []
    if (group.kind === 'reference')
      return [{ ...reference(facets[0]!), key: group.key }]
    return [{ key: group.key, title: group.label, subSections: facets.map(reference) }]
  })
}

const bodySections = computed<readonly Ui5FioriObjectSection[]>(() => {
  if (props.sections)
    return props.sections
  const metadata = props.metadata
  if (!metadata)
    return []
  if (!annotated.value?.sectionGroups.length)
    return [{ key: 'details', title: floorplan.value.generalInformation, metadata: { ...metadata, term: 'Identification' } }]
  return buildSections(annotated.value.sectionGroups, metadata)
})
const metadataHeaderSections = computed(() => props.metadata && annotated.value ? buildSections(annotated.value.headerGroups, props.metadata) : [])
const sections = computed(() => props.transformSections?.(bodySections.value, { area: 'body', context: entity.value }) ?? bodySections.value)
const headerSections = computed(() => props.transformSections?.(metadataHeaderSections.value, { area: 'header', context: entity.value }) ?? metadataHeaderSections.value)
const selection = defineModel<string>('section', { default: '' })
const active = computed(() => sections.value.find(section => section.key === selection.value) ?? sections.value[0])
const tabs = computed(() => sections.value.map(section => ({ key: section.key, text: section.title })))
const tabsId = useId()
const panelId = `ui5-fiori-object-${tabsId}-panel`
const anchorMode = computed(() => props.sectionNavigation === 'anchors')
const titleSlot = computed(() => anchorMode.value ? 'headerTitle' : 'title')
const headerSlot = computed(() => anchorMode.value ? 'headerContent' : 'header')
const anchorLayout = useTemplateRef<InstanceType<typeof Ui5ObjectPageLayout>>('anchor-layout')
const layoutId = computed(() => props.anchorLayoutOptions?.id ?? props.pageOptions?.id ?? `ui5-fiori-object-${tabsId}`)

function sectionId(key: string, subSection?: string) {
  return `${panelId}${tableKey(key, subSection)}`
}

function selectSection(key: string) {
  if (!sections.value.some(section => section.key === key))
    return
  if (anchorMode.value && key === selection.value)
    void anchorLayout.value?.scrollToSection(sectionId(key))
  selection.value = key
}

let selectionFromLayout: string | undefined
async function onAnchorSelection(id: string) {
  if (!anchorMode.value)
    return
  const key = sections.value.find(section => sectionId(section.key) === id)?.key
  if (!key || key === selection.value)
    return
  selectionFromLayout = key
  selection.value = key
  await nextTick()
  if (selectionFromLayout === key)
    selectionFromLayout = undefined
}

watch([anchorMode, anchorLayout, () => active.value?.key], ([anchors, layout, key], previous) => {
  if (!anchors || !layout || key === undefined || key === selectionFromLayout)
    return
  // The initial first section starts at the top, with the page header in view.
  if (layout !== previous?.[1] && key === sections.value[0]?.key)
    return
  void layout.scrollToSection(sectionId(key), 0)
}, { flush: 'post' })

const anchorProps = computed(() => ({
  toggleHeaderOnTitleClick: props.pageOptions?.toggleHeaderOnTitleClick,
  headerContentPinned: props.pageOptions?.headerPinned,
  headerContentPinnable: props.pageOptions?.headerPinnable,
  landmarkInfo: props.pageOptions?.landmarkInfo,
  showFooter: props.pageOptions?.showFooter,
  ...props.anchorLayoutOptions,
  id: layoutId.value,
  selectedSection: active.value ? sectionId(active.value.key) : null,
}))

function sectionBinding(section: Ui5FioriObjectSection, subSection?: Ui5FioriObjectSubSection) {
  const key = tableKey(section.key, subSection?.key)
  return {
    'section': subSection ?? section,
    'model': model.value,
    'context': entity.value,
    'editor': props.editor,
    'editing': editing.value,
    'showTitle': !anchorMode.value && !subSection,
    'variantManagement': props.variantManagement,
    'variants': tableVariants.value[key],
    'variantKey': variantKeys.value[key],
    'onUpdate:variants': (value: ODataTableVariantCollection | undefined) => setTableVariants(key, value),
    'onUpdate:variantKey': (value: string | undefined) => setVariantKey(key, value),
    'onTableActionExecuted': (action: ODataObjectPageAction, context: ODataContext, result: unknown) => emit('tableActionExecuted', action, context, result),
    'onOpen': (context: ODataContext) => emit('tableOpen', context, section, subSection),
    'onError': (error: unknown) => emit('error', error),
  }
}
const draft = computed<Ui5FioriObjectDraftScope | undefined>(() => {
  const editor = props.editor
  if (!editor)
    return
  const state = editor.session.state.value
  const text = messages.value
  return {
    state,
    busy: editor.busy.value,
    queued: local.value ? 0 : editor.batch.state.value.queued,
    indicator: editor.indicator.value,
    lockedBy: editor.session.lockedBy.value,
    error: editor.error.value,
    labels: {
      edit: state === 'locked' ? text.retryEdit : text.edit,
      activate: text.save,
      discard: local.value ? text.cancel : text.discardDraft,
      submit: text.saveDraft,
      reset: text.resetChanges,
    },
    canRun: action => canRunDraftAction(editor, action),
    run: action => runDraftAction(editor, action),
  }
})
const scope = computed<Ui5FioriObjectPageSlotContext>(() => ({ context: entity.value, editor: props.editor, editing: editing.value, draft: draft.value, sections: sections.value, headerSections: headerSections.value, actions: actions.value, pendingAction: pending.value, isActionEnabled: isEnabled, invokeAction }))

function canRunDraftAction(editor: ODataDraftEditor, action: Ui5FioriObjectDraftAction) {
  if (editor !== props.editor || editor.busy.value || pending.value)
    return false
  const state = editor.session.state.value
  if (action === 'edit')
    return state !== 'editing' && (local.value || state !== 'discarded')
  if (state !== 'editing')
    return false
  if (action === 'activate')
    return !editor.session.saveError.value
  return action === 'discard' || (!local.value && editor.batch.state.value.queued > 0)
}

async function runDraftAction(editor: ODataDraftEditor, action: Ui5FioriObjectDraftAction) {
  if (!canRunDraftAction(editor, action))
    return
  try {
    if (action === 'submit') {
      await editor.submitDraftChanges()
      return
    }
    if (action === 'reset') {
      await editor.batch.reset()
      return
    }
    const state = await editor[action]()
    if (editor !== props.editor)
      return
    if (state === 'discarded')
      emit('discarded')
    const activeContext = editor.session.context.value
    if (action === 'activate' && state === 'active' && activeContext)
      emit('activated', activeContext)
  }
  catch (error) {
    if (editor === props.editor)
      emit('error', error)
  }
}
</script>

<template>
  <slot v-bind="scope">
    <component
      :is="anchorMode ? Ui5ObjectPageLayout : Ui5DynamicPage"
      ref="anchor-layout"
      v-bind="anchorMode ? { ...anchorProps, showAnchorBar: !$slots.navigation && (anchorLayoutOptions?.showAnchorBar ?? true) } : pageOptions"
      :show-footer="(anchorMode ? anchorProps.showFooter : pageOptions?.showFooter) ?? (!!$slots.footer || !!$slots.determiningActions || footerActions.length > 0 || editing)"
      v-on="anchorMode ? { 'update:selectedSection': onAnchorSelection } : {}"
    >
      <template #[titleSlot]>
        <slot name="title" v-bind="scope">
          <Ui5DynamicPageTitle>
            <template v-if="$slots.breadcrumbs" #breadcrumbs>
              <slot name="breadcrumbs" v-bind="scope" />
            </template>
            <template #heading>
              <Ui5Title v-if="title" :text="title" level="H1" />
            </template>
            <template v-if="rowDraftStatus || $slots.draftStatus" #content>
              <slot name="draftStatus" v-bind="scope" :status="rowDraftStatus">
                <Ui5DraftRowStatus :status="rowDraftStatus" />
              </slot>
            </template>
            <template v-if="subtitle" #expandedContent>
              <Ui5Text :text="subtitle" />
            </template>
            <template v-if="editor || titleActions.length || $slots.actions || $slots.annotationActions" #actions>
              <slot name="actions" v-bind="scope">
                <slot v-if="draft && !editing && (local || draft.state !== 'discarded')" name="draftEdit" v-bind="scope" :draft="draft">
                  <Ui5Button :text="draft.labels.edit" type="Emphasized" :enabled="draft.canRun('edit')" @press="draft.run('edit')" />
                </slot>
                <slot name="annotationActions" v-bind="scope" :actions="titleActions">
                  <Ui5Button
                    v-for="action in titleActions"
                    :key="action.key"
                    :text="action.label"
                    :enabled="canStart(action)"
                    @press="invokeAction(action.key, undefined)"
                  />
                </slot>
              </slot>
            </template>
          </Ui5DynamicPageTitle>
        </slot>
      </template>
      <template v-if="$slots.header || $slots.headerContent || editor || headerSections.length" #[headerSlot]>
        <slot name="header" v-bind="scope">
          <component :is="anchorMode ? 'div' : Ui5DynamicPageHeader">
            <slot v-if="draft && editor" name="draftMessage" v-bind="scope" :draft="draft">
              <Ui5ODataDraft :editor="editor" :show-actions="false" />
            </slot>
            <slot name="headerContent" v-bind="scope">
              <div v-if="headerSections.length" class="ui5-fiori-object-page__header-sections">
                <template v-for="group in headerSections" :key="group.key">
                  <template v-for="facet in group.subSections ?? [group]" :key="facet.key">
                    <slot :name="`headerFacet-${facet.key}`" :facet="facet" v-bind="scope">
                      <FioriObjectSectionContent :section="facet" :model="model" :context="entity" :editing="false" @error="emit('error', $event)" />
                    </slot>
                  </template>
                </template>
              </div>
            </slot>
          </component>
        </slot>
      </template>

      <template #default>
        <slot name="actionError" :message="actionError" :dismiss="clearActionError" v-bind="scope">
          <div v-if="actionError" class="sapUiSmallMargin" role="alert">
            <Ui5MessageStrip type="Error" :text="actionError" show-icon show-close-button @close="clearActionError" />
          </div>
        </slot>
        <slot name="beforeSections" v-bind="scope" />
        <slot name="sections" v-bind="scope">
          <div v-if="$slots.navigation" class="ui5-fiori-object-page__navigation">
            <slot name="navigation" v-bind="scope" :selected-key="active?.key" :select="selectSection" :panel-id="anchorMode ? `${layoutId}-sectionsContainer` : panelId" />
          </div>
          <template v-if="anchorMode">
            <Ui5ObjectPageSection v-for="section in sections" :id="sectionId(section.key)" :key="section.key" :title="section.title" :title-uppercase="false">
              <Ui5ObjectPageSubSection v-if="$slots[`section-${section.key}`] || $slots.section || !section.subSections?.length || section.metadata || section.form?.fields">
                <slot :name="`section-${section.key}`" :section="section" v-bind="scope">
                  <slot name="section" :section="section" v-bind="scope">
                    <FioriObjectSectionContent v-bind="sectionBinding(section)" />
                  </slot>
                </slot>
              </Ui5ObjectPageSubSection>
              <template v-if="!$slots[`section-${section.key}`] && !$slots.section">
                <Ui5ObjectPageSubSection
                  v-for="subSection in section.subSections"
                  :id="sectionId(section.key, subSection.key)"
                  :key="subSection.key"
                  :title="subSection.title"
                >
                  <template v-if="$slots.subSectionHeading" #heading>
                    <slot name="subSectionHeading" :section="section" :sub-section="subSection" v-bind="scope" />
                  </template>
                  <slot :name="`subSection-${subSection.key}`" :section="section" :sub-section="subSection" v-bind="scope">
                    <slot name="subSection" :section="section" :sub-section="subSection" v-bind="scope">
                      <FioriObjectSectionContent v-bind="sectionBinding(section, subSection)" />
                    </slot>
                  </slot>
                </Ui5ObjectPageSubSection>
              </template>
            </Ui5ObjectPageSection>
          </template>
          <component
            :is="$slots.navigation ? 'div' : Ui5IconTabBar"
            v-else
            v-bind="$slots.navigation ? { id: panelId } : { items: tabs, selectedKey: active?.key, expandable: false }"
            @update:selected-key="selectSection"
          >
            <template v-if="active" #default>
              <slot :name="`section-${active.key}`" :section="active" v-bind="scope">
                <slot name="section" :section="active" v-bind="scope">
                  <FioriObjectSectionContent :key="active.key" v-bind="sectionBinding(active)" />
                  <section
                    v-for="(subSection, index) in active.subSections"
                    :key="subSection.key"
                    class="sapUxAPObjectPageSubSection ui5-fiori-object-page__subsection"
                    :aria-labelledby="`${panelId}-heading-${index}`"
                  >
                    <h2 :id="`${panelId}-heading-${index}`" class="sapUxAPObjectPageSubSectionHeaderTitle">
                      <slot name="subSectionHeading" :section="active" :sub-section="subSection" v-bind="scope">
                        {{ subSection.title }}
                      </slot>
                    </h2>
                    <slot :name="`subSection-${subSection.key}`" :section="active" :sub-section="subSection" v-bind="scope">
                      <slot name="subSection" :section="active" :sub-section="subSection" v-bind="scope">
                        <FioriObjectSectionContent v-bind="sectionBinding(active, subSection)" />
                      </slot>
                    </slot>
                  </section>
                </slot>
              </slot>
            </template>
          </component>
        </slot>
        <slot name="afterSections" v-bind="scope" />
      </template>

      <template v-if="$slots.footer || editor || footerActions.length || $slots.determiningActions" #footer>
        <slot name="footer" v-bind="scope">
          <Ui5OverflowToolbar>
            <slot v-if="draft && editing && !local" name="draftIndicator" v-bind="scope" :draft="draft">
              <Ui5DraftIndicator :state="draft.indicator" />
            </slot>
            <Ui5ToolbarSpacer />
            <slot name="determiningActions" v-bind="scope" :actions="footerActions">
              <Ui5Button
                v-for="action in footerActions"
                :key="action.key"
                :text="action.label"
                :enabled="canStart(action)"
                @press="invokeAction(action.key, undefined)"
              />
            </slot>
            <slot v-if="draft && editing" name="draftActions" v-bind="scope" :draft="draft">
              <template v-if="draft.queued">
                <Ui5Button :text="draft.labels.reset" type="Transparent" :enabled="draft.canRun('reset')" @press="draft.run('reset')" />
                <Ui5Button :text="draft.labels.submit" type="Transparent" :enabled="draft.canRun('submit')" @press="draft.run('submit')" />
              </template>
              <Ui5Button :text="draft.labels.discard" type="Transparent" :enabled="draft.canRun('discard')" @press="draft.run('discard')" />
              <Ui5Button :text="draft.labels.activate" type="Emphasized" :enabled="draft.canRun('activate')" @press="draft.run('activate')" />
            </slot>
          </Ui5OverflowToolbar>
        </slot>
      </template>
    </component>
  </slot>
  <Ui5ObjectActionParameters
    v-if="parameterRequest"
    :action="parameterRequest.action"
    :context="parameterRequest.context"
    :defaults="parameterRequest.defaults"
    :get-visible-parameters="parameterRequest.getVisibleParameters"
    @confirm="finishParameters"
    @cancel="finishParameters(null)"
  />
</template>

<style scoped>
.ui5-fiori-object-page__header-sections {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sapContent_Space_M, 1rem);
  width: 100%;
}
.ui5-fiori-object-page__header-sections > * {
  flex: 1 1 17rem;
  min-width: 0;
}

.ui5-fiori-object-page__subsection + .ui5-fiori-object-page__subsection {
  margin-block-start: 1rem;
}
.sapUxAPObjectPageSubSectionHeaderTitle {
  margin-block: 0 0.5rem;
  color: var(--sapGroup_TitleTextColor);
  font-family: var(--sapFontHeaderFamily, inherit);
  font-size: var(--sapFontHeader4Size, 1.125rem);
}
</style>
