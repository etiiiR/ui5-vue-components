<script setup lang="ts">
import type { Ui5FioriOverviewCard } from './ui5FioriFloorplans'
import Ui5DynamicPage from './Ui5DynamicPage.vue'
import Ui5DynamicPageHeader from './Ui5DynamicPageHeader.vue'
import Ui5DynamicPageTitle from './Ui5DynamicPageTitle.vue'
import Ui5MacroTable from './Ui5MacroTable.vue'
import Ui5Panel from './Ui5Panel.vue'
import Ui5Title from './Ui5Title.vue'

withDefaults(defineProps<{
  title: string
  cards?: readonly Ui5FioriOverviewCard[]
  pageOptions?: Record<string, unknown>
}>(), { cards: () => [] })
</script>

<template>
  <slot :cards="cards">
    <Ui5DynamicPage :show-footer="!!$slots.footer" v-bind="pageOptions">
      <template #title>
        <slot name="title">
          <Ui5DynamicPageTitle>
            <template #heading>
              <Ui5Title :text="title" level="H1" />
            </template>
            <template v-if="$slots.actions" #actions>
              <slot name="actions" />
            </template>
          </Ui5DynamicPageTitle>
        </slot>
      </template>
      <template v-if="$slots.header || $slots.filters" #header>
        <slot name="header">
          <Ui5DynamicPageHeader>
            <slot name="filters" />
          </Ui5DynamicPageHeader>
        </slot>
      </template>
      <template #default>
        <slot name="beforeCards" />
        <slot name="cards" :cards="cards">
          <div class="ui5-fiori-overview-page__cards">
            <div v-for="card in cards" :key="card.key" :class="`ui5-fiori-overview-page__span-${card.span ?? 1}`">
              <slot :name="`card-${card.key}`" :card="card">
                <slot name="card" :card="card">
                  <Ui5Panel :header-text="card.title">
                    <Ui5MacroTable v-if="card.table" v-bind="card.table" />
                  </Ui5Panel>
                </slot>
              </slot>
            </div>
          </div>
        </slot>
        <slot name="afterCards" />
      </template>
      <template v-if="$slots.footer" #footer>
        <slot name="footer" />
      </template>
    </Ui5DynamicPage>
  </slot>
</template>

<style scoped>
.ui5-fiori-overview-page__cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: 1rem;
  align-items: start;
}
.ui5-fiori-overview-page__cards > div {
  min-width: 0;
}
@media (min-width: 68rem) {
  .ui5-fiori-overview-page__span-2 {
    grid-column: span 2;
  }
}
@media (min-width: 90rem) {
  .ui5-fiori-overview-page__span-3 {
    grid-column: span 3;
  }
}
</style>
