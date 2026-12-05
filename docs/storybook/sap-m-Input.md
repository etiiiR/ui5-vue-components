Use **Input** for a single editable value. Use suggestions to help users find known values, or value help for a separate selection workflow. Use TextArea for multiline text and Select for a fixed choice list.

### Common API

| API                                  | Purpose                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------- |
| `v-model`                            | Bind the string value (`modelValue` / `update:modelValue`)                      |
| `valueLiveUpdate`                    | Update the bound value during typing                                            |
| `valueState`, `valueStateText`       | Explain validation errors or warnings                                           |
| `showValueHelp`, `@valueHelpRequest` | Request a value-help workflow                                                   |
| `@liveChange`                        | Payload includes `value`, optional `escPressed` and `previousValue`             |
| `@submit`                            | Payload includes `value` when the user submits                                  |
| `@suggest`                           | Payload includes `suggestValue`; load or filter suggestions in your application |

### Vue and accessibility

Replace UI5 property binding with `v-model`. Keep validation and backend requests in a composable or service. Give the field a visible associated label or `ariaLabel`. Use the validation, suggestion and value-help stories below to explore these behaviors.

```vue
<script setup lang="ts">
import { Ui5Input } from '@ui5-vue/components'
import { computed, ref } from 'vue'

const product = ref('')
const invalid = computed(() => product.value.length > 0 && product.value.length < 3)
</script>

<template>
  <Ui5Input
    v-model="product"
    aria-label="Product ID"
    placeholder="Enter at least 3 characters"
    :value-live-update="true"
    :value-state="invalid ? 'Error' : 'None'"
    :value-state-text="invalid ? 'Enter at least 3 characters.' : ''"
  />
</template>
```
