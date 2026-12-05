<script setup lang="ts">
import type { Ui5FCardHeaderBoundParts, Ui5FCardIconShape } from './ui5FCard'
import { computed, inject, useId, watchEffect } from 'vue'
import Ui5Avatar from './Ui5Avatar.vue'
import { ui5FCardContextKey } from './ui5FCard'

/**
 * sap.f.cards.Header (SAPUI5 1.153 HeaderRenderer): title (3 lines max), subtitle (2 lines max), icon (Avatar), status
 * text and the toolbar slot; the header is focusable and labelled by the card, subtitle, status and icon.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  title?: string
  subtitle?: string
  iconSrc?: string
  iconInitials?: string
  iconDisplayShape?: Ui5FCardIconShape
  statusText?: string
  interactive?: boolean
  actionOpensDialog?: boolean
  /** The line clamp of the title (default 3) and of the subtitle (default 2). */
  titleMaxLines?: number
  subtitleMaxLines?: number
  /** The card's data is loading: bound parts show the loading shimmer (`sapFCardHeaderLoading`). */
  loading?: boolean
  /** Parts whose value is data-bound (see `Ui5FCardHeaderBoundParts`). */
  bound?: Ui5FCardHeaderBoundParts
}>(), { id: undefined, title: '', subtitle: '', iconSrc: '', iconInitials: '', iconDisplayShape: 'Circle', statusText: '', titleMaxLines: 3, subtitleMaxLines: 2, loading: false, bound: () => ({}) })
const emit = defineEmits<{ press: [event: { id: string }] }>()
/** Header#press: a click or Enter / Space on the focusable header part. */
function onPress(event: KeyboardEvent | MouseEvent) {
  if ('key' in event) {
    if (event.key !== 'Enter' && event.key !== ' ')
      return
    event.preventDefault()
  }
  emit('press', { id: controlId.value })
}
const context = inject(ui5FCardContextKey, null)
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-f-card-header-${generatedId}`)
watchEffect(() => {
  if (context)
    context.headerId.value = controlId.value
})
const hasIcon = computed(() => Boolean(props.iconSrc || props.iconInitials || props.bound.icon))
const hasSubtitle = computed(() => Boolean(props.subtitle || props.bound.subtitle))
const hasStatus = computed(() => Boolean(props.statusText || props.bound.statusText))
const iconId = computed(() => `${controlId.value}-icon`)
const labelledBy = computed(() => [context ? `${context.cardId.value}-ariaText` : '', props.subtitle ? `${controlId.value}-subtitle` : '', props.statusText ? `${controlId.value}-status` : '', hasIcon.value ? iconId.value : ''].filter(Boolean).join(' '))
</script>

<template>
  <div
    :id="controlId"
    v-bind="$attrs"
    class="sapFCardHeader"
    :class="{ sapFCardHeaderLoading: loading, sapFCardHeaderHasIcon: hasIcon, sapFCardHeaderHasStatusTimeStamp: hasStatus, sapFCardHeaderMainPartOnly: !$slots.toolbar }"
  >
    <div :id="`${controlId}-mainWrapper`" class="sapFCardHeaderMainWrapper sapFCardHeaderFocusable">
      <div class="sapFCardHeaderTopRow">
        <div :id="`${controlId}-focusable`" tabindex="0" :aria-labelledby="labelledBy" :role="interactive ? 'button' : 'group'" :aria-roledescription="interactive ? undefined : 'Card Header'" :aria-haspopup="interactive && actionOpensDialog ? 'dialog' : undefined" class="sapFCardHeaderMainPart sapFCardHeaderLastPart" @click="onPress" @keydown="onPress">
          <div v-if="hasIcon" class="sapFCardHeaderImage">
            <Ui5Avatar :id="iconId" class="sapFCardIcon" :class="{ sapFCardHeaderItemBinded: bound.icon && !iconSrc }" :src="iconSrc || null" :initials="iconInitials || null" display-size="S" :display-shape="iconDisplayShape" background-color="Transparent" />
          </div>
          <div class="sapFCardHeaderText">
            <div class="sapFCardHeaderTextFirstLine">
              <span :id="`${controlId}-title`" dir="auto" role="heading" aria-level="3" class="sapMText sapUiSelectable sapMTextMaxLineWrapper sapMTextMaxWidth sapFCardTitle" :class="{ sapFCardHeaderItemBinded: bound.title }" style="text-align: left;">
                <span :id="`${controlId}-title-inner`" class="sapMTextMaxLine sapMTextLineClamp sapUiSelectable" :style="{ WebkitLineClamp: titleMaxLines }">{{ title }}</span>
              </span>
            </div>
            <div v-if="hasSubtitle" class="sapFCardHeaderTextSecondLine">
              <span :id="`${controlId}-subtitle`" dir="auto" class="sapMText sapUiSelectable sapMTextMaxLineWrapper sapMTextBreakWord sapMTextMaxWidth sapFCardSubtitle" :class="{ sapFCardHeaderItemBinded: bound.subtitle }" style="text-align: left;">
                <span :id="`${controlId}-subtitle-inner`" class="sapMTextMaxLine sapMTextLineClamp sapUiSelectable" :style="{ WebkitLineClamp: subtitleMaxLines }">{{ subtitle }}</span>
              </span>
            </div>
          </div>
        </div>
        <div v-if="hasStatus || $slots.toolbar" class="sapFCardHeaderToolbarCont">
          <div v-if="hasStatus" :id="`${controlId}-wrapper-status`" class="sapFCardStatusWrapper">
            <span :id="`${controlId}-status`" class="sapFCardStatus" :class="{ sapFCardHeaderItemBinded: bound.statusText }">{{ statusText }}</span>
          </div>
          <slot name="toolbar" />
        </div>
      </div>
    </div>
  </div>
</template>
