<script setup lang="ts">
import type { Ui5TimelineItemProps } from './ui5Timeline'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, ref } from 'vue'
import { sapIconRegistry } from './ui5IconRegistry'
import { getTimelineDate } from './ui5Timeline'

const props = withDefaults(defineProps<Ui5TimelineItemProps & { showIcon?: boolean }>(), { showIcon: true })
const emit = defineEmits<{ press: [event: MouseEvent], select: [], userNameClicked: [element: HTMLElement] }>()
const locale = useUi5LocaleLanguage()
const expanded = ref(false)
const glyph = computed(() => props.icon?.startsWith('sap-icon://') ? sapIconRegistry[props.icon.slice(11)]?.content : undefined)
const date = computed(() => getTimelineDate(props.dateTime))
const formattedDate = computed(() => props.dateTime instanceof Date && date.value
  ? new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: 'short' }).format(date.value)
  : props.dateTime ?? '')
const canExpand = computed(() => (props.maxCharacters ?? 0) > 0 && (props.text?.length ?? 0) > props.maxCharacters!)
const text = computed(() => canExpand.value && !expanded.value ? `${props.text?.slice(0, props.maxCharacters)}…` : props.text)

function onPress(event: MouseEvent) {
  emit('press', event)
  emit('select')
}

function onUserNameClicked(event: MouseEvent) {
  emit('userNameClicked', event.currentTarget as HTMLElement)
}
</script>

<template>
  <li class="ui5-timeline-entry">
    <div class="ui5-timeline-entry__marker" aria-hidden="true">
      <span v-if="showIcon && glyph" class="sapUiIcon" style="font-family: SAP-icons" :data-sap-ui-icon-content="glyph" :title="iconTooltip" />
      <img v-else-if="showIcon && icon && !icon.startsWith('sap-icon://')" :src="icon" :title="iconTooltip" alt="">
    </div>
    <article class="ui5-timeline-entry__content">
      <button v-if="title" type="button" class="ui5-timeline-entry__title" @click="onPress">
        {{ title }}
      </button>
      <time v-if="formattedDate" class="ui5-timeline-entry__date" :datetime="date?.toISOString()">{{ formattedDate }}</time>
      <p v-if="userName" class="ui5-timeline-entry__author">
        <img v-if="userPicture" :src="userPicture" alt="">
        <button v-if="userNameClickable" type="button" class="ui5-timeline-entry__title" @click="onUserNameClicked">
          {{ userName }}
        </button>
        <span v-else>{{ userName }}</span>
      </p>
      <p v-if="status" class="ui5-timeline-entry__status">
        {{ status }}
      </p>
      <slot name="embeddedControl">
        <p v-if="text" class="ui5-timeline-entry__text">
          {{ text }}
        </p>
        <button v-if="canExpand" type="button" class="ui5-timeline-entry__title" :aria-expanded="expanded" @click="expanded = !expanded">
          {{ expanded ? 'Show less' : 'Show more' }}
        </button>
      </slot>
      <slot name="customAction" />
    </article>
  </li>
</template>

<style>
.ui5-timeline-entry {
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr);
  align-items: start;
  min-width: 0;
  position: relative;
  padding-block: 13px 8px;
}

.ui5-timeline-entry__date {
  display: block;
  margin-block-start: 2px;
  color: var(--sapContent_LabelColor, #475e75);
  font-family: var(--sapFontFamily);
  font-size: 0.75rem;
  line-height: normal;
}

.ui5-timeline-entry__marker {
  position: relative;
  display: grid;
  place-content: center;
  margin-block-start: 2px;
  height: 27px;
  color: var(--sapContent_ForegroundBorderColor);
}

.ui5-timeline-entry__marker .sapUiIcon {
  font-size: 1.375rem;
  line-height: 1;
}

.ui5-timeline-entry:not(:last-child)::before {
  position: absolute;
  inset-block: 45px -14px;
  inset-inline-start: 13px;
  width: 1px;
  background: var(--sapContent_ForegroundBorderColor);
  content: '';
}

.ui5-timeline-entry__content {
  position: relative;
  margin-inline: 15px 3px;
  padding: 0.5rem;
  background: var(--sapGroup_ContentBackground);
  border: 1px solid var(--sapGroup_ContentBorderColor);
  border-radius: 3px;
  overflow-wrap: anywhere;
}

.ui5-timeline-entry__content::before {
  position: absolute;
  inset-block-start: 11px;
  inset-inline-start: -7px;
  width: 12px;
  height: 12px;
  border: 1px solid var(--sapGroup_ContentBorderColor);
  border-block-start: 0;
  border-inline-end: 0;
  background: var(--sapGroup_ContentBackground);
  transform: rotate(45deg);
  content: '';
}

.ui5-timeline-entry__title {
  display: block;
  background: none;
  border: 0;
  color: var(--sapList_TextColor);
  cursor: pointer;
  font: inherit;
  font-size: 0.875rem;
  line-height: normal;
  padding: 0;
  text-align: start;
}

.ui5-timeline-entry__author,
.ui5-timeline-entry__status,
.ui5-timeline-entry__text {
  margin: 0.375rem 0 0;
  color: var(--sapList_TextColor);
  font-size: 0.875rem;
  line-height: 1rem;
}

.ui5-timeline-entry__author {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.ui5-timeline-entry__author img,
.ui5-timeline-entry__marker img {
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 0.25rem;
  object-fit: cover;
}
</style>
