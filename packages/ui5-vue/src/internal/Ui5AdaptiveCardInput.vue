<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { adaptiveList, adaptiveText } from './ui5AdaptiveCard'

const props = defineProps<{ element: Record<string, unknown> }>()
const inputId = `ui5-adaptive-input-${useId()}`
const invalid = ref(false)
const edited = ref<string | string[]>()
const type = computed(() => adaptiveText(props.element.type))
const fieldId = computed(() => adaptiveText(props.element.id))
const inputLabel = computed(() => adaptiveText(props.element.label ?? props.element.title ?? props.element.placeholder) || fieldId.value)
const multiple = computed(() => props.element.isMultiSelect === true)
const expanded = computed(() => props.element.style === 'expanded')
const defaultValue = computed(() => adaptiveText(props.element.value))
const value = computed(() => edited.value ?? (multiple.value ? defaultValue.value.split(',').filter(Boolean) : defaultValue.value))
const selection = computed({
  get: () => value.value,
  set: edit,
})
const required = computed(() => props.element.isRequired === true)
const onValue = computed(() => adaptiveText(props.element.valueOn ?? 'true'))
const offValue = computed(() => adaptiveText(props.element.valueOff ?? 'false'))
const choices = computed(() => adaptiveList(props.element.choices))
const textTypes: Record<string, string> = { email: 'email', tel: 'tel', url: 'url', password: 'password' }
const inputTypes: Record<string, string> = { 'Input.Number': 'number', 'Input.Date': 'date', 'Input.Time': 'time' }
const inputType = computed(() => inputTypes[type.value] ?? (Object.hasOwn(textTypes, adaptiveText(props.element.style)) ? textTypes[adaptiveText(props.element.style)] : 'text'))
const errorMessage = computed(() => adaptiveText(props.element.errorMessage))
const attributes = computed(() => ({
  'id': inputId,
  'class': 'ui5-adaptive-input-control',
  'name': fieldId.value,
  'data-adaptive-input': fieldId.value,
  'aria-invalid': invalid.value ? true : undefined,
  'aria-describedby': invalid.value && errorMessage.value ? `${inputId}-error` : undefined,
  'required': required.value,
}))
function edit(value: string | string[]) {
  edited.value = value
  invalid.value = false
}
function checkChoice(event: Event, key: string) {
  const checked = (event.target as HTMLInputElement).checked
  if (!multiple.value) {
    edit(key)
    return
  }
  const selected = Array.isArray(value.value) ? value.value : []
  edit(checked ? [...selected, key] : selected.filter(value => value !== key))
}
</script>

<template>
  <fieldset v-if="type === 'Input.ChoiceSet' && expanded" class="ui5-adaptive-input-group">
    <legend>{{ inputLabel }}</legend>
    <label v-for="(choice, index) in choices" :key="index">
      <input
        :type="multiple ? 'checkbox' : 'radio'"
        :name="inputId"
        :data-adaptive-input="fieldId"
        :value="adaptiveText(choice.value)"
        :checked="Array.isArray(value) ? value.includes(adaptiveText(choice.value)) : value === adaptiveText(choice.value)"
        :required="required && (!multiple || (Array.isArray(value) && !value.length && index === 0))"
        :aria-invalid="invalid || undefined"
        :aria-describedby="invalid && errorMessage ? `${inputId}-error` : undefined"
        @change="checkChoice($event, adaptiveText(choice.value))"
        @invalid="invalid = true"
      >
      {{ adaptiveText(choice.title) }}
    </label>
  </fieldset>
  <template v-else>
    <label :for="inputId">{{ inputLabel }}</label>
    <select
      v-if="type === 'Input.ChoiceSet'"
      v-model="selection"
      v-bind="attributes"
      :multiple="multiple"
      @change="invalid = false"
      @invalid="invalid = true"
    >
      <option v-if="!multiple" value="" disabled>
        {{ adaptiveText(element.placeholder) }}
      </option>
      <option v-for="(choice, index) in choices" :key="index" :value="adaptiveText(choice.value)">
        {{ adaptiveText(choice.title) }}
      </option>
    </select>
    <input
      v-else-if="type === 'Input.Toggle'"
      v-bind="attributes"
      type="checkbox"
      :value="onValue"
      :data-adaptive-off="offValue"
      :checked="value === onValue"
      @change="edit(($event.target as HTMLInputElement).checked ? onValue : offValue)"
      @invalid="invalid = true"
    >
    <textarea
      v-else-if="type === 'Input.Text' && element.isMultiline === true"
      v-bind="attributes"
      :value="value"
      :placeholder="adaptiveText(element.placeholder)"
      :maxlength="typeof element.maxLength === 'number' ? element.maxLength : undefined"
      @input="edit(($event.target as HTMLTextAreaElement).value)"
      @invalid="invalid = true"
    />
    <input
      v-else
      v-bind="attributes"
      :type="inputType"
      :value="value"
      :min="adaptiveText(element.min) || undefined"
      :max="adaptiveText(element.max) || undefined"
      :step="inputType === 'number' ? 'any' : undefined"
      :pattern="adaptiveText(element.regex) || undefined"
      :placeholder="adaptiveText(element.placeholder)"
      :maxlength="typeof element.maxLength === 'number' ? element.maxLength : undefined"
      @input="edit(($event.target as HTMLInputElement).value)"
      @invalid="invalid = true"
    >
  </template>
  <p v-if="invalid && errorMessage" :id="`${inputId}-error`" class="ui5-adaptive-input-error" role="alert">
    {{ errorMessage }}
  </p>
</template>

<style scoped>
.ui5-adaptive-input-control:not([type='checkbox']) {
  box-sizing: border-box;
  color: var(--sapField_TextColor, inherit);
  background: var(--sapField_Background, transparent);
  border: 1px solid var(--sapField_BorderColor, currentColor);
  border-radius: var(--sapField_BorderCornerRadius, 0.25rem);
  padding: 0.375rem 0.5rem;
  min-block-size: 2rem;
  max-inline-size: 100%;
  font: inherit;
}
.ui5-adaptive-input-control:focus-visible,
.ui5-adaptive-input-group input:focus-visible {
  outline: 2px solid var(--sapContent_FocusColor, currentColor);
  outline-offset: 2px;
}
.ui5-adaptive-input-control[aria-invalid='true'] {
  border-color: var(--sapField_InvalidColor, #aa0808);
}
label {
  margin-inline-end: 0.5rem;
}
.ui5-adaptive-input-group {
  border: 0;
  margin: 0;
  padding: 0;
}
.ui5-adaptive-input-group label {
  display: block;
}
.ui5-adaptive-input-error {
  color: var(--sapNegativeTextColor, #aa0808);
  margin-block: 0.25rem;
}
</style>
