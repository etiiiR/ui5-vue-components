<script setup lang="ts">
import type { Ui5HeroBannerActionsPlacement, Ui5HeroBannerColumnsRatio, Ui5HeroBannerHeaderBlockPlacement } from './ui5HeroBanner'
import { computed, useId, useSlots } from 'vue'
import { ui5HeroBannerBackgroundImage } from './ui5HeroBanner'

/**
 * sap.f.HeroBanner (SAPUI5 1.153, the ui5-hero-banner web component): overline, heading and actions on top, the start
 * (default slot or `text`) and end (`endContent`) blocks below. Like the web component template, the blocks and actions
 * render only with content, the column classes apply only with end content, `actionsPlacement` BottomStart moves the
 * actions under the heading, and `headerBlockPlacement` Bottom with only end content pushes the header down (the actions
 * then become a grid item). The styles are the component's shadow CSS in the light DOM (`:host` is the root element, its
 * attributes `data-*`), including the 600px container query that stacks the blocks. `backgroundImage` is a CSS
 * background-image value (a bare path is wrapped in url()).
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  headerText?: string
  overlineText?: string
  text?: string
  width?: string
  height?: string
  backgroundImage?: string
  actionsPlacement?: Ui5HeroBannerActionsPlacement
  columnsRatio?: Ui5HeroBannerColumnsRatio
  headerBlockPlacement?: Ui5HeroBannerHeaderBlockPlacement
}>(), { id: undefined, headerText: '', overlineText: '', text: '', width: undefined, height: undefined, backgroundImage: '', actionsPlacement: 'TopEnd', columnsRatio: 'FirstWider', headerBlockPlacement: 'Top' })
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-hero-banner-${generatedId}`)
const hasStartContent = computed(() => !!slots.default || !!props.text)
const hasEndContent = computed(() => !!slots.endContent)
const hasActions = computed(() => !!slots.actions)
const bottomStart = computed(() => props.actionsPlacement === 'BottomStart')
/** HeroBanner#_headerAtBottom / #_actionsAsGridItem. */
const headerAtBottom = computed(() => props.headerBlockPlacement === 'Bottom' && !!props.columnsRatio && !hasStartContent.value && hasEndContent.value)
const actionsAsGridItem = computed(() => hasActions.value && !bottomStart.value && headerAtBottom.value)
const hostStyle = computed(() => ({ width: props.width, height: props.height, backgroundImage: ui5HeroBannerBackgroundImage(props.backgroundImage) }))
</script>

<template>
  <div
    :id="controlId"
    v-bind="$attrs"
    class="ui5-vue-hero-banner"
    :data-actions-placement="actionsPlacement"
    :data-header-block-placement="headerBlockPlacement"
    :data-columns-ratio="columnsRatio"
    :style="hostStyle"
  >
    <div class="ui5-banner-root" role="banner" part="canvas">
      <div class="ui5-banner-content" :class="{ 'ui5-banner-columns-equal': columnsRatio === 'Equal' && hasEndContent, 'ui5-banner-columns-first-wider': columnsRatio === 'FirstWider' && hasEndContent }" part="content">
        <div class="ui5-banner-header" part="header">
          <div class="ui5-banner-header-text">
            <div v-if="overlineText" class="ui5-banner-overline">
              {{ overlineText }}
            </div>
            <h2 v-if="headerText" class="ui5-banner-heading">
              {{ headerText }}
            </h2>
            <div v-if="bottomStart && hasActions" class="ui5-banner-actions ui5-banner-actions-bottom-start">
              <slot name="actions" />
            </div>
          </div>
          <div v-if="!bottomStart && !actionsAsGridItem && hasActions" class="ui5-banner-actions">
            <slot name="actions" />
          </div>
        </div>
        <div v-if="hasStartContent" class="ui5-banner-block ui5-banner-block-start" part="startContent">
          <slot>{{ text }}</slot>
        </div>
        <div v-if="hasEndContent" class="ui5-banner-block ui5-banner-block-end" part="endContent">
          <slot name="endContent" />
        </div>
        <div v-if="actionsAsGridItem" class="ui5-banner-actions ui5-banner-actions-grid-item">
          <slot name="actions" />
        </div>
      </div>
    </div>
  </div>
</template>

<!-- The ui5-hero-banner shadow CSS and theme parameters of SAPUI5 1.153 (sap/f/thirdparty/HeroBanner, parameters-bundle). -->
<style scoped>
.ui5-vue-hero-banner {
  --_ui5_banner_background: var(--sapShell_Banner_Background, var(--sapHighlightColor));
  --_ui5_banner_text_color: var(--sapShell_Banner_TextColor, var(--sapContent_ContrastTextColor));
  --_ui5_banner_border_radius: var(--sapTile_BorderCornerRadius);
  --_ui5_banner_box_shadow: var(--sapContent_Shadow0);
  --_ui5_banner_background_image: var(--sapShell_HeroBanner_BackgroundImage);
}
.ui5-vue-hero-banner {
  display: block;
  width: 100%;
  container-type: inline-size;
  border-radius: var(--_ui5_banner_border_radius);
  background-color: var(--_ui5_banner_background);
  background-image: var(--_ui5_banner_background_image);
  background-repeat: no-repeat;
  background-position: top;
  background-size: cover;
}
.ui5-banner-root {
  box-sizing: border-box;
  min-height: 5.75rem;
  border-radius: inherit;
  background-color: inherit;
  background-image: inherit;
  background-size: inherit;
  box-shadow: var(--_ui5_banner_box_shadow);
  overflow: hidden;
  position: relative;
}
.ui5-banner-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  box-sizing: border-box;
  padding: 1.5rem;
  color: var(--_ui5_banner_text_color);
  font-family: var(--sapFontFamily);
  font-size: var(--sapFontSize);
}
.ui5-banner-header {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}
.ui5-banner-header-text {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  flex: 1 1 auto;
  min-width: 0;
}
.ui5-banner-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 0 0 auto;
  --sapButton_Lite_TextColor: var(--_ui5_banner_text_color);
  --sapButton_Lite_Hover_TextColor: var(--_ui5_banner_text_color);
  --sapButton_Lite_Active_TextColor: var(--_ui5_banner_text_color);
  --sapButton_Lite_Hover_Background: color-mix(in srgb, var(--_ui5_banner_text_color) 15%, transparent);
  --sapButton_Lite_Active_Background: color-mix(in srgb, var(--_ui5_banner_text_color) 25%, transparent);
  --sapButton_IconColor: var(--_ui5_banner_text_color);
}
.ui5-banner-actions-bottom-start {
  align-self: flex-start;
  margin-top: 0.5rem;
}
.ui5-banner-heading {
  font-family: var(--sapFontHeaderFamily);
  font-size: var(--sapFontHeader3Size);
  font-weight: 400;
  text-align: start;
  color: var(--_ui5_banner_text_color);
  line-height: 1.4;
  margin: 0;
  padding: 0;
}
.ui5-banner-overline {
  font-family: var(--sapFontFamily);
  font-size: var(--sapFontSize);
  text-align: start;
  color: var(--_ui5_banner_text_color);
  line-height: 1.4;
}
.ui5-banner-block {
  box-sizing: border-box;
  min-width: 0;
}
.ui5-banner-content:not(:has(.ui5-banner-block-start)) .ui5-banner-block-end {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.ui5-banner-content.ui5-banner-columns-equal {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: auto 1fr;
}
.ui5-banner-columns-equal .ui5-banner-header {
  grid-column: 1 / -1;
  grid-row: 1;
}
.ui5-banner-columns-equal .ui5-banner-block-start {
  grid-column: 1;
  grid-row: 2;
}
.ui5-banner-columns-equal:not(:has(.ui5-banner-block-end)) .ui5-banner-block-start {
  grid-column: 1 / -1;
}
.ui5-banner-columns-equal .ui5-banner-block-end {
  grid-column: 2;
  grid-row: 2;
}
.ui5-banner-content.ui5-banner-columns-first-wider {
  display: grid;
  grid-template-columns: 2fr 1fr;
  grid-template-rows: auto 1fr;
}
.ui5-banner-columns-first-wider .ui5-banner-header {
  grid-column: 1 / -1;
  grid-row: 1;
}
.ui5-banner-columns-first-wider .ui5-banner-block-start {
  grid-column: 1;
  grid-row: 2;
}
.ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-end)) .ui5-banner-block-start {
  grid-column: 1 / -1;
}
.ui5-banner-columns-first-wider .ui5-banner-block-end {
  grid-column: 2;
  grid-row: 2;
}
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-root:has(.ui5-banner-block-end):not(:has(.ui5-banner-block-start)) {
  display: flex;
  flex-direction: column;
}
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-root:has(.ui5-banner-block-end):not(:has(.ui5-banner-block-start))
  .ui5-banner-content {
  flex: 1;
}
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-content:has(.ui5-banner-block-end):not(:has(.ui5-banner-block-start)):not(.ui5-banner-columns-equal):not(
    .ui5-banner-columns-first-wider
  ) {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr;
  align-items: stretch;
}
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-content:has(.ui5-banner-block-end):not(:has(.ui5-banner-block-start)):not(.ui5-banner-columns-equal):not(
    .ui5-banner-columns-first-wider
  )
  .ui5-banner-header {
  grid-column: 1;
  grid-row: 1;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: flex-start;
}
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-content:has(.ui5-banner-block-end):not(:has(.ui5-banner-block-start)):not(.ui5-banner-columns-equal):not(
    .ui5-banner-columns-first-wider
  )
  .ui5-banner-block-end {
  grid-column: 2;
  grid-row: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
}
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-columns-equal:has(.ui5-banner-block-start)
  .ui5-banner-header,
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-columns-first-wider:has(.ui5-banner-block-start)
  .ui5-banner-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
}
.ui5-vue-hero-banner[data-actions-placement='BottomStart'] .ui5-banner-columns-equal:not(:has(.ui5-banner-block-start)),
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-start)) {
  grid-template-rows: 1fr;
  align-items: stretch;
}
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-columns-equal:not(:has(.ui5-banner-block-start))
  .ui5-banner-header,
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-start))
  .ui5-banner-header {
  grid-column: 1;
  grid-row: 1;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: flex-start;
}
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-columns-equal:not(:has(.ui5-banner-block-start))
  .ui5-banner-block-end,
.ui5-vue-hero-banner[data-actions-placement='BottomStart']
  .ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-start))
  .ui5-banner-block-end {
  grid-column: 2;
  grid-row: 1;
  align-self: stretch;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-content:not(.ui5-banner-columns-equal):not(.ui5-banner-columns-first-wider)
  .ui5-banner-header {
  margin-top: auto;
}
.ui5-vue-hero-banner[data-header-block-placement='Bottom'] .ui5-banner-columns-equal:not(:has(.ui5-banner-block-start)),
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-start)) {
  grid-template-rows: 1fr;
  align-items: stretch;
  min-height: 12rem;
}
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-equal:not(:has(.ui5-banner-block-start)):has(.ui5-banner-actions-grid-item),
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-start)):has(.ui5-banner-actions-grid-item) {
  grid-template-rows: auto 1fr;
}
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-equal:not(:has(.ui5-banner-block-start))
  .ui5-banner-header,
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-start))
  .ui5-banner-header {
  grid-column: 1;
  grid-row: 1;
  align-self: end;
}
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-equal:not(:has(.ui5-banner-block-start)):has(.ui5-banner-actions-grid-item)
  .ui5-banner-header,
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-start)):has(.ui5-banner-actions-grid-item)
  .ui5-banner-header {
  grid-row: 1 / 3;
  align-self: end;
}
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-equal:not(:has(.ui5-banner-block-start))
  .ui5-banner-actions-grid-item,
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-start))
  .ui5-banner-actions-grid-item {
  grid-column: 2;
  grid-row: 1;
  align-self: start;
  justify-self: end;
  min-width: 0;
}
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-equal:not(:has(.ui5-banner-block-start))
  .ui5-banner-block-end,
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-start))
  .ui5-banner-block-end {
  grid-column: 2;
  grid-row: 1;
  align-self: stretch;
  height: 100%;
}
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-equal:not(:has(.ui5-banner-block-start)):has(.ui5-banner-actions-grid-item)
  .ui5-banner-block-end,
.ui5-vue-hero-banner[data-header-block-placement='Bottom']
  .ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-start)):has(.ui5-banner-actions-grid-item)
  .ui5-banner-block-end {
  grid-row: 2;
}
@container (max-width: 599px) {
  .ui5-banner-content.ui5-banner-columns-equal,
  .ui5-banner-content.ui5-banner-columns-first-wider {
    display: flex;
    flex-direction: column;
  }
  .ui5-vue-hero-banner[data-header-block-placement='Bottom']
    .ui5-banner-columns-first-wider:not(:has(.ui5-banner-block-start)):has(.ui5-banner-actions-grid-item)
    .ui5-banner-header,
  .ui5-vue-hero-banner[data-header-block-placement='Bottom']
    .ui5-banner-columns-equal:not(:has(.ui5-banner-block-start))
    .ui5-banner-header {
    align-self: flex-start;
  }
  .ui5-banner-header {
    order: 1;
    flex-direction: column;
    align-items: flex-start;
  }
  .ui5-banner-actions,
  .ui5-banner-actions-grid-item {
    order: 2;
    flex-direction: column;
    align-items: flex-start;
  }
  .ui5-banner-block-start {
    order: 3;
  }
  .ui5-banner-block-end {
    order: 4;
  }
  .ui5-vue-hero-banner[data-actions-placement='BottomStart']
    .ui5-banner-content:has(.ui5-banner-block-end):not(:has(.ui5-banner-block-start)):not(
      .ui5-banner-columns-equal
    ):not(.ui5-banner-columns-first-wider) {
    display: flex;
    flex-direction: column;
  }
  .ui5-vue-hero-banner[data-actions-placement='BottomStart']
    .ui5-banner-content:has(.ui5-banner-block-end):not(:has(.ui5-banner-block-start)):not(
      .ui5-banner-columns-equal
    ):not(.ui5-banner-columns-first-wider)
    .ui5-banner-block-end {
    justify-content: center;
  }
  .ui5-banner-content:not(:has(.ui5-banner-block-start)) .ui5-banner-block-end {
    justify-content: center;
    width: 100%;
  }
}
</style>
