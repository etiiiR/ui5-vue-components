<script setup lang="ts">
import type { ODataBatchGroup } from '@ui5-vue/odata/batchGroup'
import { formatUi5Message } from '@ui5-vue/core/ui5Messages'
import { computed } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'
import { useUi5ODataDraftMessages } from './ui5ODataDraftMessages'
import Ui5Toolbar from './Ui5Toolbar.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

const props = defineProps<{ group: ODataBatchGroup }>()
const emit = defineEmits<{ error: [error: unknown] }>()
const messages = useUi5ODataDraftMessages()
const queued = computed(() => props.group.state.value.queued)
const sending = computed(() => props.group.busy.value || props.group.state.value.inFlight > 0)

function run(action: () => Promise<void>) {
  void action().catch(error => emit('error', error))
}
</script>

<template>
  <slot :group="group" :queued="queued" :sending="sending">
    <Ui5Toolbar design="Transparent">
      <Ui5ObjectStatus
        :text="sending ? messages.submittingChanges : queued ? formatUi5Message(queued === 1 ? messages.pendingChange : messages.pendingChanges, queued) : messages.noPendingChanges"
        :state="group.error.value ? 'Error' : sending ? 'Information' : 'None'"
      />
      <Ui5ToolbarSpacer />
      <Ui5Button :text="messages.resetChanges" type="Transparent" :enabled="!!queued && !sending" @press="run(group.reset)" />
      <Ui5Button :text="messages.submitChanges" type="Emphasized" :enabled="!!queued && !sending" @press="run(group.submit)" />
    </Ui5Toolbar>
  </slot>
</template>
