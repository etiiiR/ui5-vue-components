Use `Ui5RadialMenu` for actions on a record or work surface. Right-click to open the wheel at the pointer. Hovering over a slice previews its action in the center.

### Common API

Pass `items` with an `id` and `label` for each action. Use `icon` for a SAP icon name or URI, `disabled` for unavailable actions, and `children` for submenus. IDs must be unique within each menu level. The `select` event emits `{ item, path }` for the chosen action. For example, choosing PDF under Export produces `['export', 'pdf']`.

The default trigger is a **Quick actions** button. For a custom trigger, bind `triggerProps` to the visible button and attach `openContextMenu` to the record’s `contextmenu` event. A template ref can also open the menu at client coordinates with `openAt({ x, y }, opener)` or center it on an element with `openBy(opener)`.

### Density and keyboard controls

| Density             | Layout                                                             |
| ------------------- | ------------------------------------------------------------------ |
| `Inherit` (default) | Follows the nearest UI5 density class when the menu opens.         |
| `Cozy`              | Up to 360 px in diameter with roomier spacing.                     |
| `Compact`           | Up to 288 px in diameter with smaller icons and tighter list rows. |

The menu switches to a scrollable list when the viewport is too small for the wheel or the current level has more than eight actions.

From the trigger, press **Enter**, **Space**, **Down Arrow**, or **Shift+F10** to open. Use the **arrow keys** to move between actions, **Home** or **End** to jump, and **Enter** or **Space** to select. **Escape** returns to the parent menu or closes the top level and restores focus to the opener. **Tab** dismisses the menu and continues keyboard navigation.

```vue
<script setup lang="ts">
import type { Ui5RadialMenuItem, Ui5RadialMenuSelectEvent } from '@ui5-vue/components'
import { Ui5RadialMenu } from '@ui5-vue/components'
import { ref } from 'vue'

const items: Ui5RadialMenuItem[] = [
  { id: 'open', label: 'Open order', icon: 'document-text' },
  { id: 'edit', label: 'Edit order', icon: 'edit' },
  {
    id: 'export',
    label: 'Export',
    icon: 'download',
    children: [{ id: 'pdf', label: 'Export PDF', icon: 'pdf-attachment' }],
  },
]

const selected = ref('')
function onSelect({ item }: Ui5RadialMenuSelectEvent) {
  selected.value = item.label
}
</script>

<template>
  <Ui5RadialMenu :items="items" label="Order actions" density="Compact" @select="onSelect">
    <template #trigger="{ triggerProps, openContextMenu }">
      <article tabindex="-1" @contextmenu="openContextMenu">
        <h2>Purchase order 4500027810</h2>
        <button type="button" v-bind="triggerProps">
          Quick actions
        </button>
      </article>
    </template>
  </Ui5RadialMenu>
  <p role="status">
    {{ selected }}
  </p>
</template>
```
