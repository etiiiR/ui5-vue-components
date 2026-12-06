<script setup lang="ts">
import type { Ui5RadialMenuProps, Ui5RadialMenuSelectEvent } from '../../packages/ui5-vue/src/ui5RadialMenu'
import { computed, ref } from 'vue'
import Ui5ObjectStatus from '../../packages/ui5-vue/src/Ui5ObjectStatus.vue'
import Ui5RadialMenu from '../../packages/ui5-vue/src/Ui5RadialMenu.vue'

const props = defineProps<Ui5RadialMenuProps>()
const approved = ref(false)
const lastAction = ref('')
const availableItems = computed(() => props.items.map(item => item.id === 'approve' && approved.value ? { ...item, disabled: true } : item))

function select({ item }: Ui5RadialMenuSelectEvent) {
  if (item.id === 'approve')
    approved.value = true
  lastAction.value = item.label
}
</script>

<template>
  <main class="radial-sample">
    <div class="radial-sample__content">
      <h1>Purchase orders</h1>
      <p class="radial-sample__help">
        Right-click the order, or open Quick actions with the keyboard.
      </p>
      <Ui5RadialMenu v-bind="props" :items="availableItems" @select="select">
        <template #trigger="{ triggerProps, openContextMenu }">
          <article class="radial-sample__order" tabindex="-1" @contextmenu="openContextMenu">
            <header class="radial-sample__header">
              <div>
                <p class="radial-sample__id">
                  PO 4500027810
                </p>
                <h2>Warehouse replenishment</h2>
              </div>
              <button type="button" class="radial-sample__trigger" v-bind="triggerProps">
                Quick actions
              </button>
            </header>
            <dl>
              <div>
                <dt>Supplier</dt>
                <dd>Alpine Supply AG</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>CHF 18,450.00</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <Ui5ObjectStatus :text="approved ? 'Approved' : 'Awaiting approval'" :state="approved ? 'Success' : 'Warning'" />
                </dd>
              </div>
            </dl>
          </article>
        </template>
      </Ui5RadialMenu>
      <p class="radial-sample__status" role="status">
        {{ lastAction ? `Selected ${lastAction}` : '' }}
      </p>
    </div>
  </main>
</template>

<style scoped>
.radial-sample {
  display: grid;
  align-items: center;
  min-height: min(540px, 100vh);
  padding: clamp(1rem, 6vw, 4rem);
  background: var(--sapBackgroundColor, #f5f6f7);
  color: var(--sapTextColor, #18263a);
}

.radial-sample__content {
  width: min(100%, 44rem);
  margin-inline: auto;
}

.radial-sample h1,
.radial-sample h2,
.radial-sample p,
.radial-sample dl,
.radial-sample dd {
  margin: 0;
}

.radial-sample h1 {
  font-size: 1.75rem;
}

.radial-sample h2 {
  margin-block-start: 0.3rem;
  font-size: 1.125rem;
}

.radial-sample .radial-sample__help {
  margin-block: 0.5rem 1.25rem;
  color: var(--sapContent_LabelColor, #536273);
  line-height: 1.4;
}

.radial-sample__order {
  padding: 1.25rem;
  border: 1px solid var(--sapContent_ForegroundBorderColor, #a7b3c0);
  border-radius: var(--sapElement_BorderCornerRadius, 0.75rem);
  background: var(--sapGroup_ContentBackground, #fff);
}

.radial-sample__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-block-end: 1rem;
  border-block-end: 1px solid var(--sapList_BorderColor, #d9d9d9);
}

.radial-sample .radial-sample__id {
  color: var(--sapContent_LabelColor, #536273);
  font-size: 0.875rem;
}

.radial-sample__trigger {
  min-height: 2.125rem;
  padding-inline: 0.875rem;
  border: 1px solid var(--sapButton_BorderColor, #0064d9);
  border-radius: var(--sapButton_BorderCornerRadius, 0.5rem);
  background: var(--sapButton_Background, #fff);
  color: var(--sapButton_TextColor, #0064d9);
  font: inherit;
  cursor: pointer;
}

.radial-sample__trigger:hover {
  background: var(--sapButton_Hover_Background, #eaf3fc);
}

.radial-sample dl {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 2rem;
  padding-block-start: 1rem;
}

.radial-sample dt {
  margin-block-end: 0.25rem;
  color: var(--sapContent_LabelColor, #536273);
  font-size: 0.75rem;
}

.radial-sample .radial-sample__status {
  min-height: 1.375rem;
  margin-block-start: 0.875rem;
  color: var(--sapContent_LabelColor, #536273);
}
</style>
