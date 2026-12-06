<script setup lang="ts">
import type { Ui5CommandPaletteProps, Ui5PaletteCommand } from './ui5CommandPalette'
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, useId, useTemplateRef, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Dialog from './Ui5Dialog.vue'

const props = withDefaults(defineProps<Ui5CommandPaletteProps>(), {
  commands: () => [],
  title: 'Command palette',
  placeholder: 'Search commands or records',
  globalShortcut: true,
  maxResults: 30,
})
const emit = defineEmits<{ execute: [command: Ui5PaletteCommand] }>()
defineSlots<{ trigger?: (props: { open: () => void }) => unknown }>()
const open = defineModel<boolean>('open', { default: false })
const query = ref('')
const results = useTemplateRef<HTMLUListElement>('results')
const inputId = useId()
const listId = useId()
const activeId = ref<string>()
const recentIds = shallowRef<string[]>([])
const remoteCommands = shallowRef<readonly Ui5PaletteCommand[]>([])
const loading = ref(false)
const searchFailed = ref(false)

function normalize(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase()
}

const groups = computed(() => {
  const phrase = normalize(query.value.trim())
  const terms = phrase ? phrase.split(/\s+/) : []
  const available = new Map(props.commands.map(command => [command.id, command]))
  const remoteIds = new Set<string>()
  for (const command of remoteCommands.value) {
    if (!available.has(command.id)) {
      available.set(command.id, command)
      remoteIds.add(command.id)
    }
  }
  const matched = [...available.values()].flatMap((command) => {
    const label = normalize(command.label)
    const text = normalize([command.label, command.description, command.group, ...(command.keywords ?? [])].join(' '))
    if (!remoteIds.has(command.id) && !terms.every(term => text.includes(term)))
      return []
    return [{ command, rank: label === phrase ? 0 : label.startsWith(phrase) ? 1 : label.includes(phrase) ? 2 : 3 }]
  })
  matched.sort((first, second) => first.rank - second.rank)
  const recent = new Set(phrase ? [] : recentIds.value)
  const all = new Map<string, Ui5PaletteCommand[]>()
  for (const id of recent) {
    const command = available.get(id)
    if (command && !command.disabled) {
      const entries = all.get('Recent commands') ?? []
      all.set('Recent commands', [...entries, command])
    }
  }
  for (const { command } of matched) {
    if (recent.has(command.id) && !command.disabled)
      continue
    const group = command.group || 'Commands'
    const entries = all.get(group) ?? []
    all.set(group, [...entries, command])
  }
  let remaining = Number.isFinite(props.maxResults) ? Math.max(1, Math.floor(props.maxResults)) : 30
  return [...all].flatMap(([label, entries]) => {
    const commands = entries.slice(0, remaining)
    remaining -= commands.length
    return commands.length ? [{ label, commands }] : []
  })
})
const options = computed(() => groups.value.flatMap(group => group.commands))
const activeOption = computed(() => {
  const index = options.value.findIndex(command => command.id === activeId.value)
  return index >= 0 ? optionId(index) : undefined
})

function optionId(index: number) {
  return `${listId}-option-${index}`
}

watch(options, (commands) => {
  if (!commands.some(command => !command.disabled && command.id === activeId.value))
    activeId.value = commands.find(command => !command.disabled)?.id
}, { immediate: true })

watch([open, query, () => props.search], ([visible, value, provider], _, onCleanup) => {
  remoteCommands.value = []
  searchFailed.value = false
  loading.value = false
  if (!visible || !provider || !value.trim())
    return
  const controller = new AbortController()
  loading.value = true
  const timer = setTimeout(async () => {
    try {
      const commands = await provider(value.trim(), controller.signal)
      if (!controller.signal.aborted)
        remoteCommands.value = commands
    }
    catch {
      if (!controller.signal.aborted)
        searchFailed.value = true
    }
    finally {
      if (!controller.signal.aborted)
        loading.value = false
    }
  }, 150)
  onCleanup(() => {
    clearTimeout(timer)
    controller.abort()
  })
})

watch(open, (visible) => {
  if (!visible)
    query.value = ''
})

function execute(command: Ui5PaletteCommand) {
  if (command.disabled)
    return
  recentIds.value = [command.id, ...recentIds.value.filter(id => id !== command.id)].slice(0, 5)
  open.value = false
  emit('execute', command)
}

function handleKeys(event: KeyboardEvent) {
  if (event.isComposing)
    return
  const enabled = options.value.filter(command => !command.disabled)
  const index = enabled.findIndex(command => command.id === activeId.value)
  if (event.key === 'Enter') {
    event.preventDefault()
    const command = enabled[index]
    if (command)
      execute(command)
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
    return
  event.preventDefault()
  if (!enabled.length)
    return
  const next = index < 0 ? 0 : (index + (event.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length
  activeId.value = enabled[next]?.id
  void nextTick(() => results.value?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' }))
}

function globalKey(event: KeyboardEvent) {
  if (!props.globalShortcut || event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey)
    return
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    open.value = !open.value
  }
}
onMounted(() => window.addEventListener('keydown', globalKey))
onUnmounted(() => window.removeEventListener('keydown', globalKey))
</script>

<template>
  <slot name="trigger" :open="() => { open = true }">
    <Ui5Button text="Commands" icon="sap-icon://search" :aria-keyshortcuts="globalShortcut ? 'Control+K Meta+K' : undefined" @press="open = true" />
  </slot>
  <Ui5Dialog v-model:open="open" :title="title" :initial-focus="inputId" content-width="34rem" :horizontal-scrolling="false">
    <div class="ui5-command-palette">
      <input
        :id="inputId" v-model="query" type="text" role="combobox" class="ui5-command-palette__search"
        :placeholder="placeholder" :aria-label="placeholder" aria-autocomplete="list" autocomplete="off" spellcheck="false"
        :aria-expanded="open && options.length > 0" :aria-controls="listId" :aria-activedescendant="activeOption"
        @keydown="handleKeys"
      >
      <p v-if="loading" class="ui5-command-palette__status" role="status">
        Searching…
      </p>
      <p v-else-if="searchFailed" class="ui5-command-palette__status" role="status">
        Search results could not be loaded.
      </p>
      <p v-else-if="!options.length" class="ui5-command-palette__status" role="status">
        {{ query ? 'No matching commands.' : 'No commands are available.' }}
      </p>
      <ul :id="listId" ref="results" class="ui5-command-palette__results" role="listbox" aria-label="Commands">
        <li v-for="group in groups" :key="group.label" role="presentation">
          <div class="ui5-command-palette__group" aria-hidden="true">
            {{ group.label }}
          </div>
          <ul role="group" :aria-label="group.label">
            <li
              v-for="command in group.commands" :id="optionId(options.indexOf(command))" :key="command.id"
              role="option" class="ui5-command-palette__option"
              :aria-selected="activeId === command.id" :aria-disabled="command.disabled || undefined"
              @mousedown.prevent @click="execute(command)"
            >
              <span>
                <strong>{{ command.label }}</strong>
                <small v-if="command.description">{{ command.description }}</small>
              </span>
              <kbd v-if="command.shortcut">{{ command.shortcut }}</kbd>
            </li>
          </ul>
        </li>
      </ul>
    </div>
  </Ui5Dialog>
</template>

<style scoped>
.ui5-command-palette {
  padding: 1rem;
}
.ui5-command-palette__search {
  box-sizing: border-box;
  width: 100%;
  min-height: 2.5rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--sapField_BorderColor, #89919a);
  border-radius: 0.5rem;
  background: var(--sapField_Background, #fff);
  color: var(--sapField_TextColor, #131e29);
  font: inherit;
}
.ui5-command-palette__status {
  padding-inline: 0.5rem;
  color: var(--sapContent_LabelColor, #556b82);
}
.ui5-command-palette__results,
.ui5-command-palette__results ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ui5-command-palette__results {
  max-height: min(23rem, 55vh);
  overflow: auto;
  padding-block-start: 0.5rem;
}
.ui5-command-palette__group {
  padding: 0.65rem 0.5rem 0.35rem;
  font-size: 0.75rem;
  color: var(--sapContent_LabelColor, #556b82);
}
.ui5-command-palette__option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.6rem 0.5rem;
  border-radius: 0.375rem;
  cursor: pointer;
}
.ui5-command-palette__option[aria-selected='true'] {
  outline: 1px solid var(--sapContent_FocusColor, #0057d2);
  outline-offset: -1px;
  background: var(--sapList_SelectionBackgroundColor, #eaeff8);
}
.ui5-command-palette__option:hover {
  background: var(--sapList_Hover_Background, #f5f6f7);
}
.ui5-command-palette__option[aria-disabled='true'] {
  opacity: 0.65;
  cursor: default;
}
.ui5-command-palette__option small {
  display: block;
  margin-block-start: 0.25rem;
  color: var(--sapContent_LabelColor, #556b82);
}
.ui5-command-palette__option kbd {
  padding: 0.125rem 0.375rem;
  border: 1px solid var(--sapList_BorderColor, #d9d9d9);
  border-radius: 0.25rem;
  white-space: nowrap;
}
</style>
