<script setup lang="ts">
import type { ODataDraftEditor } from '@ui5-vue/odata/draftEditor'
import type { ODataContext } from '@ui5-vue/odata/model'
import { formatUi5Message } from '@ui5-vue/core/ui5Messages'
import { computed } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5DraftIndicator from './Ui5DraftIndicator.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'
import { useUi5ODataDraftMessages } from './ui5ODataDraftMessages'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

const props = withDefaults(defineProps<{ editor: ODataDraftEditor, showActions?: boolean }>(), { showActions: true })
const emit = defineEmits<{ discarded: [], activated: [context: ODataContext], error: [error: unknown] }>()
const messages = useUi5ODataDraftMessages()
const state = computed(() => props.editor.session.state.value)
const local = computed(() => props.editor.session.mode === 'local')
const queued = computed(() => local.value ? 0 : props.editor.batch.state.value.queued)
const canSave = computed(() => !props.editor.busy.value && !props.editor.session.saveError.value)
const lockText = computed(() => formatUi5Message(messages.value.draftLockedBy, props.editor.session.lockedBy.value ?? messages.value.anotherUser))

async function run(action: () => Promise<unknown>) {
  try {
    const state = await action()
    if (state === 'discarded')
      emit('discarded')
    const activeContext = props.editor.session.context.value
    if (state === 'active' && activeContext)
      emit('activated', activeContext)
  }
  catch (error) {
    emit('error', error)
  }
}
</script>

<template>
  <slot name="status" :editor="editor" :state="state" :queued="queued">
    <Ui5MessageStrip v-if="state === 'locked'" :text="lockText" type="Warning" show-icon />
    <Ui5MessageStrip v-if="editor.error.value" :text="editor.error.value.message" type="Error" show-icon />
  </slot>
  <slot v-if="showActions" name="actions" :editor="editor" :state="state" :run="run">
    <Ui5OverflowToolbar>
      <Ui5ObjectStatus v-if="state === 'editing' && !local" :text="messages.draft" state="Information" />
      <Ui5ObjectStatus v-if="queued || (local && editor.session.pending.value)" :text="messages.changesPending" state="Information" />
      <Ui5DraftIndicator v-if="state === 'editing' && !local" :state="editor.indicator.value" />
      <Ui5ToolbarSpacer />
      <Ui5Button
        v-if="state === 'idle' || state === 'active' || state === 'locked' || (local && state === 'discarded')"
        :text="state === 'locked' ? messages.retryEdit : messages.edit"
        type="Transparent"
        :enabled="!editor.busy.value"
        @press="run(() => editor.edit())"
      />
      <template v-if="state === 'editing'">
        <Ui5Button v-if="queued" :text="messages.resetChanges" type="Transparent" :enabled="!editor.busy.value" @press="run(editor.batch.reset)" />
        <Ui5Button v-if="queued" :text="messages.saveDraft" type="Transparent" :enabled="canSave" @press="run(editor.submitDraftChanges)" />
        <Ui5Button :text="local ? messages.cancel : messages.discardDraft" type="Transparent" :enabled="!editor.busy.value" @press="run(() => editor.discard())" />
        <Ui5Button :text="messages.save" type="Emphasized" :enabled="canSave" @press="run(() => editor.activate())" />
      </template>
    </Ui5OverflowToolbar>
  </slot>
  <slot :editor="editor" :session="editor.session" :context="editor.session.context.value" :state="state" />
</template>
