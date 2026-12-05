Use **Grid Table** for desktop workflows with aligned columns and many records. Consider the responsive `sap.m/Table` for layouts that need mobile pop-in behavior.

### Common API

| API                                                       | Purpose                                         |
| --------------------------------------------------------- | ----------------------------------------------- |
| `rows`                                                    | Supply local row objects                        |
| `binding`                                                 | Supply an external list binding                 |
| `rowsPath`                                                | Bind through a model path                       |
| `columnDefinitions` or default slot                       | Define columns; choose one approach for a table |
| `Ui5TableColumn.property`                                 | Map a column to a row property                  |
| `Ui5TableColumn.label`                                    | Give the column a readable header               |
| `title`, `toolbar`, `extension`, `footer`, `noData` slots | Customize surrounding content                   |
| `rowAction` slot                                          | Receive `row`, `index`, and `bindingContext`    |

### Vue and data binding

Keep server state in the typed OData service or binding layer. Passing local `rows` does not make requests or implement server sorting. Preserve ETags, batch, CSRF and backend messages when connecting an OData binding. See the binding, selection, grouping and column-menu stories below; the TypeScript API section exposes the exact available contracts.

```vue
<script setup lang="ts">
import { Ui5GridTable, Ui5TableColumn } from '@ui5-vue/components'

const products = [
  { ID: 'HT-1000', Name: 'Notebook Basic 15' },
  { ID: 'HT-1001', Name: 'Notebook Basic 17' },
]
</script>

<template>
  <Ui5GridTable :rows="products">
    <Ui5TableColumn property="ID" label="Product ID" width="12rem" />
    <Ui5TableColumn property="Name" label="Product" width="24rem" />
  </Ui5GridTable>
</template>
```
