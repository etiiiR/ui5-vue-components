<script setup lang="ts">
import type { SideLayoutSectionDefinition, SideLayoutSectionLevel } from './sideLayoutScrolling'
import { computed, inject, onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { sideLayoutScrollingKey } from './sideLayoutScrolling'
import Ui5Title from './Ui5Title.vue'

const props = withDefaults(defineProps<{
  /** Unique id: used as the anchor (`#id`) and as the key of the navigation entry. */
  id: string
  title: string
  /** `subsection` entries are indented in the navigation and use a smaller heading. */
  level?: SideLayoutSectionLevel
  visible?: boolean
}>(), {
  level: 'section',
  visible: true,
})

defineSlots<{
  default?: () => unknown
  /** Actions shown on the right of the section heading. */
  actions?: () => unknown
}>()

const element = useTemplateRef<HTMLElement>('element')

const definition = computed<SideLayoutSectionDefinition>(() => ({
  id: props.id,
  title: props.title,
  level: props.level,
  visible: props.visible,
}))

// Outside of a layout the section still renders as a plain titled block.
const layout = inject(sideLayoutScrollingKey, null)
const unregister = layout?.register({ definition, element })
onMounted(() => layout?.notifyElementChange())
onBeforeUnmount(() => unregister?.())
</script>

<template>
  <section
    v-if="visible"
    :id="id"
    ref="element"
    class="sls-section"
    :class="`sls-section--${level}`"
    :aria-label="title"
    tabindex="-1"
  >
    <header class="sls-section__header">
      <Ui5Title
        :text="title"
        :level="level === 'section' ? 'H2' : 'H3'"
        :title-style="level === 'section' ? 'H2' : 'H4'"
        class="sls-section__title"
      />
      <div v-if="$slots.actions" class="sls-section__actions">
        <slot name="actions" />
      </div>
    </header>
    <div class="sls-section__body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.sls-section {
  /* The tracking line used by the scroll spy; keeps anchored sections clear of the top edge. */
  scroll-margin-top: var(--sls-scroll-offset, 1.5rem);
  margin: 0 0 3.5rem;
  outline: none;
}

.sls-section:focus-visible {
  outline: 2px solid var(--sapContent_FocusColor, #0032a5);
  outline-offset: 4px;
}

.sls-section__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.sls-section__title {
  font-weight: 700;
}

.sls-section__actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;
}
</style>
