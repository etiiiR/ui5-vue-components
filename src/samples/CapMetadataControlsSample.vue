<script setup lang="ts">
import type { ODataDraftMode } from '@ui5-vue/odata/draft'
import type { ODataDraftEditor } from '@ui5-vue/odata/draftEditor'
import type { ODataContext, ODataListBinding } from '@ui5-vue/odata/model'
import Ui5Button from '@ui5-vue/components/Ui5Button.vue'
import Ui5DraftIndicator from '@ui5-vue/components/Ui5DraftIndicator.vue'
import Ui5FioriObjectPage from '@ui5-vue/components/Ui5FioriObjectPage.vue'
import Ui5Label from '@ui5-vue/components/Ui5Label.vue'
import Ui5MacroTable from '@ui5-vue/components/Ui5MacroTable.vue'
import Ui5MessageStrip from '@ui5-vue/components/Ui5MessageStrip.vue'
import Ui5MetadataForm from '@ui5-vue/components/Ui5MetadataForm.vue'
import Ui5ODataDraft from '@ui5-vue/components/Ui5ODataDraft.vue'
import Ui5OverflowToolbar from '@ui5-vue/components/Ui5OverflowToolbar.vue'
import Ui5Select from '@ui5-vue/components/Ui5Select.vue'
import Ui5Title from '@ui5-vue/components/Ui5Title.vue'
import Ui5ToolbarSpacer from '@ui5-vue/components/Ui5ToolbarSpacer.vue'
import { useODataDraftEditor } from '@ui5-vue/odata/draftEditor'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { computed, effectScope, ref, shallowRef, useId, watch } from 'vue'

const props = withDefaults(defineProps<{ renderer?: 'grid' | 'responsive' | 'form' | 'object' }>(), { renderer: 'grid' })
const userId = useId()
const modeId = useId()
const mode = ref<ODataDraftMode>('draft')
const modes = [
  { key: 'draft', text: 'Server draft' },
  { key: 'local', text: 'Local changes' },
  { key: 'collaborative', text: 'Collaborative draft' },
]
const local = computed(() => mode.value === 'local')
const collaborative = computed(() => mode.value === 'collaborative')
type SharedDraftAccess = 'owner' | 'guest' | ''
const sharedAccess = ref<SharedDraftAccess>('')
const user = ref('alice')
const identities = [{ key: 'alice', text: 'Alice' }, { key: 'bob', text: 'Bob' }]
const otherUser = computed(() => user.value === 'alice' ? identities[1]! : identities[0]!)
const revision = ref(0)
const error = ref('')
const loading = ref(true)
const demo = shallowRef<{ editor: ODataDraftEditor, context: ODataContext, model: ReturnType<typeof createODataV4Model> }>()
const activePath = '/Kategorien(KategorieId=5a1e0000-0000-4000-8000-000000000002,IsActiveEntity=true)'
const editor = computed(() => demo.value?.editor)
const draft = computed(() => editor.value?.session)
const state = computed(() => draft.value?.state.value)
const busy = computed(() => loading.value || editor.value?.busy.value)
const queued = computed(() => editor.value?.batch.state.value.queued)
const metadata = computed(() => demo.value && { version: 4, model: demo.value.model, path: '/Aktionszeilen' } as const)
const objectMetadata = computed(() => demo.value && { version: 4, model: demo.value.model, path: '/Kategorien' } as const)
const linesPath = computed(() => `/${(draft.value?.context.value?.getPath() ?? activePath).replace(/^\/+/, '')}/_Aktionszeilen`)
const formBinding = shallowRef<ODataListBinding>()
const formContext = computed(() => formBinding.value?.getAllCurrentContexts()[0])

function reportError(cause: unknown) {
  error.value = cause instanceof Error ? cause.message : String(cause)
}

watch([user, revision, mode], async ([name, , editMode], _, onCleanup) => {
  const controller = new AbortController()
  const scope = effectScope()
  onCleanup(() => {
    controller.abort()
    scope.stop()
  })
  demo.value = undefined
  sharedAccess.value = ''
  error.value = ''
  loading.value = true
  const model = createODataV4Model({
    serviceUrl: '/__sap_cap_draft/metadata-drafts/',
    headers: {
      Authorization: `Basic ${btoa(`${name}:`)}`,
      ...(editMode === 'collaborative' ? { 'X-Demo-Collaboration': 'true' } : {}),
    },
    groupId: '$direct',
    updateGroupId: '$direct',
  })
  try {
    const active = await model.read<Record<string, unknown>>(activePath, { $expand: 'DraftAdministrativeData' }, { signal: controller.signal })
    const admin = active.DraftAdministrativeData as { DraftIsProcessedByMe?: boolean } | null
    const access = editMode === 'collaborative' && active.HasDraftEntity === true
      ? (await model.executeFunction<{ value: SharedDraftAccess }>(
          `${activePath}/MetadataDraftService.SharedDraftAccess()`,
          undefined,
          { signal: controller.signal, groupId: '$direct' },
        ))?.value ?? ''
      : ''
    const resume = editMode !== 'local' && active.HasDraftEntity === true
      && (admin?.DraftIsProcessedByMe === true || access === 'guest')
    const path = resume ? activePath.replace('IsActiveEntity=true', 'IsActiveEntity=false') : activePath
    const entity = resume ? await model.read<Record<string, unknown>>(path, undefined, { signal: controller.signal }) : active
    if (!controller.signal.aborted) {
      sharedAccess.value = access
      const context = model.createContext(path, entity)
      const editor = scope.run(() => useODataDraftEditor(model, context, 'Kategorien', {
        mode: editMode,
        localStorageScope: name,
        localLock: {
          acquireAction: 'MetadataDraftService.AcquireEditLock',
          releaseAction: 'MetadataDraftService.ReleaseEditLock',
        },
        discardMethod: 'DELETE',
        updateGroupId: editMode === 'collaborative' ? '$direct' : 'planningDraft',
      }))
      if (editor)
        demo.value = { context, editor, model }
    }
  }
  catch (cause) {
    if (!controller.signal.aborted)
      reportError(cause)
  }
  finally {
    if (!controller.signal.aborted)
      loading.value = false
  }
}, { immediate: true })

watch(() => [props.renderer, demo.value?.model, linesPath.value] as const, ([renderer, model, path], _, onCleanup) => {
  formBinding.value = undefined
  if (renderer !== 'form' || !model)
    return
  const binding = model.bindList(path, { pageSize: 1 })
  formBinding.value = binding
  onCleanup(() => binding.destroy())
  void binding.requestContexts(0, 1).catch((cause) => {
    if (formBinding.value === binding)
      reportError(cause)
  })
}, { immediate: true })

async function run(action: () => Promise<unknown>) {
  if (busy.value)
    return
  loading.value = true
  error.value = ''
  try {
    await action()
  }
  catch (cause) {
    reportError(cause)
  }
  finally {
    loading.value = false
  }
}

function edit() {
  const current = demo.value
  if (current) {
    void run(async () => {
      current.context.object.value = await current.model.read(activePath, { $expand: 'DraftAdministrativeData' })
      await current.editor.edit()
    })
  }
}

function selectMode(value: string) {
  mode.value = value === 'local' || value === 'collaborative' ? value : 'draft'
}

async function invite() {
  const share = editor.value?.share
  if (!share)
    return
  if (await share({ Users: [{ UserID: otherUser.value.key, UserAccessRole: 'O' }] }) === 'editing')
    sharedAccess.value = 'owner'
}

function afterSave() {
  if (collaborative.value)
    revision.value++
}

async function save() {
  if (await editor.value?.activate() === 'active')
    afterSave()
}

async function discard() {
  if (await editor.value?.discard() === 'discarded')
    revision.value++
}
</script>

<template>
  <div class="sapUiContentPadding">
    <Ui5OverflowToolbar>
      <Ui5Label :label-for="userId" text="Demo user" />
      <Ui5Select :id="userId" v-model="user" :items="identities" :enabled="!busy" />
      <Ui5Label :label-for="modeId" text="Editing mode" />
      <Ui5Select
        :id="modeId"
        :model-value="mode"
        :items="modes"
        :enabled="!busy && (local || state !== 'editing')"
        @update:model-value="selectMode"
      />
      <Ui5Button
        v-if="collaborative && state === 'editing' && !sharedAccess"
        :text="`Invite ${otherUser.text}`"
        :enabled="!busy"
        @press="run(invite)"
      />
      <Ui5Button v-if="collaborative" text="Refresh shared draft" :enabled="!busy" @press="revision++" />
    </Ui5OverflowToolbar>
    <Ui5MessageStrip v-if="error" :text="error" type="Error" show-icon />
    <Ui5MessageStrip
      v-if="collaborative && state === 'editing' && sharedAccess"
      :text="sharedAccess === 'owner' ? `Shared with ${otherUser.text}.` : `${otherUser.text} invited you to edit this draft.`"
      type="Information"
      show-icon
    />

    <Ui5FioriObjectPage
      v-if="renderer === 'object' && editor && objectMetadata"
      :metadata="objectMetadata"
      :editor="editor"
      @error="reportError"
      @discarded="revision++"
      @activated="afterSave"
    >
      <template v-if="collaborative && sharedAccess === 'guest'" #draftActions="{ draft: actions }">
        <Ui5Button text="Close shared draft" type="Transparent" :enabled="!busy" @press="mode = 'draft'" />
        <Ui5Button :text="actions.labels.activate" type="Emphasized" :enabled="actions.canRun('activate')" @press="actions.run('activate')" />
      </template>
    </Ui5FioriObjectPage>
    <template v-else-if="demo && editor && draft && metadata">
      <Ui5ODataDraft :editor="editor" :show-actions="false" />
      <Ui5MessageStrip v-if="state === 'editing' && !local" text="Editing draft." type="Information" show-icon />
      <Ui5OverflowToolbar v-if="renderer === 'form'">
        <Ui5Title text="Aktionszeilen" />
        <Ui5ToolbarSpacer />
        <Ui5Button v-if="state !== 'editing'" :text="state === 'locked' ? 'Retry edit' : 'Edit'" type="Transparent" :enabled="!busy" @press="edit" />
        <template v-else>
          <Ui5Button v-if="!collaborative || sharedAccess !== 'guest'" :text="local ? 'Cancel' : 'Discard Draft'" type="Transparent" :enabled="!busy" @press="run(discard)" />
          <Ui5Button v-else text="Close shared draft" type="Transparent" :enabled="!busy" @press="mode = 'draft'" />
          <Ui5Button text="Save" type="Emphasized" :enabled="!busy && !draft.saveError.value" @press="run(save)" />
        </template>
      </Ui5OverflowToolbar>
      <Ui5MetadataForm
        v-if="renderer === 'form' && formContext"
        :metadata="metadata"
        :context="formContext"
        :draft="draft"
        :display="state !== 'editing'"
        @error="reportError"
      />
      <Ui5MacroTable
        v-if="renderer === 'grid' || renderer === 'responsive'"
        :renderer="renderer"
        :model="demo.model"
        :metadata="metadata"
        :path="linesPath"
        row-key="ZeileId"
        title="Aktionszeilen"
        :page-size="5"
        :draft="draft"
        :editable="field => state === 'editing' && field.path === 'Bezeichnung'"
        @error="reportError"
      >
        <template #actions>
          <Ui5Button v-if="state !== 'editing'" :text="state === 'locked' ? 'Retry edit' : 'Edit'" type="Transparent" :enabled="!busy" @press="edit" />
          <template v-else>
            <Ui5DraftIndicator v-if="!local" :state="editor.indicator.value" />
            <Ui5Button v-if="queued" text="Reset changes" type="Transparent" :enabled="!busy" @press="run(editor.batch.reset)" />
            <Ui5Button v-if="queued" text="Save draft" type="Transparent" :enabled="!busy" @press="run(editor.submitDraftChanges)" />
            <Ui5Button v-if="!collaborative || sharedAccess !== 'guest'" :text="local ? 'Cancel' : 'Discard Draft'" type="Transparent" :enabled="!busy" @press="run(discard)" />
            <Ui5Button v-else text="Close shared draft" type="Transparent" :enabled="!busy" @press="mode = 'draft'" />
            <Ui5Button text="Save" type="Emphasized" :enabled="!busy && !draft.saveError.value" @press="run(save)" />
          </template>
        </template>
      </Ui5MacroTable>
    </template>
  </div>
</template>
