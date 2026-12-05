<script setup lang="ts">
import type { Ui5ListBaseItemControl } from '../ui5ListBase'
import type { Ui5SelectionDetailsAction, Ui5SelectionDetailsItem, Ui5SelectionDetailsLine } from '../ui5SelectionDetails'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'
import Ui5Button from '../Ui5Button.vue'
import { getListItemBaseMessage } from '../ui5ListItemBaseApi'
import Ui5OverflowToolbar from '../Ui5OverflowToolbar.vue'
import Ui5ToolbarSpacer from '../Ui5ToolbarSpacer.vue'

/** sap.m.SelectionDetailsListItem (ListItemBase) rendered by SelectionDetailsListItemRenderer for one SelectionDetailsItem. */
const props = defineProps<{ id: string, item: Ui5SelectionDetailsItem }>()
const emit = defineEmits<{
  press: [item: Ui5SelectionDetailsItem]
  actionPress: [action: Ui5SelectionDetailsAction, item: Ui5SelectionDetailsItem]
}>()
const localeLanguage = useUi5LocaleLanguage()
// SelectionDetailsListItem#onBeforeRendering: Navigation when enableNav, otherwise Inactive.
const navigation = computed(() => props.item.enableNav === true)

const svgTags: Record<string, string[]> = {
  svg: ['width', 'height', 'focusable', 'preserveAspectRatio'],
  path: ['d', 'fill', 'transform', 'stroke', 'stroke-width'],
  line: ['x1', 'x2', 'y1', 'y2', 'stroke-width', 'stroke', 'stroke-dasharray', 'stroke-linecap'],
}
// SelectionDetailsListItemRenderer._isValidSvg: only include-listed SVG tags and attributes are rendered.
function isValidSvg(markup: string) {
  try {
    const nodes = [...new DOMParser().parseFromString(markup, 'text/html').body.childNodes]
    const valid = (node: ChildNode): boolean => {
      if (node.nodeType !== Node.ELEMENT_NODE)
        return true
      const element = node as Element
      const allowed = svgTags[element.tagName.toLowerCase()]
      return Boolean(allowed) && [...element.attributes].every(attribute => allowed!.includes(attribute.name)) && [...element.childNodes].every(valid)
    }
    return nodes.length > 0 && nodes.every(valid)
  }
  catch {
    return false
  }
}
// SelectionDetailsItemLine#_getValueToRender
function lineValue(line: Ui5SelectionDetailsLine) {
  if (line.displayValue)
    return line.displayValue
  const value = line.value
  if (typeof value === 'string' || typeof value === 'number')
    return String(value)
  if (value && typeof value === 'object') {
    const { day, time } = value as { day?: string, time?: string }
    return [time, day].filter(Boolean).join(' ')
  }
  return ''
}
let parent: unknown = null
// The ListBase item-control contract (ListItemBase API subset) so the List registers this item like other slotted items.
const control: Ui5ListBaseItemControl = {
  getId: () => props.id,
  getVisible: () => true,
  getParent: () => parent,
  setParent: (value: unknown) => {
    parent = value
    return control
  },
  getSelected: () => false,
  setSelected: () => control,
  getBindingContext: () => undefined,
  getBindingContextPath: () => undefined,
  getEffectiveType: () => navigation.value ? 'Navigation' : 'Inactive',
  isSelectable: () => false,
}
defineExpose(control)
function onPress(event: Event) {
  if (!navigation.value || (event.target instanceof Element && event.target.closest('.sapMSDItemActions')))
    return
  emit('press', props.item)
}
</script>

<template>
  <li
    :id="id"
    class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBFocusable sapMSDItem"
    :class="[`sapMLIBType${navigation ? 'Navigation' : 'Inactive'}`, { sapMLIBActionable: navigation }]"
    role="listitem"
    tabindex="-1"
    @click="onPress"
    @keydown.enter="onPress"
  >
    <div :id="`${id}-content`" class="sapMLIBContent">
      <div class="sapMSDItemLines">
        <!-- Vue API extension: the optional item title (no SelectionDetailsItem counterpart) leads the lines. -->
        <div v-if="item.title" class="sapMSDItemLine sapMSDItemLineBold">
          {{ item.title }}
        </div>
        <div v-for="(line, index) in item.lines ?? []" :key="index" class="sapMSDItemLine">
          <!-- eslint-disable-next-line vue/no-v-html -- include-listed SVG markers only, as in SelectionDetailsListItemRenderer -->
          <div v-if="line.lineMarker && isValidSvg(line.lineMarker)" class="sapMSDItemLineMarkerContainer" v-html="line.lineMarker" />
          <div v-else class="sapMSDItemLineMarkerContainer" />
          <div class="sapMSDItemLineLabel">
            {{ line.label }}
          </div>
          <div class="sapMSDItemLineValue" :class="{ sapMSDItemLineBold: line.unit?.trim() }">
            {{ lineValue(line) }}<span v-if="line.unit?.trim()" class="sapMSDItemLineUnit">&nbsp;{{ line.unit.trim() }}</span>
          </div>
        </div>
      </div>
      <Ui5Button v-if="navigation" :id="`${id}-imgNav`" class="sapMLIBType sapMLIBImgNav" icon="sap-icon://slim-arrow-right" :tooltip="getListItemBaseMessage(localeLanguage, 'LIST_ITEM_NAVIGATION_ICON')" type="Transparent" @press="emit('press', item)" />
    </div>
    <!-- SelectionDetailsListItemRenderer.renderType: the item's OverflowToolbar with Transparent action buttons -->
    <div v-if="item.actions?.length" class="sapMSDItemActions">
      <Ui5OverflowToolbar :id="`${item.id}-action-toolbar`">
        <Ui5ToolbarSpacer />
        <Ui5Button v-for="(action, index) in item.actions" :id="`${item.id}-action-${index}`" :key="action.id" :text="action.text" :icon="action.icon" type="Transparent" :enabled="action.enabled !== false" @press="emit('actionPress', action, item)" />
      </Ui5OverflowToolbar>
    </div>
  </li>
</template>

<style>
/* sap.m library.css `.sapMSDItem{display:block;padding:0}`, restated over the generic ListBase item rules (which load later). */
.sapMLIB.sapMSDItem,
.sapUiSizeCompact .sapMLIB.sapMSDItem {
  display: block;
  min-height: 0;
  padding: 0;
  gap: 0;
}
</style>
