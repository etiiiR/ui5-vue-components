Use **Select** for one choice from a fixed list. Use ComboBox when users should type to find a choice and MultiComboBox for multiple selections.

### Common API

| API                                               | Purpose                                                 |
| ------------------------------------------------- | ------------------------------------------------------- |
| `items`                                           | Strings or objects with stable `key` and display `text` |
| `v-model`                                         | Bind the selected key                                   |
| `enabled`, `editable`                             | Control availability and editing                        |
| `valueState`, `valueStateText`                    | Show and explain validation feedback                    |
| `getSelectedKey(): string`                        | Read the selected key through a template ref            |
| `setSelectedKey(key: string): Ui5SelectPublicApi` | Select a key through the exposed API                    |
| `focus(): void`                                   | Focus the control                                       |

### Vue and accessibility

Keep stable keys separate from translated labels. Replace UI5 `setSelectedKey` calls with a bound model where possible. Supply a visible associated label or `ariaLabel`. Explore disabled, grouped, secondary-value and validation stories below.

```vue
<script setup lang="ts">
import { Ui5Select } from '@ui5-vue/components'
import { ref } from 'vue'

const supplier = ref('1000')
const suppliers = [
  { key: '1000', text: 'Very Best Screens' },
  { key: '1001', text: 'Technocom' },
]
</script>

<template>
  <Ui5Select v-model="supplier" :items="suppliers" aria-label="Supplier" width="100%" />
  <p>Selected supplier key: {{ supplier }}</p>
</template>
```
