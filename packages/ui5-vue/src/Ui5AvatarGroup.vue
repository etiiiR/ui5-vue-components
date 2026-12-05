<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5AvatarColor } from './ui5Avatar'
import type { Ui5AvatarGroupItemProps, Ui5AvatarGroupPressEvent, Ui5AvatarGroupProps, Ui5AvatarGroupPublicApi } from './ui5AvatarGroup'
import { computed, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, ref, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5Avatar from './Ui5Avatar.vue'
import { ui5AvatarGroupAdjust, ui5AvatarGroupAvatarsToShow, ui5AvatarGroupMarginGroup, ui5AvatarGroupMarginIndividual, ui5AvatarGroupWidth } from './ui5AvatarGroup'
import Ui5AvatarGroupItem from './Ui5AvatarGroupItem.vue'
import Ui5Button from './Ui5Button.vue'
import { getUi5FioriFMessage } from './ui5FioriFMessages'

/** sap.f.AvatarGroup (SAPUI5 1.153): conjoined (Group) or individual avatars with an overflow "+N" button. */
const props = withDefaults(defineProps<Ui5AvatarGroupProps & { items?: Ui5AvatarGroupItemProps[] }>(), {
  id: undefined,
  groupType: 'Group',
  avatarDisplaySize: 'S',
  avatarCustomDisplaySize: '3rem',
  avatarCustomFontSize: '1.125rem',
  interactive: true,
  tooltip: null,
  items: () => [],
})
const emit = defineEmits<{ press: [event: Ui5AvatarGroupPressEvent] }>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-avatar-group-${generatedId}`)
const root = ref<HTMLElement | null>(null)

const slotVersion = ref(0)
onBeforeUpdate(() => slotVersion.value++)
function itemProps(node: VNode): Ui5AvatarGroupItemProps {
  const p = (node.props ?? {}) as Record<string, unknown>
  const text = (k: string) => (typeof p[k] === 'string' ? p[k] as string : null)
  return { id: text('id') ?? undefined, src: text('src'), initials: text('initials'), fallbackIcon: text('fallbackIcon') ?? text('fallback-icon'), tooltip: text('tooltip') }
}
const allItems = computed<Ui5AvatarGroupItemProps[]>(() => {
  void slotVersion.value
  const fromSlot = ui5SlotChildren(slots.default?.()).filter(n => n.type === Ui5AvatarGroupItem).map(itemProps)
  return [...props.items, ...fromSlot]
})
const total = computed(() => allItems.value.length)

// AvatarGroup#addItem colors the avatars Accent1..Accent10 in turn.
const colors = computed(() => allItems.value.map((_, i): Ui5AvatarColor => `Accent${(i % 10) + 1}` as Ui5AvatarColor))

const avatarsToShow = ref(total.value)
const showMore = ref(false)
const autoWidth = ref(false)
watch(total, (n) => {
  avatarsToShow.value = n
  showMore.value = false
  void nextTick(onResize)
})

const rem = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
function avatarWidth() {
  if (props.avatarDisplaySize !== 'Custom')
    return ui5AvatarGroupWidth[props.avatarDisplaySize]!
  const custom = props.avatarCustomDisplaySize
  return /px$/i.test(custom) ? Number.parseFloat(custom) / rem() : Number.parseFloat(custom)
}
function avatarMargin(width: number) {
  if (props.avatarDisplaySize === 'Custom' && props.groupType === 'Group')
    return width * 0.4
  return (props.groupType === 'Group' ? ui5AvatarGroupMarginGroup : ui5AvatarGroupMarginIndividual)[props.avatarDisplaySize]!
}
function onResize() {
  const el = root.value
  if (!el)
    return
  const style = getComputedStyle(el)
  const width = Math.max(0, el.getBoundingClientRect().width - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight))
  if (width === 0)
    return
  const aw = avatarWidth()
  const margin = avatarMargin(aw)
  const net = props.groupType === 'Group' ? aw - margin : aw + margin
  const first = el.querySelector<HTMLElement>('.sapFAvatarGroupItem')
  const actual = first ? first.getBoundingClientRect().width : null
  let shown = ui5AvatarGroupAvatarsToShow(width, aw, net, rem(), actual)
  el.style.setProperty('--sapUiAvatarGroupButtonInnerHeight', `${aw}rem`)
  if (props.avatarDisplaySize === 'Custom')
    el.style.setProperty('--sapUiAvatarGroupCustomMarginRight', `${aw * -0.4}rem`)
  if (total.value > shown && total.value > 0) {
    autoWidth.value = false
    showMore.value = true
    shown = ui5AvatarGroupAdjust(shown, total.value)
  }
  else {
    autoWidth.value = true
    showMore.value = false
  }
  avatarsToShow.value = Math.min(shown, total.value)
  el.style.width = 'auto'
}
let observer: ResizeObserver | null = null
onMounted(() => {
  void nextTick(onResize)
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    observer = new ResizeObserver(onResize)
    observer.observe(root.value)
  }
})
onBeforeUnmount(() => observer?.disconnect())
watch(() => [props.groupType, props.avatarDisplaySize, props.avatarCustomDisplaySize], () => nextTick(onResize))

const shownItems = computed(() => allItems.value.slice(0, avatarsToShow.value))
const moreText = computed(() => `+${total.value - avatarsToShow.value}`)
const isGroup = computed(() => props.groupType === 'Group')
const custom = computed(() => props.avatarDisplaySize === 'Custom')
const classes = computed(() => [
  'sapFAvatarGroup',
  `sapFAvatarGroup${props.groupType}`,
  `sapFAvatarGroup${props.avatarDisplaySize}`,
  { sapFAvatarGroupShowMore: showMore.value, sapFAvatarGroupNonInteractive: !props.interactive },
])
const style = computed(() => ({
  ...(autoWidth.value ? { width: 'auto' } : {}),
  ...(custom.value ? { 'height': props.avatarCustomDisplaySize, 'min-width': props.avatarCustomDisplaySize, 'font-size': props.avatarCustomFontSize, 'line-height': props.avatarCustomDisplaySize } : {}),
}))
const ariaLabel = computed(() => isGroup.value
  ? `${getUi5FioriFMessage('AVATARGROUP_POPUP')} ${getUi5FioriFMessage('AVATARGROUP_NUMBER_OF_AVATARS', [avatarsToShow.value, total.value - avatarsToShow.value])}`
  : undefined)

function fire(overflow: boolean, itemIndex: number) {
  if (!props.interactive)
    return
  emit('press', { groupType: props.groupType, overflowButtonPressed: overflow, avatarsDisplayed: avatarsToShow.value, itemIndex })
}
function onClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  const itemEl = target.closest<HTMLElement>('.sapFAvatarGroupItem')
  const overflow = !!target.closest('.sapFAvatarGroupMoreButton')
  fire(overflow, itemEl ? [...root.value!.querySelectorAll('.sapFAvatarGroupItem')].indexOf(itemEl) : -1)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (event.target === root.value || (event.target as HTMLElement).classList.contains('sapFAvatarGroupItem'))
      onClick(event as unknown as MouseEvent)
  }
}
// ItemNavigation (no cycling): arrow keys move the focus between the individual items.
function onArrow(event: KeyboardEvent) {
  if (props.groupType !== 'Individual' || !props.interactive)
    return
  const next = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0
  if (!next || event.altKey || event.metaKey)
    return
  const els = [...root.value!.querySelectorAll<HTMLElement>('.sapFAvatarGroupItem')]
  const at = els.indexOf(event.target as HTMLElement)
  els[at + next]?.focus()
  event.preventDefault()
}

defineExpose<Ui5AvatarGroupPublicApi>({
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getAvatarsDisplayed: () => avatarsToShow.value,
})
</script>

<template>
  <div
    :id="controlId" ref="root" :class="classes" :style="style" :role="isGroup ? 'button' : undefined"
    :aria-label="ariaLabel" :title="tooltip && isGroup ? tooltip : undefined" :tabindex="isGroup && interactive ? 0 : undefined"
    @click="onClick" @keydown="onKeydown" @keydown.capture="onArrow"
  >
    <div
      v-for="(item, index) in shownItems" :id="item.id" :key="index" class="sapFAvatarGroupItem" :class="`sapFAvatarGroupItem${avatarDisplaySize}`"
      :tabindex="interactive && !isGroup ? 0 : undefined" :title="item.tooltip || undefined"
    >
      <Ui5Avatar
        :src="item.src" :initials="item.initials" :fallback-icon="item.fallbackIcon" :background-color="colors[index]" show-border
        :display-size="avatarDisplaySize" :custom-display-size="avatarCustomDisplaySize" :custom-font-size="avatarCustomFontSize"
      />
    </div>
    <Ui5Button
      v-if="showMore" class="sapFAvatarGroupMoreButton" :class="`sapFAvatarGroupMoreButton${avatarDisplaySize}`" :text="moreText"
      :tabindex="isGroup ? -1 : undefined" :aria-label="isGroup ? undefined : getUi5FioriFMessage('AVATARGROUP_POPUP')"
    />
  </div>
</template>
