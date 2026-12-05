<script setup lang="ts">
import type { SampleOrder } from './odataConflictSample'
import Ui5Button from '@ui5-vue/components/Ui5Button.vue'
import Ui5Input from '@ui5-vue/components/Ui5Input.vue'
import { ODataRequestError } from '@ui5-vue/odata/model'
import { onMounted, shallowRef } from 'vue'
import { createODataConflictSample, orderPath } from './odataConflictSample'

const model = createODataConflictSample()
const baseline = shallowRef<SampleOrder>()
const draftNote = shallowRef('')
const conflict = shallowRef(false)
const pending = shallowRef(false)
const status = shallowRef('')
const error = shallowRef('')

async function perform(action: () => Promise<void>) {
  pending.value = true
  error.value = ''
  try {
    await action()
  }
  catch (cause) {
    if (cause instanceof ODataRequestError && cause.status === 412) {
      conflict.value = true
      status.value = '412 Precondition Failed. Your note is still in the editor. Refresh the server version before retrying.'
    }
    else {
      error.value = cause instanceof Error ? cause.message : String(cause)
    }
  }
  finally {
    pending.value = false
  }
}

onMounted(() => perform(async () => {
  baseline.value = await model.read<SampleOrder>(orderPath)
  draftNote.value = baseline.value.Note
}))

function saveInSecondEditor() {
  return perform(async () => {
    const current = await model.read<SampleOrder>(orderPath)
    await model.update<SampleOrder>(orderPath, { Priority: 'Expedited' }, { etag: current['@odata.etag'], groupId: '$direct' })
    status.value = 'The second editor saved priority Expedited.'
  })
}

function refresh() {
  return perform(async () => {
    baseline.value = await model.read<SampleOrder>(orderPath)
    conflict.value = false
    status.value = 'Server version refreshed. Review the new priority and save your note again.'
  })
}

function saveNote() {
  const current = baseline.value
  if (!current)
    return
  return perform(async () => {
    await model.update<SampleOrder>(orderPath, { Note: draftNote.value }, { etag: current['@odata.etag'], groupId: '$direct' })
    baseline.value = await model.read<SampleOrder>(orderPath)
    status.value = 'Your note was saved. The priority from the second editor was preserved.'
  })
}
</script>

<template>
  <section class="conflict-sample">
    <h2>Order 1</h2>
    <p v-if="baseline">
      Server priority: {{ baseline.Priority }}. Version: {{ baseline['@odata.etag'] }}.
    </p>
    <Ui5Input v-model:value="draftNote" aria-label="Order note" :enabled="!!baseline && !pending" />
    <div class="sample-actions">
      <Ui5Button text="Save in second editor" :enabled="!!baseline && !pending" @press="saveInSecondEditor" />
      <Ui5Button text="Save my note" :enabled="!!baseline && !pending && !conflict" @press="saveNote" />
      <Ui5Button v-if="conflict" text="Refresh server version" :enabled="!pending" @press="refresh" />
    </div>
    <p role="status">
      {{ status }}
    </p>
    <p v-if="error" role="alert">
      {{ error }}
    </p>
  </section>
</template>

<style scoped>
.conflict-sample {
  max-width: 38rem;
}
.sample-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
