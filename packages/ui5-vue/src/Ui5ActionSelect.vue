<script setup lang="ts">
import Ui5Select from './Ui5Select.vue'

/**
 * sap.m.ActionSelect (deprecated, SAPUI5 1.153 ActionSelectRenderer): a sap.m.Select whose picker shows the `buttons`
 * (action buttons) below the items; the control has the sapMActionSelect class and its picker sapMActionSelectPicker.
 * Migration guidance in SAPUI5: use sap.m.Select.
 */
defineOptions({ inheritAttrs: false })
</script>

<template>
  <Ui5Select
    v-bind="$attrs"
    class="sapMActionSelect"
    picker-class="sapMActionSelectPicker sapMActionSelectPicker-CTX"
  >
    <template v-if="$slots.buttons" #pickerFooter>
      <slot name="buttons" />
    </template>
  </Ui5Select>
</template>
