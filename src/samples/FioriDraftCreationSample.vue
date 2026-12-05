<script setup lang="ts">
import type { Ui5FioriColumn, Ui5FioriColumnLayout } from '@ui5-vue/components/ui5FioriFloorplans'
import type { ODataDraftEditor } from '@ui5-vue/odata/draftEditor'
import type { ODataContext } from '@ui5-vue/odata/model'
import Ui5Button from '@ui5-vue/components/Ui5Button.vue'
import Ui5FioriFlexibleLayout from '@ui5-vue/components/Ui5FioriFlexibleLayout.vue'
import Ui5FioriListReport from '@ui5-vue/components/Ui5FioriListReport.vue'
import Ui5FioriObjectPage from '@ui5-vue/components/Ui5FioriObjectPage.vue'
import Ui5MessageStrip from '@ui5-vue/components/Ui5MessageStrip.vue'
import { useODataDraftEditor } from '@ui5-vue/odata/draftEditor'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { effectScope, shallowRef, useTemplateRef, watch } from 'vue'

const model = createODataV4Model({
  serviceUrl: '/__sap_cap_draft/metadata-drafts/',
  headers: { Authorization: `Basic ${btoa('alice:')}` },
})
const metadata = { version: 4, model, path: '/Kategorien' } as const
const createDraft = {
  mode: 'post',
  entitySet: 'Kategorien',
  fields: [{ name: 'Bezeichnung', label: 'Category name', required: true }],
} as const
const layout = shallowRef<Ui5FioriColumnLayout>('OneColumn')
const column = shallowRef<Ui5FioriColumn>()
const selected = shallowRef<ODataContext>()
const editor = shallowRef<ODataDraftEditor>()
const list = useTemplateRef('list')
const error = shallowRef('')

watch(selected, (context, _, onCleanup) => {
  editor.value = undefined
  if (context) {
    const scope = effectScope()
    onCleanup(() => scope.stop())
    editor.value = scope.run(() => useODataDraftEditor(model, context, 'Kategorien', { discardMethod: 'DELETE', updateGroupId: 'categoryDraft' }))
  }
})

function open(context: ODataContext) {
  selected.value = model.createContext(context.getPath(), context.getObject())
  layout.value = 'TwoColumnsMidExpanded'
  column.value = 'mid'
}

function close() {
  selected.value = undefined
  layout.value = 'OneColumn'
  column.value = 'begin'
}

function report(cause: unknown) {
  error.value = cause instanceof Error ? cause.message : String(cause)
}

function refresh() {
  void list.value?.refresh().catch(report)
}

function discard() {
  close()
  refresh()
}
</script>

<template>
  <div style="height: calc(100vh - 2rem); min-height: 30rem;">
    <Ui5MessageStrip v-if="error" :text="error" type="Error" show-icon />
    <Ui5FioriFlexibleLayout v-model:layout="layout" v-model:column="column">
      <template #begin>
        <Ui5FioriListReport
          ref="list"
          title="Draft categories"
          :metadata="metadata"
          :model="model"
          :table="{ renderer: 'responsive', rowKey: 'KategorieId', navigationProperty: 'Bezeichnung' }"
          :create-draft="createDraft"
          @open="open"
          @draft-created="open"
          @error="report"
        />
      </template>
      <template #mid>
        <Ui5FioriObjectPage v-if="editor" :metadata="metadata" :editor="editor" @activated="refresh" @discarded="discard" @error="report">
          <template #breadcrumbs="{ editing }">
            <Ui5Button v-if="!editing" text="Back to list" type="Transparent" @press="close" />
          </template>
        </Ui5FioriObjectPage>
      </template>
    </Ui5FioriFlexibleLayout>
  </div>
</template>
