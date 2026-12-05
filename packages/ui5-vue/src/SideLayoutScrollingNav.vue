<script setup lang="ts">
import type { Ref } from 'vue'
import type { SideLayoutSectionDefinition } from './sideLayoutScrolling'
import type { Ui5IconTabItem, Ui5IconTabSelectEvent } from './ui5IconTabHeader'
import { computed } from 'vue'
import Ui5IconTabHeader from './Ui5IconTabHeader.vue'
import Ui5List from './Ui5List.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'
import Ui5Title from './Ui5Title.vue'

const props = defineProps<{
  sections: readonly SideLayoutSectionDefinition[]
  /**
   * Passed as a ref (not as its value) so a scroll-driven change of the active section only
   * re-renders this navigation and not the whole layout around it.
   */
  activeId: Ref<string | null>
  /** Compact layouts show the sections as a horizontal tab header instead of a list. */
  compact: boolean
  title?: string
  label: string
}>()

const emit = defineEmits<{ navigate: [id: string] }>()

const tabItems = computed<Ui5IconTabItem[]>(() => props.sections.map(section => ({ key: section.id, text: section.title })))
const selectedKey = computed(() => props.activeId.value ?? undefined)

function onTabSelect(event: Ui5IconTabSelectEvent) {
  emit('navigate', event.parameters.key)
}
</script>

<template>
  <nav class="sls-nav" :class="{ 'sls-nav--compact': compact }" :aria-label="label">
    <Ui5IconTabHeader
      v-if="compact"
      :items="tabItems"
      :selected-key="selectedKey"
      mode="Inline"
      background-design="Transparent"
      :aria-texts="{ headerLabel: label }"
      @select="onTabSelect"
    />
    <template v-else>
      <Ui5Title v-if="title" class="sls-nav__title" :text="title" level="H2" title-style="H4" />
      <Ui5List class="sls-nav__list" mode="SingleSelectMaster" show-separators="None" background-design="Transparent" :aria-label="label">
        <template #itemControls>
          <Ui5StandardListItem
            v-for="section in sections"
            :key="section.id"
            class="sls-nav__item"
            :class="{ 'sls-nav__item--subsection': section.level === 'subsection', 'is-active': activeId.value === section.id }"
            type="Active"
            :title="section.title"
            :selected="activeId.value === section.id"
            :data-section-id="section.id"
            @press="emit('navigate', section.id)"
          />
        </template>
      </Ui5List>
    </template>
  </nav>
</template>

<style scoped>
.sls-nav {
  min-width: 0;
}

.sls-nav__title {
  display: block;
  padding: 1.5rem 0 0.75rem 0.5rem;
}

/* The list hangs off a thin guide line, like the sections hang off the page. */
.sls-nav__list {
  margin-inline-start: 0.5rem;
  border-inline-start: 1px solid var(--sapList_BorderColor, #d9d9d9);
}

.sls-nav__item {
  font-weight: 700;
}

/* The bar on the guide line marks the active entry; the list's selection underline would only add a stray line. */
.sls-nav__item.is-active {
  border-bottom-color: transparent;
  box-shadow: inset 3px 0 0 var(--sapSelectedColor, var(--sapBrandColor, #0070f2));
}

.sls-nav--compact {
  padding: 0 0.5rem;
  border-block-end: 1px solid var(--sapList_BorderColor, #d9d9d9);
}
</style>
