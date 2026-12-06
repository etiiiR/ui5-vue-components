<script setup lang="ts">
import type { Ui5ChangeReviewProps, Ui5ChangeReviewResult, Ui5ReviewChange, Ui5ReviewDecision, Ui5ReviewDecisions } from './ui5ChangeReview'
import { computed, ref, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'

const props = withDefaults(defineProps<Ui5ChangeReviewProps>(), {
  title: 'Review changes',
  requireAllDecisions: true,
})
const emit = defineEmits<{ apply: [result: Ui5ChangeReviewResult], cancel: [] }>()
defineSlots<{ value?: (props: { change: Ui5ReviewChange, value: unknown, side: 'before' | 'after' }) => unknown }>()
const decisions = defineModel<Ui5ReviewDecisions>('decisions', { default: () => ({}) })
const titleId = useId()
const onlyPending = ref(false)

function decisionOf(id: string) {
  return Object.hasOwn(decisions.value, id) ? decisions.value[id] : undefined
}

const result = computed<Ui5ChangeReviewResult>(() => {
  const summary: Ui5ChangeReviewResult = { accepted: [], rejected: [], pending: [] }
  for (const change of props.changes) {
    const decision = decisionOf(change.id)
    if (decision === 'accept')
      summary.accepted.push(change)
    else if (decision === 'reject')
      summary.rejected.push(change)
    else
      summary.pending.push(change)
  }
  return summary
})
const reviewedCount = computed(() => result.value.accepted.length + result.value.rejected.length)
const canApply = computed(() => !props.disabled && reviewedCount.value > 0 && (!props.requireAllDecisions || !result.value.pending.length))
const groups = computed(() => {
  const byGroup = new Map<string, Ui5ReviewChange[]>()
  for (const change of onlyPending.value ? result.value.pending : props.changes) {
    const key = change.group ?? ''
    const group = byGroup.get(key) ?? []
    group.push(change)
    byGroup.set(key, group)
  }
  return [...byGroup]
})

watch(() => props.changes.map(({ id, before, after }) => ({ id, before, after })), (current, previous) => {
  const previousById = new Map(previous.map(change => [change.id, change]))
  const retained = current.flatMap(({ id, before, after }) => {
    const prior = previousById.get(id)
    const decision = decisionOf(id)
    return prior && Object.is(prior.before, before) && Object.is(prior.after, after) && decision ? [[id, decision] as const] : []
  })
  if (retained.length !== Object.keys(decisions.value).length)
    decisions.value = Object.fromEntries(retained)
})

function decide(id: string, decision: Ui5ReviewDecision) {
  if (props.disabled)
    return
  const next = { ...decisions.value, [id]: decision }
  if (decisionOf(id) === decision)
    delete next[id]
  decisions.value = next
}

function decideAll(decision: Ui5ReviewDecision) {
  if (!props.disabled)
    decisions.value = Object.fromEntries(props.changes.map(change => [change.id, decision]))
}

function format(value: unknown, change: Ui5ReviewChange): string {
  if (props.formatValue)
    return props.formatValue(value, change)
  if (value === null || value === undefined || value === '')
    return '—'
  if (value instanceof Date)
    return Number.isNaN(value.valueOf()) ? String(value) : value.toLocaleString()
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value, null, 2) ?? String(value)
    }
    catch {
      return String(value)
    }
  }
  return String(value)
}
</script>

<template>
  <section class="ui5-change-review" :aria-labelledby="titleId">
    <header class="ui5-change-review__header">
      <div>
        <h2 :id="titleId">
          {{ title }}
        </h2>
        <span role="status">{{ reviewedCount }} of {{ changes.length }} reviewed</span>
      </div>
      <div class="ui5-change-review__actions">
        <label><input v-model="onlyPending" type="checkbox"> Pending only</label>
        <Ui5Button text="Accept all" type="Transparent" :enabled="!disabled && changes.length > 0" @press="decideAll('accept')" />
        <Ui5Button text="Reject all" type="Transparent" :enabled="!disabled && changes.length > 0" @press="decideAll('reject')" />
      </div>
    </header>
    <div v-if="groups.length" class="ui5-change-review__body">
      <table>
        <thead>
          <tr>
            <th scope="col">
              Field
            </th><th scope="col">
              Current
            </th><th scope="col">
              Proposed
            </th><th scope="col">
              Decision
            </th>
          </tr>
        </thead>
        <tbody v-for="[group, entries] in groups" :key="group">
          <tr v-if="group" class="ui5-change-review__group">
            <th colspan="4" scope="rowgroup">
              {{ group }}
            </th>
          </tr>
          <tr v-for="change in entries" :key="change.id">
            <th scope="row">
              {{ change.label }}
              <small v-if="change.description">{{ change.description }}</small>
            </th>
            <td><span class="ui5-change-review__value"><slot name="value" :change="change" :value="change.before" side="before">{{ format(change.before, change) }}</slot></span></td>
            <td><span class="ui5-change-review__value"><slot name="value" :change="change" :value="change.after" side="after">{{ format(change.after, change) }}</slot></span></td>
            <td>
              <div class="ui5-change-review__actions">
                <button type="button" :disabled="disabled" class="ui5-change-review__decision" :aria-label="`Accept ${change.label}`" :aria-pressed="decisionOf(change.id) === 'accept'" @click="decide(change.id, 'accept')">
                  Accept
                </button>
                <button type="button" :disabled="disabled" class="ui5-change-review__decision" :aria-label="`Reject ${change.label}`" :aria-pressed="decisionOf(change.id) === 'reject'" @click="decide(change.id, 'reject')">
                  Reject
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="ui5-change-review__empty" role="status">
      {{ onlyPending && changes.length ? 'All changes have been reviewed.' : 'There are no changes to review.' }}
    </p>
    <footer class="ui5-change-review__footer">
      <div class="ui5-change-review__actions">
        <Ui5ObjectStatus :text="`${result.accepted.length} accepted`" state="Success" />
        <Ui5ObjectStatus :text="`${result.rejected.length} rejected`" state="None" />
      </div>
      <div class="ui5-change-review__actions">
        <Ui5Button text="Cancel" type="Transparent" @press="emit('cancel')" />
        <Ui5Button text="Confirm review" type="Emphasized" :enabled="canApply" @press="canApply && emit('apply', result)" />
      </div>
    </footer>
  </section>
</template>

<style scoped>
.ui5-change-review {
  border: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
  border-radius: 0.75rem;
  color: var(--sapTextColor, #131e29);
  background: var(--sapGroup_ContentBackground, #fff);
}
.ui5-change-review__header,
.ui5-change-review__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
}
.ui5-change-review__header h2 {
  margin: 0 0 0.25rem;
  font-size: 1.125rem;
}
.ui5-change-review__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.ui5-change-review__actions label {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}
.ui5-change-review__body {
  overflow: auto;
}
.ui5-change-review table {
  width: 100%;
  border-collapse: collapse;
}
.ui5-change-review th,
.ui5-change-review td {
  min-width: 7rem;
  padding: 0.625rem 0.75rem;
  border-block: 1px solid var(--sapList_BorderColor, #e5e5e5);
  text-align: start;
  vertical-align: middle;
}
.ui5-change-review thead th,
.ui5-change-review__group {
  background: var(--sapList_HeaderBackground, #f5f6f7);
}
.ui5-change-review tbody small {
  display: block;
  font-weight: normal;
  color: var(--sapContent_LabelColor, #556b82);
}
.ui5-change-review__decision {
  min-height: 2rem;
  padding-inline: 0.5rem;
  border: 1px solid var(--sapButton_BorderColor, #89919a);
  border-radius: var(--sapButton_BorderCornerRadius, 0.375rem);
  font: inherit;
  color: var(--sapButton_TextColor, #0057d2);
  background: var(--sapButton_Background, #fff);
  cursor: pointer;
}
.ui5-change-review__decision[aria-pressed='true'] {
  border-color: var(--sapButton_Selected_BorderColor, #0057d2);
  color: var(--sapButton_Selected_TextColor, #0057d2);
  background: var(--sapButton_Selected_Background, #eaeff8);
}
.ui5-change-review__decision:focus-visible {
  outline: 2px solid var(--sapContent_FocusColor, #0057d2);
  outline-offset: 2px;
}
.ui5-change-review__value {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.ui5-change-review__empty {
  padding: 0.75rem 1rem;
}
</style>
