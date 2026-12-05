<script setup lang="ts">
import type { SampleOrderLine } from './odataBatchSample'
import Ui5Button from '@ui5-vue/components/Ui5Button.vue'
import Ui5Input from '@ui5-vue/components/Ui5Input.vue'
import Ui5ODataBatchGroup from '@ui5-vue/components/Ui5ODataBatchGroup.vue'
import { useODataBatchGroup } from '@ui5-vue/odata/batchGroup'
import { ODataBatchResetError } from '@ui5-vue/odata/model'
import { onMounted, shallowRef } from 'vue'
import { createODataBatchSample } from './odataBatchSample'

const model = createODataBatchSample()
const quantities = useODataBatchGroup(model, 'quantities')
const notes = useODataBatchGroup(model, 'notes')
const first = shallowRef('8')
const second = shallowRef('0')
const note = shallowRef('Ring the bell')
const rows = shallowRef<SampleOrderLine[]>([])
const quantityStatus = shallowRef('')
const noteStatus = shallowRef('')
const error = shallowRef('')

async function refresh() {
  const result = await model.read<{ value: SampleOrderLine[] }>('/OrderLines')
  rows.value = result.value
}

function describeFailure(cause: unknown) {
  return cause instanceof Error ? cause.message : String(cause)
}

onMounted(() => void refresh().catch(cause => error.value = describeFailure(cause)))

function queueQuantities() {
  quantityStatus.value = 'Two quantity updates queued in one change set.'
  // Attach rejection handlers before submitting. An HTTP 200 batch can contain a failed change set.
  void Promise.allSettled([
    model.update<SampleOrderLine>('/OrderLines(1)', { Quantity: Number(first.value) }, { groupId: quantities.id }),
    model.update<SampleOrderLine>('/OrderLines(2)', { Quantity: Number(second.value) }, { groupId: quantities.id }),
  ]).then(async (outcomes) => {
    const failure = outcomes.find(outcome => outcome.status === 'rejected')
    quantityStatus.value = failure?.reason instanceof ODataBatchResetError
      ? 'Quantity changes reset.'
      : failure
        ? `${describeFailure(failure.reason)} Neither quantity was saved. Correct the input and queue the change set again.`
        : 'Both quantities were saved.'
    await refresh()
  }).catch(cause => error.value = describeFailure(cause))
}

function queueNote() {
  noteStatus.value = 'Note update queued.'
  void model.update<SampleOrderLine>('/OrderLines(1)', { Note: note.value }, { groupId: notes.id }).then(async () => {
    noteStatus.value = 'The note was saved.'
    await refresh()
  }, (cause) => {
    noteStatus.value = cause instanceof ODataBatchResetError ? 'Note change reset.' : describeFailure(cause)
  }).catch(cause => error.value = describeFailure(cause))
}
</script>

<template>
  <section class="batch-sample">
    <h2>Saved order lines</h2>
    <ul>
      <li v-for="row in rows" :key="row.ID">
        Line {{ row.ID }}: quantity {{ row.Quantity }}, {{ row.Note }}
      </li>
    </ul>
    <fieldset>
      <legend>Quantities group</legend>
      <Ui5Input v-model:value="first" aria-label="Line 1 quantity" type="Number" />
      <Ui5Input v-model:value="second" aria-label="Line 2 quantity" type="Number" />
      <Ui5Button text="Queue quantities" :enabled="!quantities.busy.value && !quantities.state.value.queued" @press="queueQuantities" />
      <Ui5ODataBatchGroup :group="quantities" @error="error = describeFailure($event)" />
      <p role="status">
        {{ quantityStatus }}
      </p>
    </fieldset>
    <fieldset>
      <legend>Notes group</legend>
      <Ui5Input v-model:value="note" aria-label="Line 1 delivery note" />
      <Ui5Button text="Queue note" :enabled="!notes.busy.value && !notes.state.value.queued" @press="queueNote" />
      <Ui5ODataBatchGroup :group="notes" @error="error = describeFailure($event)" />
      <p role="status">
        {{ noteStatus }}
      </p>
    </fieldset>
    <p v-if="error" role="alert">
      {{ error }}
    </p>
  </section>
</template>

<style scoped>
.batch-sample {
  max-width: 42rem;
}
</style>
