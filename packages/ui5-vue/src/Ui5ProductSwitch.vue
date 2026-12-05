<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ProductSwitchChangeEvent, Ui5ProductSwitchItemProps, Ui5ProductSwitchProps, Ui5ProductSwitchPublicApi } from './ui5ProductSwitch'
import { computed, onBeforeUnmount, onBeforeUpdate, onMounted, ref, useId, useSlots } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5Avatar from './Ui5Avatar.vue'
import { getUi5FioriFMessage } from './ui5FioriFMessages'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5ProductSwitchColumns, ui5ProductSwitchLayoutFor } from './ui5ProductSwitch'
import Ui5ProductSwitchItem from './Ui5ProductSwitchItem.vue'
import Ui5Text from './Ui5Text.vue'

/** sap.f.ProductSwitch (SAPUI5 1.153): the products in a responsive sap.f.GridContainer with radio-like selection. */
const props = withDefaults(defineProps<Ui5ProductSwitchProps>(), { id: undefined, items: () => [], selectedItem: null })
const emit = defineEmits<{ 'change': [event: Ui5ProductSwitchChangeEvent], 'update:selectedItem': [id: string | null] }>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-product-switch-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const gridRoot = ref<HTMLElement | null>(null)

const slotVersion = ref(0)
onBeforeUpdate(() => slotVersion.value++)
function fromNode(node: VNode, index: number): Ui5ProductSwitchItemProps & { id: string } {
  const p = (node.props ?? {}) as Record<string, unknown>
  const text = (...keys: string[]) => keys.map(k => p[k]).find((v): v is string => typeof v === 'string') ?? null
  return {
    id: text('id') ?? `${controlId.value}-item${index}`,
    src: text('src'),
    imageSrc: text('imageSrc', 'image-src'),
    title: text('title'),
    subTitle: text('subTitle', 'sub-title'),
    targetSrc: text('targetSrc', 'target-src'),
    target: text('target'),
    tooltip: text('tooltip'),
  }
}
const allItems = computed(() => {
  void slotVersion.value
  const own = props.items.map((item, i) => ({ ...item, id: item.id ?? `${controlId.value}-item${i}` }))
  const slotted = ui5SlotChildren(slots.default?.()).filter(n => n.type === Ui5ProductSwitchItem).map((n, i) => fromNode(n, own.length + i))
  return [...own, ...slotted] as (Ui5ProductSwitchItemProps & { id: string })[]
})

const localSelected = ref<string | null>(props.selectedItem)
const selectedId = computed(() => props.selectedItem ?? localSelected.value)

// GridContainer layoutChange: sapFProductSwitch-Popover-CTX unless the smallest size.
const width = ref(typeof window === 'undefined' ? 1024 : window.innerWidth)
const layout = computed(() => ui5ProductSwitchLayoutFor(width.value))
const columns = computed(() => ui5ProductSwitchColumns(allItems.value.length, layout.value))
const smallest = computed(() => layout.value === 'layoutS' || layout.value === 'layoutXS')
const gridStyle = computed(() => smallest.value
  ? { 'gap': '0px', 'grid-template-columns': `repeat(${columns.value}, 100%)`, 'grid-auto-rows': '5rem', 'min-height': '2rem' }
  : { 'gap': '0.5rem', 'grid-template-columns': `repeat(${columns.value}, 11.25rem)`, 'grid-auto-rows': '7rem', 'min-height': '2rem' })

// GridContainer detects its layout from the window width (no containerQuery).
function measure() {
  width.value = window.innerWidth
}
onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
})
onBeforeUnmount(() => window.removeEventListener('resize', measure))

function iconContent(uri: string | null | undefined) {
  return uri ? sapIconRegistry[uri.replace('sap-icon://', '')]?.content : undefined
}
function press(item: Ui5ProductSwitchItemProps & { id: string }) {
  localSelected.value = item.id
  emit('update:selectedItem', item.id)
  emit('change', { itemPressed: item })
}
function onKeydown(event: KeyboardEvent, item: Ui5ProductSwitchItemProps & { id: string }) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    press(item)
  }
}
function focusMove(event: KeyboardEvent) {
  const next = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowDown' ? columns.value : event.key === 'ArrowUp' ? -columns.value : 0
  if (!next)
    return
  const wrappers = [...gridRoot.value!.querySelectorAll<HTMLElement>('.sapFGridContainerItemWrapper')]
  const at = wrappers.findIndex(w => w.contains(event.target as Node))
  wrappers[at + next]?.focus()
  event.preventDefault()
}

defineExpose<Ui5ProductSwitchPublicApi>({ getId: () => controlId.value, getDomRef: () => root.value })
</script>

<template>
  <div :id="controlId" ref="root" role="menu" :aria-label="getUi5FioriFMessage('PRODUCTSWITCH_CONTAINER_LABEL')">
    <div
      :id="`${controlId}-container`" class="sapFGridContainer" :class="[`sapFGridContainer${layout.replace('layout', 'Layout')}`, { 'sapFProductSwitch-Popover-CTX': !smallest }]"
      tabindex="0"
    >
      <div :id="`${controlId}-container-before`" tabindex="0" role="none" class="sapFGridContainerDummyArea" />
      <div
        :id="`${controlId}-container-listUl`" ref="gridRoot" role="list" aria-roledescription="Item List" class="sapFGridContainerListUl"
        :style="gridStyle" @keydown="focusMove"
      >
        <div
          v-for="(item, index) in allItems" :id="`${controlId}-container-item-${item.id}`" :key="item.id" :tabindex="index === 0 ? 0 : -1" role="listitem"
          class="sapFGCFocusable sapFGridContainerItemWrapper" style="grid-area: span 1 / span 1;"
        >
          <div
            :id="item.id" role="menuitemradio" :aria-setsize="allItems.length" :aria-posinset="index + 1" :aria-checked="selectedId === item.id ? 'true' : 'false'"
            class="sapFPSItemContainer" :class="{ sapFPSItemSelected: selectedId === item.id }" :title="item.tooltip || undefined"
            @click="press(item)" @keydown="onKeydown($event, item)"
          >
            <span class="sapFPSItemIconPlaceholder sapUiTinyMarginBottom">
              <Ui5Avatar v-if="item.imageSrc" display-shape="Square" :src="item.imageSrc" image-fit-type="Contain" background-color="Transparent" />
              <span
                v-else-if="item.src" role="presentation" aria-hidden="true" :aria-label="item.src.replace('sap-icon://', '')"
                :data-sap-ui-icon-content="iconContent(item.src)" class="sapUiIcon sapUiIconMirrorInRTL" style="font-family: SAP-icons;"
              />
            </span>
            <div class="sapFPSItemTextSection">
              <Ui5Text v-if="item.title" class="sapFPSItemMainTitle sapFPSItemTitle" :text="item.title" :max-lines="item.subTitle ? 1 : 2" text-align="Initial" />
              <div v-if="item.subTitle" class="sapFPSItemSubTitle sapFPSItemTitle">
                {{ item.subTitle }}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div :id="`${controlId}-container-after`" tabindex="0" role="none" class="sapFGridContainerDummyArea" />
    </div>
  </div>
</template>
