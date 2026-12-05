<script setup lang="ts">
import type { Ui5ItemValidationInfo, Ui5UploadItem, Ui5UploadSetwithTableUploadCompletedEvent } from '@ui5-vue/components/ui5UploadSetwithTable'
import Ui5ActionsPlaceholder from '@ui5-vue/components/Ui5ActionsPlaceholder.vue'
import Ui5Button from '@ui5-vue/components/Ui5Button.vue'
import Ui5OverflowToolbar from '@ui5-vue/components/Ui5OverflowToolbar.vue'
import Ui5ResponsiveTable from '@ui5-vue/components/Ui5ResponsiveTable.vue'
import Ui5Title from '@ui5-vue/components/Ui5Title.vue'
import Ui5ToolbarSpacer from '@ui5-vue/components/Ui5ToolbarSpacer.vue'
import Ui5UploadSetwithTable from '@ui5-vue/components/Ui5UploadSetwithTable.vue'
import { onBeforeUnmount, shallowRef, useId, useTemplateRef } from 'vue'
import { createUploadTableSampleTransport } from './uploadTableSampleTransport'

const id = useId()
const plugin = useTemplateRef('plugin')
const { uploader, dispose } = createUploadTableSampleTransport()
onBeforeUnmount(dispose)

interface Transfer {
  item: Ui5UploadItem
  state: 'Uploading' | 'Failed' | 'Cancelled' | 'Complete'
  progress: number
}
const transfers = shallowRef<Record<string, Transfer>>({})
const issue = shallowRef('')
const activity = shallowRef('')
const columns = [
  { key: 'fileName', header: 'File' },
  { key: 'progress', header: 'Progress' },
  { key: 'state', header: 'Status' },
  { key: 'actions', header: 'Actions' },
]
function setTransfer(item: Ui5UploadItem, state: Transfer['state'], progress = 0) {
  transfers.value = { ...transfers.value, [item.id]: { item, state, progress } }
}
function validate({ oItem }: Ui5ItemValidationInfo) {
  const name = oItem.fileName ?? ''
  if (!name.toLowerCase().endsWith('.pdf')) {
    issue.value = `${name}: choose a PDF file.`
    return Promise.reject(oItem)
  }
  if (Object.values(transfers.value).some(transfer => transfer.item.fileName === name)) {
    issue.value = `${name}: a transfer already exists for this file.`
    return Promise.reject(oItem)
  }
  issue.value = ''
  return Promise.resolve(oItem)
}
function progress({ item, loaded, total }: { item: Ui5UploadItem, loaded: number, total: number }) {
  setTransfer(item, 'Uploading', total ? Math.round(100 * loaded / total) : 0)
}
function completed({ item, status }: Ui5UploadSetwithTableUploadCompletedEvent) {
  if (status >= 200 && status < 300) {
    setTransfer(item, 'Complete', 100)
    activity.value = `${item.fileName} uploaded.`
  }
  else {
    setTransfer(item, 'Failed')
    activity.value = `${item.fileName} failed (HTTP ${status}). Retry the transfer.`
  }
}
function cancel(transfer: Transfer) {
  plugin.value?.terminateUpload(transfer.item)
}
function cancelled({ item }: { item: Ui5UploadItem }) {
  setTransfer(item, 'Cancelled')
  activity.value = `${item.fileName} cancelled.`
}
function retry(transfer: Transfer) {
  setTransfer(transfer.item, 'Uploading')
  uploader.uploadItem(transfer.item)
}
function remove(transfer: Transfer) {
  const { [transfer.item.id]: _removed, ...remaining } = transfers.value
  transfers.value = remaining
  activity.value = `${transfer.item.fileName} deleted.`
}
</script>

<template>
  <Ui5UploadSetwithTable
    ref="plugin"
    v-slot="{ noData, dropTarget }"
    :uploader="uploader"
    :item-validation-handler="validate"
    :row-configuration="{ fileNamePath: 'fileName' }"
    multiple
    @before-upload-starts="setTransfer($event.item, 'Uploading')"
    @upload-progress="progress"
    @upload-completed="completed"
    @upload-terminated="cancelled"
  >
    <Ui5ResponsiveTable
      v-bind="dropTarget"
      :rows="Object.values(transfers).map(({ item, ...transfer }) => ({ id: item.id, fileName: item.fileName, ...transfer }))"
      :columns="columns"
      :aria-labelled-by="[`${id}-title`]"
    >
      <template #headerToolbar>
        <Ui5OverflowToolbar>
          <Ui5Title :id="`${id}-title`" text="Transfer documents" />
          <Ui5ToolbarSpacer />
          <Ui5ActionsPlaceholder placeholder-for="UploadButtonPlaceholder" />
        </Ui5OverflowToolbar>
      </template>
      <template #noData>
        <component :is="noData" />
      </template>
      <template #cell="{ column, row, value }">
        <template v-if="column.key === 'actions'">
          <template v-if="transfers[String(row.id)]">
            <Ui5Button v-if="row.state === 'Uploading'" text="Cancel" @press="cancel(transfers[String(row.id)]!)" />
            <Ui5Button v-if="row.state === 'Failed' || row.state === 'Cancelled'" text="Retry" @press="retry(transfers[String(row.id)]!)" />
            <Ui5Button v-if="row.state !== 'Uploading'" text="Delete" @press="remove(transfers[String(row.id)]!)" />
          </template>
        </template>
        <template v-else-if="column.key === 'progress'">
          {{ value }}%
        </template>
        <template v-else>
          {{ value }}
        </template>
      </template>
    </Ui5ResponsiveTable>
    <p v-if="issue" role="alert">
      {{ issue }}
    </p>
    <p role="status">
      {{ activity }}
    </p>
  </Ui5UploadSetwithTable>
</template>
