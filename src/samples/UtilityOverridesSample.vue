<script setup lang="ts">
import { Ui5Button, Ui5Input, Ui5MessageStrip, Ui5NumericContent, Ui5ObjectStatus } from '@ui5-vue/components'
import { computed, ref, useId } from 'vue'

const id = useId()
const savedReference = ref('PO-1042')
const reference = ref(savedReference.value)
const saved = computed(() => reference.value.trim() === savedReference.value)

function saveReference() {
  const nextReference = reference.value.trim()
  if (nextReference) {
    savedReference.value = nextReference
    reference.value = nextReference
  }
}
</script>

<template>
  <main class="box-border min-h-screen bg-[var(--sapBackgroundColor)] p-4 sm:p-8">
    <section
      :aria-labelledby="`${id}-heading`"
      class="mx-auto max-w-3xl border border-$sapContent_ForegroundBorderColor rounded-xl border-solid bg-$sapGroup_ContentBackground p-4 sm:p-6"
    >
      <header class="flex flex-wrap items-center justify-between gap-3">
        <h1 :id="`${id}-heading`" class="m-0 text-xl text-$sapGroup_TitleTextColor font-semibold">
          Purchase order
        </h1>
        <Ui5ObjectStatus
          :text="saved ? 'Saved' : 'Unsaved changes'"
          :state="saved ? 'Success' : 'Warning'"
          class="rounded-full px-3 py-1"
          :class="saved ? 'bg-[var(--sapSuccessBackground)]' : 'bg-[var(--sapWarningBackground)]'"
        />
      </header>

      <div class="grid mt-5 gap-5 sm:grid-cols-[1fr_auto] sm:items-start">
        <div class="min-w-0">
          <label :for="`${id}-reference-inner`" class="mb-1 block text-$sapContent_LabelColor">
            Order reference
          </label>
          <div class="flex flex-wrap items-center gap-2">
            <Ui5Input
              :id="`${id}-reference`"
              v-model:value="reference"
              width="20rem"
              value-live-update
              class="max-w-full !w-56"
              @submit="saveReference"
            />
            <Ui5Button
              text="Save reference"
              type="Emphasized"
              :enabled="!saved && !!reference.trim()"
              class="min-w-32"
              @press="saveReference"
            />
          </div>
        </div>
        <div class="rounded-lg bg-[var(--sapBackgroundColor)] px-3 py-2">
          <span class="block text-sm text-$sapContent_LabelColor">Open items</span>
          <Ui5NumericContent value="12" value-color="Critical" class="!w-24 !p-0" />
        </div>
      </div>

      <Ui5MessageStrip
        :text="`Saved reference: ${savedReference}`"
        type="Information"
        show-icon
        class="mt-4 !rounded-lg"
      />
    </section>
  </main>
</template>
