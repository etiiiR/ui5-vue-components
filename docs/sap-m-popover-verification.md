# Popover verification

Reference: SAPUI5 Horizon 1.153.0, same Edge session, device scale 1.

| Comparison                                                   | Cases | Result                                      |
| ------------------------------------------------------------ | ----: | ------------------------------------------- |
| All 15 placement preferences, cozy/compact, LTR              |    30 | Zero differing pixels and matching geometry |
| All 15 placement preferences, cozy/compact, RTL              |    30 | Zero differing pixels and matching geometry |
| 320×600 viewport, Right/Left/Top/Bottom/Auto, both densities |    10 | Zero differing pixels and matching geometry |
| Custom header, both densities                                |     2 | Zero differing pixels and matching geometry |

`scripts/test-popover-pixels.mjs` compares screenshots with the pinned SAP runtime. Set `UI5_STORYBOOK_URL=http://127.0.0.1:6006`. Additional runs used `UI5_POPOVER_DIRECTION=rtl`, `UI5_POPOVER_VIEWPORT=320x600` with the five placements above, and `UI5_POPOVER_CUSTOM_HEADER_ONLY=1`.

63 focused tests pass across Popover, ResponsivePopover and MessagePopover. They cover opening/closing, Escape and focus restoration, Tab cycling, modal behavior, resizing, scrolling, metadata, property and aggregation APIs, ARIA associations, model/context and binding cleanup, relative object paths, templates/factories, events, busy/blocked state, collections, delegates, settings, VNode cloning, destruction and native Vue mounting.

`pnpm test:popover-types` checks the component and regression tests without unrelated application files. The full project typecheck was attempted and exhausted Node's default 4 GB heap; it is not a passing project gate.

`pnpm test:popover-package` builds the actual distributable and runs an isolated package consumer. It checks public TypeScript imports, runtime exports, JSON model binding, Teleport opening/closing, busy rendering and packaged CSS/font references. It passed. This verifies Popover's package contract; it does not assert that the broader all-control consumer suite passes.

`UI5_POPOVER_API_AUDIT=1` additionally compares callable public methods from the pinned runtime with the Vue exposed API. Only `placeAt` differs by name; `mountUi5Popover()` provides native Vue hosting. Private UI5 ownership methods and optional protected hooks are excluded from this public contract. The mapping document records native lifecycle and clone semantics.
