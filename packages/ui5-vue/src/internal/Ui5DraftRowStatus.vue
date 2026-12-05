<script setup lang="ts">
import type { ODataDraftRowStatus } from '@ui5-vue/odata/draftStatus'
import type { ODataContext } from '@ui5-vue/odata/model'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { formatUi5Message } from '@ui5-vue/core/ui5Messages'
import { resolveODataDraftRowStatus } from '@ui5-vue/odata/draftStatus'
import { computed, ref, useId } from 'vue'
import { useUi5DraftInfoMessages } from '../ui5DraftInfoMessages'
import { useUi5DraftStatusMessages } from '../ui5DraftStatusMessages'
import Ui5ObjectStatus from '../Ui5ObjectStatus.vue'
import { useUi5ODataDraftMessages } from '../ui5ODataDraftMessages'
import Ui5Popover from '../Ui5Popover.vue'
import Ui5Text from '../Ui5Text.vue'

const props = defineProps<{ context?: ODataContext, status?: ODataDraftRowStatus, inline?: boolean }>()
const status = computed(() => props.status ?? resolveODataDraftRowStatus(props.context))
const messages = useUi5DraftStatusMessages()
const draftMessages = useUi5ODataDraftMessages()
const text = computed(() => {
  if (status.value?.kind === 'locked')
    return status.value.owner ? formatUi5Message(messages.value.lockedBy, status.value.owner) : messages.value.locked
  return status.value?.kind === 'unsaved' ? messages.value.unsaved : draftMessages.value.draft
})
const tooltip = computed(() => status.value?.kind === 'unsaved' && status.value.owner ? formatUi5Message(messages.value.lastChangedBy, status.value.owner) : text.value)
const state = computed(() => status.value?.kind === 'draft' ? 'Information' : 'Warning')
const statusId = `ui5-draft-status-${useId()}`
const infoMessages = useUi5DraftInfoMessages()
const language = useUi5LocaleLanguage()
const open = ref(false)
/** What the draft administrative data of the row knows: who created and last changed the draft, and when. */
const details = computed(() => {
  const read = (path: string) => props.context?.getProperty<unknown>(`DraftAdministrativeData/${path}`)
  const user = (description: string, id: string) => [read(description), read(id)].find((value): value is string => typeof value === 'string' && !!value.trim())
  const time = (path: string) => {
    const value = read(path)
    return typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleString(language.value) : undefined
  }
  return [
    [infoMessages.value.createdBy, user('CreatedByUserDescription', 'CreatedByUser')],
    [infoMessages.value.createdOn, time('CreationDateTime')],
    [infoMessages.value.changedBy, user('LastChangedByUserDescription', 'LastChangedByUser')],
    [infoMessages.value.changedOn, time('LastChangeDateTime')],
    ...status.value?.kind === 'locked' ? [[infoMessages.value.lockedBy, status.value.owner]] : [],
  ].filter((entry): entry is [string, string] => !!entry[1])
})
const icon = computed(() => status.value?.kind === 'locked' ? 'sap-icon://locked' : undefined)
</script>

<template>
  <!-- A click here opens the draft information; it must not reach the row (which would open the allocation). -->
  <div v-if="status" class="ui5-draft-row-status" :class="{ 'ui5-draft-row-status--inline': inline }" @click.stop>
    <slot :status="status" :context="context" :text="text">
      <Ui5ObjectStatus
        :id="statusId"
        active
        :text="text"
        :tooltip="tooltip"
        :state="state"
        :icon="icon"
        @press="open = !open"
      />
      <Ui5Popover v-model:open="open" :open-by="statusId" :title="infoMessages.title" placement="Bottom">
        <div class="ui5-draft-row-status__details">
          <template v-if="details.length">
            <template v-for="[label, value] in details" :key="label">
              <Ui5Text :text="label" class="ui5-draft-row-status__label" />
              <Ui5Text :text="value" />
            </template>
          </template>
          <Ui5Text v-else :text="text" />
        </div>
      </Ui5Popover>
    </slot>
  </div>
</template>

<style scoped>
:global(.sapUiTableCellInner:has(> .ui5-draft-row-status--inline)) {
  display: flex;
  align-items: center;
}

:global(.sapUiTableCellInner:has(> .ui5-draft-row-status--inline) > :is(.sapMLnk, .sapMText)) {
  overflow: hidden;
  text-overflow: ellipsis;
}

.ui5-draft-row-status__details {
  display: grid;
  grid-template-columns: max-content auto;
  gap: 0.25rem 1rem;
  padding: 0.75rem 1rem;
}
.ui5-draft-row-status__label {
  color: var(--sapContent_LabelColor);
}

.ui5-draft-row-status--inline {
  display: inline-flex;
  flex: 0 0 auto;
  margin-inline-start: 0.5rem;
}
</style>
