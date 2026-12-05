<script setup lang="ts">
import type { StyleValue } from 'vue'
import type { Ui5MessagePageProps, Ui5MessagePagePublicApi } from './ui5MessagePage'
import { computed, ref, useId } from 'vue'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5FormattedText from './Ui5FormattedText.vue'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5MessagePageMessage } from './ui5MessagePageMessages'
import Ui5Title from './Ui5Title.vue'

/**
 * sap.m.MessagePage (SAPUI5 1.153, deprecated since 1.112: use IllustratedMessage): a page with an optional header bar
 * (back button and title), a large icon, a text, a description and buttons.
 * @deprecated Use Ui5IllustratedMessage.
 */
const props = withDefaults(defineProps<Ui5MessagePageProps>(), {
  id: undefined,
  text: null,
  description: null,
  title: null,
  titleLevel: 'Auto',
  showHeader: true,
  showNavButton: false,
  icon: 'sap-icon://documents',
  iconAlt: null,
  textDirection: 'Inherit',
  enableFormattedText: false,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
})
const emit = defineEmits<{ navButtonPress: [] }>()
const slots = defineSlots<{ customText?: () => unknown, customDescription?: () => unknown, buttons?: () => unknown }>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-message-page-${generatedId}`)
const root = ref<HTMLElement | null>(null)

const textValue = computed(() => props.text ?? getUi5MessagePageMessage('MESSAGE_PAGE_TEXT'))
const descriptionValue = computed(() => props.description ?? getUi5MessagePageMessage('MESSAGE_PAGE_DESCRIPTION'))
const iconName = computed(() => props.icon.replace('sap-icon://', ''))
const iconContent = computed(() => sapIconRegistry[iconName.value]?.content)
const dir = computed(() => props.textDirection === 'Inherit' ? undefined : props.textDirection.toLowerCase())
const textStyle: StyleValue = { textAlign: 'center' }
const hasButtons = computed(() => !!slots.buttons)

defineExpose<Ui5MessagePagePublicApi>({ getId: () => controlId.value, getDomRef: () => root.value })
</script>

<template>
  <div
    :id="controlId" ref="root" :aria-roledescription="getUi5MessagePageMessage('MESSAGE_PAGE_ROLE_DESCRIPTION')" class="sapMMessagePage" :dir="dir"
    :aria-labelledby="ariaLabelledBy.join(' ') || undefined" :aria-describedby="ariaDescribedBy.join(' ') || undefined"
  >
    <Ui5Bar v-if="showHeader" :id="`${controlId}-intHeader`" design="Header">
      <template #left>
        <Ui5Button v-if="showNavButton" :id="`${controlId}-navButton`" type="Back" @press="emit('navButtonPress')" />
      </template>
      <template #middle>
        <Ui5Title v-if="title" :id="`${controlId}-title`" :text="title" :level="titleLevel" />
      </template>
    </Ui5Bar>
    <div class="sapMMessagePageInner">
      <div class="sapMMessagePageContentWrapper">
        <span
          v-if="icon" :id="`${controlId}-pageIcon`" role="presentation" aria-hidden="true" :aria-label="iconAlt ?? iconName" :title="iconAlt ?? undefined"
          :data-sap-ui-icon-content="iconContent" class="sapUiIcon sapUiIconMirrorInRTL sapMMessagePageIcon"
          style="font-family: SAP-icons; width: 8rem; height: 8rem; line-height: 8rem;"
        />
        <slot name="customText">
          <span :id="`${controlId}-text`" dir="auto" class="sapMText sapUiSelectable sapMTextMaxWidth sapMMessagePageMainText" :style="textStyle">{{ textValue }}</span>
        </slot>
        <slot name="customDescription">
          <Ui5FormattedText v-if="enableFormattedText" :id="`${controlId}-formattedText`" :html-text="descriptionValue" class="sapMMessagePageDescription" />
          <span v-else :id="`${controlId}-description`" dir="auto" class="sapMText sapUiSelectable sapMTextMaxWidth sapMMessagePageDescription" :style="textStyle">{{ descriptionValue }}</span>
        </slot>
        <div v-if="hasButtons" class="sapMMessagePageButtonsWrapper">
          <slot name="buttons" />
        </div>
      </div>
    </div>
  </div>
</template>
