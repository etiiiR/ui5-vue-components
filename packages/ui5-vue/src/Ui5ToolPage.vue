<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ToolPageBackgroundDesign } from './ui5ToolPage'
import { computed, onBeforeUnmount, onMounted, provide, ref, useId, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { isUi5PhoneDevice } from './ui5Device'
import { ui5ToolPageKey, ui5ToolPageMediaRange } from './ui5ToolPage'

/**
 * sap.tnt.ToolPage (SAPUI5 1.153 ToolPageRenderer): header / subHeader in the header wrapper, the side content (a
 * SideNavigation) in the aside and the main contents. Below 600px window width (or on a phone) the S layout collapses
 * the side content; sideExpanded set explicitly keeps its value.
 */
const props = withDefaults(defineProps<{
  id?: string
  /** Leave undefined for the SAPUI5 initial value: expanded except on the S layout. */
  sideExpanded?: boolean
  contentBackgroundDesign?: Ui5ToolPageBackgroundDesign
}>(), { sideExpanded: undefined, contentBackgroundDesign: 'Standard' })
const emit = defineEmits<{ 'update:sideExpanded': [value: boolean] }>()
const slots = defineSlots<{ header?: () => unknown, subHeader?: () => unknown, sideContent?: () => unknown, mainContents?: () => unknown, default?: () => unknown }>()
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-tool-page-${generatedId}`)
const phone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const windowWidth = ref(typeof window === 'undefined' ? 1024 : window.innerWidth)
const range = computed(() => ui5ToolPageMediaRange(windowWidth.value, phone))
const layoutS = computed(() => range.value === 'S')

/** ToolPage#_updateLayoutSettings: an initial sideExpanded follows the layout, an explicit one is kept. */
const localExpanded = ref<boolean | undefined>(props.sideExpanded)
watch(() => props.sideExpanded, value => localExpanded.value = value)
const sideExpanded = computed(() => localExpanded.value ?? !layoutS.value)
function setSideExpanded(value: boolean) {
  localExpanded.value = value
  emit('update:sideExpanded', value)
}
provide(ui5ToolPageKey, {
  sideExpanded,
  onSideNavigationItemSelect: () => {
    if (layoutS.value)
      setSideExpanded(false)
  },
})

function visibleNode(name: 'header' | 'subHeader' | 'sideContent'): VNode | undefined {
  const node = ui5SlotChildren(slots[name]?.())[0]
  return node && node.props?.visible !== false ? node : undefined
}
const hasHeader = computed(() => Boolean(ui5SlotChildren(slots.header?.()).length))
const hasSubHeader = computed(() => Boolean(ui5SlotChildren(slots.subHeader?.()).length))

function onResize() {
  windowWidth.value = window.innerWidth
}
onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))

defineExpose({
  getId: () => id.value,
  getSideExpanded: () => sideExpanded.value,
  setSideExpanded,
  toggleSideContentMode: () => setSideExpanded(!sideExpanded.value),
})
</script>

<template>
  <div
    :id="id"
    class="sapTntToolPage"
    :class="[{ sapTntToolPageWithSideContent: Boolean(ui5SlotChildren(slots.sideContent?.()).length) }, `sapTntToolPage-Layout${range}`]"
  >
    <div v-if="hasHeader || hasSubHeader" class="sapTntToolPageHeaderWrapper" :class="{ sapTntToolPageHeaderWithSubHeaderWrapper: hasHeader && visibleNode('subHeader') }">
      <header>
        <div v-if="hasHeader" :id="`${id}-header`" class="sapTntToolPageHeader">
          <slot name="header" />
        </div>
        <div v-if="visibleNode('subHeader')" :id="`${id}-subHeader`" class="sapTntToolPageHeader">
          <slot name="subHeader" />
        </div>
      </header>
    </div>
    <div class="sapTntToolPageContentWrapper" :class="{ sapTntToolPageAsideCollapsed: layoutS || !sideExpanded }">
      <aside v-if="visibleNode('sideContent')" :id="`${id}-aside`" class="sapTntToolPageAside">
        <div class="sapTntToolPageAsideContent">
          <slot name="sideContent" />
        </div>
      </aside>
      <div :id="`${id}-main`" class="sapTntToolPageMain" :class="`sapTntToolPageMainBackground-${contentBackgroundDesign}`">
        <div class="sapTntToolPageMainContent">
          <div class="sapTntToolPageMainContentWrapper">
            <slot name="mainContents">
              <slot />
            </slot>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
