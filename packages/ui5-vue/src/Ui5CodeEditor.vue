<script setup lang="ts">
import type { Ace } from 'ace-builds'
import type { Ui5AceLanguageTools } from './internal/ui5Ace'
import type { Ui5CodeEditorChangeEvent, Ui5CodeEditorCompleter, Ui5CodeEditorEvent, Ui5CodeEditorLiveChangeEvent, Ui5CodeEditorProps } from './ui5CodeEditor'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, shallowRef, useId, useTemplateRef, watch, watchEffect } from 'vue'
import { loadUi5Ace, prepareUi5AceWorker } from './internal/ui5Ace'
import { ui5CodeEditorMetadata } from './ui5CodeEditorMetadata'
import { withUi5ControlBase } from './ui5ControlBase'
import './ui5CodeEditor.css'

const props = withDefaults(defineProps<Ui5CodeEditorProps>(), {
  type: 'javascript',
  width: '100%',
  height: '100%',
  editable: true,
  lineNumbers: true,
  valueSelection: false,
  maxLines: 0,
  colorTheme: 'default',
  syntaxHints: true,
})
const emit = defineEmits<{
  'update:value': [value: string]
  'update:modelValue': [value: string]
  'change': [event: Ui5CodeEditorChangeEvent]
  'liveChange': [event: Ui5CodeEditorLiveChangeEvent]
  'ready': [editor: Ace.Editor]
}>()

const generatedId = useId()
const id = computed(() => props.id ?? `ui5-code-editor-${generatedId}`)
const root = useTemplateRef<HTMLElement>('root')
const editorHost = useTemplateRef<HTMLElement>('editorHost')
const editor = shallowRef<Ace.Editor>()
const committedValue = shallowRef(props.modelValue ?? props.value ?? '')
const overrides = shallowRef<Partial<Ui5CodeEditorProps>>({})
const settings = computed(() => ({ ...props, ...overrides.value }))
const customCompleters: Ace.Completer[] = []
let resizeObserver: ResizeObserver | undefined
let engine: Awaited<ReturnType<typeof loadUi5Ace>> | undefined
let applyingValue = false

function syncValue(value: string) {
  const instance = editor.value
  if (!instance || instance.getValue() === value)
    return
  applyingValue = true
  try {
    instance.setValue(value, settings.value.valueSelection ? undefined : -1)
  }
  finally {
    applyingValue = false
  }
}

watch(() => props.modelValue ?? props.value, (value) => {
  const next = value ?? ''
  if (next !== editor.value?.getValue()) {
    committedValue.value = next
    syncValue(next)
  }
})

function updateSyntaxHints(instance: Ace.Editor) {
  const { type, syntaxHints } = settings.value
  if (!engine || !syntaxHints || !instance.isFocused()) {
    instance.session.setUseWorker(false)
    return
  }
  void prepareUi5AceWorker(engine, type).then((prepared) => {
    if (instance === editor.value && instance.isFocused() && settings.value.type === type && settings.value.syntaxHints)
      instance.session.setUseWorker(prepared)
  })
}

watchEffect(() => {
  const instance = editor.value
  const options = settings.value
  if (!instance)
    return
  instance.setReadOnly(!options.editable)
  instance.renderer.setShowGutter(options.lineNumbers)
  instance.setOption('maxLines', options.height === 'auto' ? options.maxLines || Infinity : 0)
  instance.session.setMode(`ace/mode/${options.type}`)
  instance.setTheme(`ace/theme/${options.colorTheme === 'default' ? 'ui5_horizon' : options.colorTheme}`)
  updateSyntaxHints(instance)
  instance.resize()
}, { flush: 'post' })

function createEvent<Parameters>(type: Ui5CodeEditorEvent<Parameters>['type'], parameters: Parameters): Ui5CodeEditorEvent<Parameters> {
  const values = Object.freeze(parameters)
  return { type, parameters: values, getId: () => type, getParameter: name => values[name], getParameters: () => values }
}

onMounted(async () => {
  engine = await loadUi5Ace()
  if (!editorHost.value)
    return
  const instance = engine.edit(editorHost.value, {
    enableBasicAutocompletion: true,
    enableLiveAutocompletion: true,
    enableSnippets: true,
    enableKeyboardAccessibility: true,
  })
  const textInput = editorHost.value.querySelector<HTMLTextAreaElement>('.ace_text-input')
  if (textInput)
    textInput.id = `${id.value}-editor-textarea`
  instance.session.setUseWorker(false)
  instance.session.setUseWrapMode(true)
  const languageTools = engine.require('ace/ext/language_tools') as Ui5AceLanguageTools
  instance.completers = [...Object.values(languageTools).filter((value): value is Ace.Completer => typeof value?.getCompletions === 'function'), ...customCompleters]
  editor.value = instance
  syncValue(committedValue.value)
  instance.on('change', (delta) => {
    if (applyingValue || !settings.value.editable)
      return
    const value = instance.getValue()
    emit('update:modelValue', value)
    emit('liveChange', createEvent('liveChange', { value, editorEvent: delta }))
  })
  instance.on('focus', () => updateSyntaxHints(instance))
  instance.on('blur', () => {
    instance.session.setUseWorker(false)
    const oldValue = committedValue.value
    const value = instance.getValue()
    if (value !== oldValue && settings.value.editable) {
      committedValue.value = value
      emit('update:value', value)
      emit('change', createEvent('change', { value, oldValue }))
    }
  })
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => instance.resize())
    resizeObserver.observe(editorHost.value)
  }
  emit('ready', instance)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  const instance = editor.value
  editor.value = undefined
  instance?.session.setUseWorker(false)
  instance?.destroy()
})

function setValue(value: string) {
  committedValue.value = value
  syncValue(value)
  emit('update:modelValue', value)
  emit('update:value', value)
  return api
}

const optionKeys = ['type', 'width', 'height', 'editable', 'lineNumbers', 'valueSelection', 'maxLines', 'colorTheme', 'syntaxHints'] as const
type Option = typeof optionKeys[number]
function setOption<Key extends Option>(key: Key, value: Ui5CodeEditorProps[Key]) {
  overrides.value = { ...overrides.value, [key]: value }
  return api
}
for (const key of optionKeys) {
  watch(() => props[key], () => {
    const next = { ...overrides.value }
    delete next[key]
    overrides.value = next
  })
}

const api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getIdForLabel: () => `${id.value}-editor-textarea`,
  getFocusDomRef: () => editorHost.value?.querySelector<HTMLTextAreaElement>('.ace_text-input') ?? null,
  focus: () => editor.value?.focus(),
  getAceEditor: () => editor.value,
  getValue: () => committedValue.value,
  getCurrentValue: () => editor.value?.getValue() ?? committedValue.value,
  setValue,
  getType: () => settings.value.type,
  setType: (value: string) => setOption('type', value),
  getWidth: () => settings.value.width,
  setWidth: (value: string) => setOption('width', value),
  getHeight: () => settings.value.height,
  setHeight: (value: string) => setOption('height', value),
  getEditable: () => settings.value.editable,
  setEditable: (value: boolean) => setOption('editable', value),
  getLineNumbers: () => settings.value.lineNumbers,
  setLineNumbers: (value: boolean) => setOption('lineNumbers', value),
  getValueSelection: () => settings.value.valueSelection,
  setValueSelection: (value: boolean) => setOption('valueSelection', value),
  getMaxLines: () => settings.value.maxLines,
  setMaxLines: (value: number) => setOption('maxLines', value),
  getColorTheme: () => settings.value.colorTheme,
  setColorTheme: (value: string) => setOption('colorTheme', value),
  getSyntaxHints: () => settings.value.syntaxHints,
  setSyntaxHints: (value: boolean) => setOption('syntaxHints', value),
  addCustomCompleter(completer: Ui5CodeEditorCompleter) {
    const aceCompleter: Ace.Completer = {
      getCompletions: (_editor, _session, oPos, sPrefix, callback) => completer.getCompletions(callback, { oPos, sPrefix }),
    }
    customCompleters.push(aceCompleter)
    editor.value?.completers.push(aceCompleter)
  },
  prettyPrint() {
    const instance = editor.value
    if (instance)
      (engine?.require('ace/ext/beautify') as { beautify: (session: Ace.EditSession) => void }).beautify(instance.session)
  },
}
defineExpose(withUi5ControlBase(api, ui5CodeEditorMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    :id="id"
    ref="root"
    class="sapCEd"
    :class="{ sapCEdThemeDefault: settings.colorTheme === 'default' }"
    :style="{ width: settings.width, height: settings.height }"
    :data-sap-ui-syntaxhints="settings.syntaxHints"
    role="application"
    aria-roledescription="Code Editor"
    :title="tooltip"
  >
    <div :id="`${id}-editor`" ref="editorHost" style="width: 100%; height: 100%" />
  </div>
</template>
