Use **Button** to trigger an action. Use `Emphasized` for the primary action, `Transparent` for a secondary action, and `enabled=false` while an action is unavailable. Icon-only buttons need an accessible name.

### Common API

| API                                          | Purpose                                                     |
| -------------------------------------------- | ----------------------------------------------------------- |
| `text`, `icon`, `type`                       | Caption, SAP icon URI and visual treatment                  |
| `enabled`, `busy`                            | Availability and progress indication                        |
| `@press`                                     | Run the action; prefer this over the deprecated `tap` event |
| `getText(): string`                          | Read the current caption through a template ref             |
| `setText(value: string): Ui5ButtonPublicApi` | Set the caption; prefer a reactive prop in Vue applications |
| `focus(): void`                              | Move keyboard focus through the exposed API                 |

### Vue and accessibility

Replace UI5 `attachPress` with `@press`. Keep action state in your application. Use visible text or `ariaLabel` for an icon-only button. Try the icon, disabled and keyboard stories below; use the density toolbar to compare cozy and compact rendering.

```vue
<script setup lang="ts">
import { Ui5Button } from '@ui5-vue/components'
import { ref } from 'vue'

const saved = ref(false)
function save() {
  saved.value = true
}
</script>

<template>
  <Ui5Button text="Save" type="Emphasized" icon="sap-icon://save" @press="save" />
  <p role="status">
    {{ saved ? 'Saved' : 'Changes pending' }}
  </p>
</template>
```
