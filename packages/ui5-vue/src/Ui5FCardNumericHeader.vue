<script setup lang="ts">
import type { Ui5FCardHeaderBoundParts, Ui5FCardSideIndicator, Ui5FCardTrend } from './ui5FCard'
import type { Ui5NumericContentValueColor } from './ui5NumericContent'
import { computed, inject, useId, watchEffect } from 'vue'
import { ui5FCardContextKey } from './ui5FCard'
import Ui5NumericContent from './Ui5NumericContent.vue'

/**
 * sap.f.cards.NumericHeader (SAPUI5 1.153 NumericHeaderRenderer): title, subtitle with the unit of measurement, the main
 * numeric indicator (a NumericContent with scale, trend and state), up to two side indicators (title, number, unit)
 * and a details line.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  title?: string
  subtitle?: string
  unitOfMeasurement?: string
  number?: string
  scale?: string
  trend?: Ui5FCardTrend
  state?: Ui5NumericContentValueColor
  details?: string
  sideIndicators?: Ui5FCardSideIndicator[]
  statusText?: string
  interactive?: boolean
  actionOpensDialog?: boolean
  /** The card's data is loading: bound parts show the loading shimmer (`sapFCardHeaderLoading`). */
  loading?: boolean
  /** Parts whose value is data-bound; `number` covers the main indicator (number, scale, trend, state). */
  bound?: Ui5FCardHeaderBoundParts
}>(), { id: undefined, title: '', subtitle: '', unitOfMeasurement: '', number: '', scale: '', trend: 'None', state: 'Neutral', details: '', sideIndicators: () => [], statusText: '', loading: false, bound: () => ({}) })
const emit = defineEmits<{ press: [event: { id: string }] }>()
function onPress(event: KeyboardEvent | MouseEvent) {
  if (!props.interactive)
    return
  if ('key' in event) {
    if (event.key !== 'Enter' && event.key !== ' ')
      return
    event.preventDefault()
  }
  emit('press', { id: controlId.value })
}
const context = inject(ui5FCardContextKey, null)
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-f-card-numeric-header-${generatedId}`)
watchEffect(() => {
  if (context)
    context.headerId.value = controlId.value
})
const indicatorsId = computed(() => `${controlId.value}-indicators`)
const labelledBy = computed(() => [
  context ? `${context.cardId.value}-ariaText` : '',
  props.subtitle ? `${controlId.value}-subtitle` : '',
  props.unitOfMeasurement ? `${controlId.value}-unitOfMeasurement` : '',
  props.number ? `${indicatorsId.value}-mainIndicator` : '',
  ...props.sideIndicators.map((_, index) => `${controlId.value}-indicator${index}`),
  props.details ? `${controlId.value}-details` : '',
].filter(Boolean).join(' '))
</script>

<template>
  <div
    :id="controlId"
    v-bind="$attrs"
    class="sapFCardHeader sapFCardNumericHeader"
    :class="{ sapFCardHeaderLoading: loading, sapFCardHeaderHasNumber: number || bound.number, sapFCardHeaderHasStatusTimeStamp: statusText || bound.statusText }"
  >
    <div :id="`${controlId}-mainWrapper`" class="sapFCardHeaderMainWrapper sapFCardHeaderFocusable">
      <div class="sapFCardHeaderTopRow">
        <div :id="`${controlId}-focusable`" tabindex="0" :aria-labelledby="labelledBy" :role="interactive ? 'button' : 'group'" :aria-roledescription="interactive ? undefined : 'Card Header'" :aria-haspopup="interactive && actionOpensDialog ? 'dialog' : undefined" class="sapFCardHeaderMainPart" @click="onPress" @keydown="onPress">
          <div class="sapFCardHeaderText">
            <div class="sapFCardHeaderTextFirstLine">
              <span :id="`${controlId}-title`" dir="auto" role="heading" aria-level="3" class="sapMText sapUiSelectable sapMTextMaxLineWrapper sapMTextBreakWord sapMTextMaxWidth sapFCardTitle" :class="{ sapFCardHeaderItemBinded: bound.title }" style="text-align: left;">
                <span :id="`${controlId}-title-inner`" class="sapMTextMaxLine sapMTextLineClamp sapUiSelectable" style="-webkit-line-clamp: 3;">{{ title }}</span>
              </span>
            </div>
            <div v-if="subtitle || unitOfMeasurement || bound.subtitle" class="sapFCardSubtitle" :class="{ sapFCardSubtitleAndUnit: unitOfMeasurement, sapFCardHeaderItemBinded: bound.subtitle }">
              <span :id="`${controlId}-subtitle`" dir="auto" class="sapMText sapUiSelectable sapMTextMaxLineWrapper sapMTextBreakWord sapMTextMaxWidth" style="text-align: left;">
                <span :id="`${controlId}-subtitle-inner`" class="sapMTextMaxLine sapMTextLineClamp sapUiSelectable" style="-webkit-line-clamp: 2;">{{ subtitle }}</span>
              </span>
              <span v-if="unitOfMeasurement" :id="`${controlId}-unitOfMeasurement`" dir="auto" class="sapMText sapUiSelectable sapMTextNoWrap sapMTextMaxWidth sapFCardHeaderUnitOfMeasurement" style="text-align: left;">{{ unitOfMeasurement }}</span>
            </div>
          </div>
        </div>
        <div v-if="statusText || bound.statusText" class="sapFCardHeaderToolbarCont">
          <div :id="`${controlId}-wrapper-status`" class="sapFCardStatusWrapper">
            <span :id="`${controlId}-status`" class="sapFCardStatus" :class="{ sapFCardHeaderItemBinded: bound.statusText }">{{ statusText }}</span>
          </div>
        </div>
      </div>
      <div class="sapFCardNumericHeaderNumericPart sapFCardHeaderLastPart">
        <div class="sapFCardHeaderNumericPartFirstLine">
          <div :id="indicatorsId" class="sapFCardNumericIndicators sapFCardNumericIndicatorsSideAlignBegin">
            <div class="sapFCardNumericIndicatorsMain">
              <Ui5NumericContent :id="`${indicatorsId}-mainIndicator`" :class="{ sapFCardHeaderItemBinded: bound.number }" :value="number" :scale="scale" :indicator="trend" :value-color="state" :with-margin="false" size="L" :animate-text-change="false" :truncate-value-to="5" />
            </div>
            <template v-if="sideIndicators.length">
              <div class="sapFCardNumericIndicatorsGap" />
              <div class="sapFCardNumericIndicatorsSide">
                <div v-for="(indicator, index) in sideIndicators" :id="`${controlId}-indicator${index}`" :key="index" class="sapFCardHeaderSideIndicator" :class="`sapFCardHeaderSideIndicatorState${indicator.state ?? 'None'}`">
                  <span :id="`${controlId}-indicator${index}-title`" dir="auto" class="sapMText sapUiSelectable sapMTextNoWrap sapMTextMaxWidth sapFCardHeaderSITitle" style="text-align: left;">{{ indicator.title }}</span>
                  <div class="sapFCardHeaderSINumber">
                    <span :id="`${controlId}-indicator${index}-number`" dir="auto" class="sapMText sapUiSelectable sapMTextBreakWord sapMTextMaxWidth" style="text-align: left;">{{ indicator.number }}</span>
                    <span v-if="indicator.unit" :id="`${controlId}-indicator${index}-unit`" dir="auto" class="sapMText sapUiSelectable sapMTextBreakWord sapMTextMaxWidth" style="text-align: left;">{{ indicator.unit }}</span>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
        <div v-if="details || bound.details" class="sapFCardHeaderDetailsWrapper">
          <span :id="`${controlId}-details`" dir="auto" class="sapMText sapUiSelectable sapMTextNoWrap sapMTextMaxWidth sapFCardHeaderDetails" :class="{ sapFCardHeaderItemBinded: bound.details }" style="text-align: left;">{{ details }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
