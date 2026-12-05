<script setup lang="ts">
import type { Ui5TreeTableNode } from '../ui5TreeTable'
import type { useUi5TreeTable } from '../useUi5TreeTable'
import Ui5Button from '../Ui5Button.vue'

const props = defineProps<{ tree: ReturnType<typeof useUi5TreeTable>, labelProperty?: string }>()
function nodeLabel(node: Ui5TreeTableNode) {
  return String((props.labelProperty ? node.row[props.labelProperty] : undefined) ?? node.key)
}
</script>

<template>
  <div v-if="tree.pageable.value.length || tree.errors.value.length || tree.requests.size > 0" class="ui5-tree-table-loading">
    <p v-if="tree.requests.size > 0" role="status">
      Loading rows…
    </p>
    <template v-for="{ key, cause, node } in tree.errors.value" :key="key ?? '__root__'">
      <p role="alert">
        {{ cause instanceof Error ? cause.message : String(cause) }}
      </p>
      <Ui5Button :text="node ? `Retry loading ${nodeLabel(node)}` : 'Retry loading rows'" @press="tree.load(node, tree.pageable.value.some(page => page.key === key))" />
    </template>
    <template v-for="{ key, node } in tree.pageable.value" :key="key ?? '__root__'">
      <Ui5Button
        v-if="!tree.errors.value.some(error => error.key === key)"
        :text="node ? `Load more in ${nodeLabel(node)}` : 'Load more rows'"
        :enabled="!tree.requests.has(key)"
        @press="tree.load(node, true)"
      />
    </template>
  </div>
</template>
