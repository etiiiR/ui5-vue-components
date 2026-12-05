# `sap.ui.layout.form.Form`

Compose `Ui5Form`, `Ui5FormContainer` and `Ui5FormElement` with the Vue controls used by the application. A form owns its layout and edit state. Each element associates its label with its first field, and a container can have a title and optional expansion.

Implementation: `packages/ui5-vue/src/Ui5Form.vue`.

## Layouts

| Layout config `type` | Layout settings | Per-item layout data |
| --- | --- | --- |
| `ColumnLayout` | `columnsM`, `columnsL`, `columnsXL`, `labelCellsLarge`, `emptyCellsLarge` | `Ui5ColumnContainerData`, `Ui5ColumnElementData` |
| `ResponsiveGridLayout` | Responsive columns, breakpoints, label spans, empty spans and single-container sizing | `Ui5GridData` on containers, labels and fields |
| `GridLayout` | `singleColumn` | `Ui5GridContainerData.halfGrid` and `Ui5GridElementData.hCells` / `vCells` |
| `ResponsiveLayout` | Form background design | `Ui5ResponsiveFlowLayoutData` on containers, elements and fields |

Set `layoutData` on a form container or field and `labelLayoutData` on its form element. Use the `label` slot when the label needs its own control. `Ui5SemanticFormElement` presents related values together in display mode and renders the supplied fields in edit mode.

```vue
<script setup lang="ts">
import type { Ui5ColumnLayout } from '@ui5-vue/components'
import { Ui5Form, Ui5FormContainer, Ui5FormElement, Ui5Input } from '@ui5-vue/components'

const layout: Ui5ColumnLayout = { type: 'ColumnLayout', columnsM: 2, columnsL: 3 }
</script>

<template>
  <Ui5Form title="Order details" :layout="layout" editable>
    <Ui5FormContainer title="Customer">
      <Ui5FormElement label="Name">
        <Ui5Input value="Lina Keller" />
      </Ui5FormElement>
    </Ui5FormContainer>
  </Ui5Form>
</template>
```

The **sap.ui.layout / Form** Storybook stories show all four layouts and semantic fields. [SAPUI5 1.153 form API inventory](https://ui5.sap.com/1.153.0/test-resources/sap/ui/layout/designtime/api.json)
