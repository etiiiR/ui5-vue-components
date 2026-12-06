<script setup lang="ts">
import type { EditorOptions } from '@tiptap/core'
import type { Ui5RichTextIcon } from './internal/ui5RichTextIcons'
import type { Ui5RichTextEditorProps } from './ui5RichTextEditor'
import { Editor } from '@tiptap/core'
import Image from '@tiptap/extension-image'
import TextAlign from '@tiptap/extension-text-align'
import { FontFamily, TextStyle } from '@tiptap/extension-text-style'
import StarterKit from '@tiptap/starter-kit'
import { useResizeObserver } from '@vueuse/core'
import DOMPurify from 'dompurify'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch, watchEffect } from 'vue'

import { ui5RichTextIcons } from './internal/ui5RichTextIcons'

const props = withDefaults(defineProps<Ui5RichTextEditorProps>(), {
  ariaLabel: 'Rich text editor',
  textDirection: 'Inherit',
  editable: true,
  showGroupFontStyle: true,
  showGroupTextAlign: true,
  showGroupStructure: true,
  showGroupClipboard: true,
  wrapping: true,
  sanitizeValue: true,
})
const emit = defineEmits<{
  'update:value': [value: string]
  'update:modelValue': [value: string]
  'change': [event: { newValue: string }]
  'ready': [editor: Editor]
  'readyRecurring': [editor: Editor]
  'beforeEditorInit': [settings: Partial<EditorOptions>]
}>()

const surface = useTemplateRef<HTMLElement>('surface')
const container = useTemplateRef<HTMLElement>('container')
const toolbarWidth = ref(Infinity)
const drawerOpen = ref(false)
useResizeObserver(container, ([entry]) => {
  if (entry)
    toolbarWidth.value = entry.contentRect.width
})

const editor = shallowRef<Editor>()
const revision = ref(0)
const currentValue = ref(props.modelValue ?? props.value ?? '')
const savedValue = ref(currentValue.value)
const urlEditor = ref<'link' | 'image'>()
const url = ref('')
const urlError = ref('')
const fonts = ['Arial', 'Georgia', 'Courier New', 'Times New Roman']

function clean(value: string) {
  return props.sanitizeValue ? DOMPurify.sanitize(value) : value
}

function serialize(instance: Editor) {
  return instance.isEmpty ? '' : instance.getHTML()
}

function synchronize(value: string) {
  const next = clean(value)
  if (next !== currentValue.value) {
    const instance = editor.value
    instance?.commands.setContent(next, { emitUpdate: false })
    currentValue.value = instance ? serialize(instance) : next
    savedValue.value = currentValue.value
  }
}

function commit() {
  if (currentValue.value === savedValue.value)
    return
  savedValue.value = currentValue.value
  emit('change', { newValue: currentValue.value })
}

onMounted(() => {
  if (container.value)
    toolbarWidth.value = container.value.clientWidth
  if (!surface.value)
    return
  const settings: Partial<EditorOptions> = {
    element: surface.value,
    extensions: [StarterKit.configure({ link: { openOnClick: false } }), TextAlign.configure({ types: ['paragraph', 'heading'] }), TextStyle, FontFamily, Image],
    content: clean(currentValue.value),
    editable: props.editable,
    onTransaction: () => { revision.value++ },
    onUpdate: ({ editor }) => {
      currentValue.value = serialize(editor)
      emit('update:modelValue', currentValue.value)
      emit('update:value', currentValue.value)
    },
    onBlur: commit,
  }
  emit('beforeEditorInit', settings)
  const instance = new Editor(settings)
  editor.value = instance
  currentValue.value = serialize(instance)
  savedValue.value = currentValue.value
  emit('ready', instance)
  emit('readyRecurring', instance)
})
onBeforeUnmount(() => editor.value?.destroy())
watch(() => props.modelValue ?? props.value, value => synchronize(value ?? ''))

watchEffect(() => {
  const instance = editor.value
  if (!instance)
    return
  instance.setEditable(props.editable, false)
  instance.setOptions({
    editorProps: {
      ...instance.options.editorProps,
      attributes: {
        'role': 'textbox',
        'aria-label': props.ariaLabel,
        'aria-multiline': 'true',
        'aria-required': String(props.required),
        'aria-readonly': String(!props.editable),
        'data-placeholder': props.placeholder ?? '',
      },
      transformPastedHTML: clean,
    },
  })
})

interface FormattingAction {
  icon: Ui5RichTextIcon
  label: string
  active?: boolean
  disabled?: boolean
  readOnly?: boolean
  run: () => void
}

interface FormattingGroup {
  key: string
  actions: FormattingAction[]
  font?: boolean
}

const groups = computed<(FormattingGroup | false)[]>(() => {
  // Tiptap's internal selection and active mark state change with each transaction.
  const instance = editor.value
  void revision.value
  if (!instance)
    return []

  return [
    props.showGroupFont && { key: 'font', actions: [], font: true },
    props.showGroupFontStyle && { key: 'style', actions: [
      { icon: 'bold', label: 'Bold', active: instance.isActive('bold'), run: () => instance.chain().focus().toggleBold().run() },
      { icon: 'italic', label: 'Italic', active: instance.isActive('italic'), run: () => instance.chain().focus().toggleItalic().run() },
      { icon: 'underline', label: 'Underline', active: instance.isActive('underline'), run: () => instance.chain().focus().toggleUnderline().run() },
      { icon: 'strike-through', label: 'Strikethrough', active: instance.isActive('strike'), run: () => instance.chain().focus().toggleStrike().run() },
    ] },
    props.showGroupClipboard && { key: 'clipboard', actions: [
      { icon: 'cut', label: 'Cut', run: () => copy(true) },
      { icon: 'copy', label: 'Copy', readOnly: true, run: () => copy() },
      { icon: 'paste', label: 'Paste', run: paste },
    ] },
    props.showGroupTextAlign && { key: 'alignment', actions: (['left', 'center', 'right', 'justify'] as const).map(alignment => ({
      icon: `align-${alignment}` as const,
      label: `Align ${alignment}`,
      active: instance.isActive({ textAlign: alignment }),
      run: () => instance.chain().focus().setTextAlign(alignment).run(),
    })) },
    props.showGroupStructure && { key: 'structure', actions: [
      { icon: 'unordered-list', label: 'Bullets', active: instance.isActive('bulletList'), run: () => instance.chain().focus().toggleBulletList().run() },
      { icon: 'ordered-list', label: 'Numbered list', active: instance.isActive('orderedList'), run: () => instance.chain().focus().toggleOrderedList().run() },
      { icon: 'outdent', label: 'Decrease indent', disabled: !instance.can().liftListItem('listItem'), run: () => instance.chain().focus().liftListItem('listItem').run() },
      { icon: 'indent', label: 'Increase indent', run: () => instance.chain().focus().sinkListItem('listItem').run() },
    ] },
    props.showGroupUndo && { key: 'history', actions: [
      { icon: 'undo', label: 'Undo', disabled: !instance.can().undo(), run: () => instance.chain().focus().undo().run() },
      { icon: 'redo', label: 'Redo', disabled: !instance.can().redo(), run: () => instance.chain().focus().redo().run() },
    ] },
    props.showGroupInsert && { key: 'image', actions: [
      { icon: 'image', label: 'Insert image', run: () => openUrlEditor('image') },
    ] },
    props.showGroupLink && { key: 'link', actions: [
      { icon: 'link', label: 'Edit link', run: () => openUrlEditor('link') },
    ] },
  ]
})

const toolbarRows = computed(() => {
  const available = toolbarWidth.value
  const all = groups.value.filter(group => group !== false)
  const widths = all.map(group => 24 + (group.font ? 140 : group.actions.length * 35))
  const combined = widths.reduce((total, width) => total + width, 0) - 1
  if (combined <= available)
    return [all, []]

  const main = []
  let remaining = available - 58
  for (const [index, group] of all.entries()) {
    remaining -= widths[index] ?? 0
    if (remaining < 0)
      break
    main.push(group)
  }
  return [main, all.slice(main.length)]
})

function chooseFont(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  const chain = editor.value?.chain().focus()
  if (value)
    chain?.setFontFamily(value).run()
  else
    chain?.unsetFontFamily().run()
}

function openUrlEditor(type: 'link' | 'image') {
  urlEditor.value = type
  url.value = type === 'link' ? editor.value?.getAttributes('link').href ?? '' : ''
  urlError.value = ''
}

function insertUrl() {
  let address = url.value.trim()
  if (address && props.prefixHttps && !/^[a-z][a-z\d+.-]*:/i.test(address) && !address.startsWith('/'))
    address = `https://${address}`
  const chain = editor.value?.chain().focus()
  if (urlEditor.value === 'link' && !address) {
    chain?.extendMarkRange('link').unsetLink().run()
  }
  else {
    if (!address || !/^https?:\/\/|^\/(?!\/)|^(?:mailto:|tel:)/i.test(address)) {
      urlError.value = 'Enter a valid URL.'
      return
    }
    if (urlEditor.value === 'link') {
      if (editor.value?.state.selection.empty && !editor.value.isActive('link'))
        chain?.insertContent({ type: 'text', text: address, marks: [{ type: 'link', attrs: { href: address } }] }).run()
      else
        chain?.extendMarkRange('link').setLink({ href: address }).run()
    }
    else if (/^https?:\/\/|^\/(?!\/)/i.test(address)) {
      chain?.setImage({ src: address }).run()
    }
    else {
      urlError.value = 'Enter an image URL.'
      return
    }
  }
  urlEditor.value = undefined
}

async function copy(cut = false) {
  const instance = editor.value
  if (!instance || !navigator.clipboard)
    return
  const { from, to } = instance.state.selection
  const text = instance.state.doc.textBetween(from, to, '\n')
  if (!text)
    return
  const written = await navigator.clipboard.writeText(text).then(() => true, () => false)
  if (!written)
    return
  if (cut && instance.state.selection.from === from && instance.state.selection.to === to)
    instance.chain().focus().deleteSelection().run()
}

async function paste() {
  const text = await navigator.clipboard?.readText().catch(() => undefined)
  if (text)
    editor.value?.chain().focus().insertContent({ type: 'text', text }).run()
}

const api = {
  getNativeApi: () => editor.value,
  getValue: () => currentValue.value,
  setValue(value: string) {
    synchronize(value)
    emit('update:modelValue', currentValue.value)
    emit('update:value', currentValue.value)
    return api
  },
  focus: () => editor.value?.commands.focus(),
  getFocusDomRef: () => editor.value?.view.dom ?? null,
}
defineExpose(api)
</script>

<template>
  <section ref="container" class="ui5-rich-text" :class="{ 'ui5-rich-text--nowrap': !wrapping }" :style="{ width, height }" :dir="textDirection === 'Inherit' ? undefined : textDirection.toLowerCase()">
    <div v-if="!customToolbar || editable" class="ui5-rich-text__toolbar" :role="editable ? 'toolbar' : undefined" :aria-label="editable ? 'Text formatting' : undefined">
      <slot v-if="customToolbar" name="toolbar" :editor="editor" />
      <template v-else>
        <div v-for="(row, index) in toolbarRows" v-show="index === 0 || drawerOpen" :key="index" class="ui5-rich-text__row">
          <div v-for="group in row" :key="group.key" class="ui5-rich-text__group">
            <select v-if="group.font" aria-label="Font" :disabled="!editable" @change="chooseFont">
              <option value="">
                Default
              </option>
              <option v-for="font in fonts" :key="font">
                {{ font }}
              </option>
            </select>
            <button
              v-for="action in group.actions" :key="action.icon" type="button" class="ui5-rich-text__action"
              :aria-label="action.label" :title="action.label" :aria-pressed="action.active"
              :disabled="action.disabled || (!editable && !action.readOnly)" @mousedown.prevent @click="action.run"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                <component :is="shape.tag" v-for="(shape, part) in ui5RichTextIcons[action.icon]" :key="part" v-bind="shape.attrs" />
              </svg>
            </button>
          </div>
          <div v-if="index === 0 && toolbarRows[1]?.length" class="ui5-rich-text__group">
            <button type="button" class="ui5-rich-text__action" aria-label="More text formatting" :aria-expanded="drawerOpen" @mousedown.prevent @click="drawerOpen = !drawerOpen">
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                <component :is="shape.tag" v-for="(shape, part) in ui5RichTextIcons['more-drawer']" :key="part" v-bind="shape.attrs" />
              </svg>
            </button>
          </div>
        </div>
      </template>
      <slot v-if="editable" name="customButtons" :editor="editor" />
    </div>
    <form v-if="urlEditor" class="ui5-rich-text__url" @submit.prevent="insertUrl">
      <label>URL <input v-model="url" type="text" inputmode="url"></label>
      <button type="submit">
        Apply
      </button>
      <button type="button" @click="urlEditor = undefined">
        Cancel
      </button>
      <span v-if="urlError" role="alert">{{ urlError }}</span>
    </form>
    <div ref="surface" class="ui5-rich-text__surface" />
    <slot name="footer" />
  </section>
</template>

<style>
.ui5-rich-text {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  min-height: 200px;
  border: 2px solid #eee;
  overflow: hidden;
  background: white;
  color: #222f3e;
}

.ui5-rich-text__toolbar {
  position: relative;
  display: grid;
  z-index: 2;
  background: white;
  box-shadow:
    0 2px 2px -2px rgba(34, 47, 62, 0.1),
    0 8px 8px -4px rgba(34, 47, 62, 0.07);
}

.ui5-rich-text__row,
.ui5-rich-text__group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.ui5-rich-text__row {
  transform: perspective(1px);
}

.ui5-rich-text__row:empty {
  display: none;
}

.ui5-rich-text__group {
  padding-inline: 12px 11px;
}

.ui5-rich-text__group:not(:last-child) {
  border-inline-end: 1px solid transparent;
}

.ui5-rich-text__action {
  display: grid;
  place-items: center;
  width: 34px;
  height: 28px;
  margin: 6px 1px 5px 0;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: white;
  color: inherit;
  cursor: pointer;
}

.ui5-rich-text__action svg {
  fill: currentColor;
}

.ui5-rich-text__action:disabled {
  color: rgb(34 47 62 / 50%);
  cursor: default;
}

.ui5-rich-text__action[aria-pressed='true'],
.ui5-rich-text__action[aria-expanded='true'] {
  color: #222f3e;
  background: #a6ccf7;
}

.ui5-rich-text__action[aria-pressed='true']:disabled svg {
  fill: #647d9a;
}

.ui5-rich-text__action:not(:disabled):hover {
  background: #cce2fa;
}

.ui5-rich-text__group select {
  width: 140px;
  margin-block: 6px 5px;
  height: 28px;
}

.ui5-rich-text__url {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
}

.ui5-rich-text__surface {
  flex: 1;
  overflow: auto;
}

.ui5-rich-text__surface .tiptap {
  box-sizing: border-box;
  min-height: 100%;
  padding: 16px;
  color: #1d2d3e;
  font-family:
    -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue',
    sans-serif;
  font-size: 16px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.ui5-rich-text__surface .tiptap:focus-visible {
  outline: 2px solid var(--sapContent_FocusColor, #0057d2);
  outline-offset: -2px;
}
.ui5-rich-text__surface .tiptap > :first-child {
  margin-block-start: 0;
}
.ui5-rich-text__surface .tiptap img {
  max-width: 100%;
}
.ui5-rich-text__surface .tiptap:has(> p:only-child > br.ProseMirror-trailingBreak)::before {
  content: attr(data-placeholder);
  color: var(--sapField_PlaceholderTextColor, #475e75);
  pointer-events: none;
  position: absolute;
}
.ui5-rich-text--nowrap .tiptap {
  white-space: pre;
}
</style>
