# `sap.m.Switch` mapping

`Ui5Switch` follows the pinned OpenUI5 1.153 `sap.m.Switch` contract. Component-specific metadata and types live in `packages/ui5-vue/src/ui5SwitchMetadata.ts` and `packages/ui5-vue/src/ui5Switch.ts`; the rendered control and public API are in `packages/ui5-vue/src/Ui5Switch.vue`.

| OpenUI5 property | Vue prop / model          | Type                          | Default     |
| ---------------- | ------------------------- | ----------------------------- | ----------- |
| `state`          | `state` / `v-model:state` | `boolean`                     | `false`     |
| `customTextOn`   | `customTextOn`            | `string`                      | `''`        |
| `customTextOff`  | `customTextOff`           | `string`                      | `''`        |
| `enabled`        | `enabled`                 | `boolean`                     | `true`      |
| `name`           | `name`                    | `string`                      | `''`        |
| `type`           | `type`                    | `'Default' \| 'AcceptReject'` | `'Default'` |
| `editable`       | `editable`                | `boolean`                     | `true`      |

The OpenUI5 `change` event maps to `change`, with `event.parameters.state` carrying the new boolean state. The `ariaLabelledBy` association maps to `ariaLabelledBy` and `v-model:ariaLabelledBy`. Inherited `sap.ui.core.Control` and `sap.ui.base.ManagedObject` APIs are exposed through the shared control base; `getAccessibilityInfo` is implemented by the switch.

The control also implements `sap.ui.core.IFormContent`, `sap.m.IOverflowToolbarContent`, and `sap.m.IToolbarInteractiveControl`. Use the `ToolbarComposition` and `OverflowToolbarComposition` stories to see those integrations. `TailwindOverride` demonstrates consumer utility classes on the control root.
