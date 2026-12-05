# sap.m.Popover → Vue

Reference: SAPUI5 1.153.0 `sap/m/Popover-dbg.js` and the generated public metadata contract. The component uses native Vue rendering and Teleport; it does not require the SAPUI5 runtime.

| SAP contract                                                                  | Vue mapping                                                                                                |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| placement, showHeader, title, titleAlignment, modal                           | Same-name typed props and exposed getters/setters                                                          |
| offsetX/Y, showArrow, resizable, contentWidth/MinWidth/Height, maxHeight      | Same-name props, setters and `update:*` events                                                             |
| verticalScrolling, horizontalScrolling                                        | Same-name props and setters                                                                                |
| deprecated enableScrolling                                                    | Setter updates both scroll directions                                                                      |
| deprecated bounce                                                             | Retained property; no behavior, matching SAP                                                               |
| content                                                                       | Default slot, VNode array prop, add/insert/remove/destroy methods                                          |
| customHeader, subHeader, footer, beginButton, endButton                       | Named slots or VNode props, getters/setters/destroy methods                                                |
| initialFocus                                                                  | Target ID or HTMLElement; getter/setter/destroy method                                                     |
| deprecated leftButton/rightButton                                             | Associations mapped to begin/end button aggregations                                                       |
| ariaLabelledBy, ariaDescribedBy                                               | ID arrays; get/add/remove/removeAll methods and update events                                              |
| beforeOpen, afterOpen, beforeClose, afterClose                                | Emits plus attach/detach/fire methods; explicit fire methods notify listeners without changing popup state |
| openBy, close, isOpen                                                         | Exposed methods; Vue also provides `v-model:open`                                                          |
| visible, tooltip, field groups, models/context, style classes, browser events | Existing inherited Vue APIs                                                                                |
| busy, blocked, busyIndicatorDelay/Size                                        | Props, update events, exposed getters/setters; cancellable delayed busy overlay                            |
| getProperty/setProperty/resetProperty                                         | Route through typed property getters/setters with default and basic type validation                        |
| generic association and event operations                                      | Association accessors; generic attach/detach/once/fire with listener context and data                      |
| bindProperty/unbindProperty                                                   | Native model property bindings, named models, formatting, OneTime/OneWay/TwoWay and cleanup                |
| bindAggregation/unbindAggregation                                             | Content list binding through a VNode factory or cloned VNode template with scoped row context              |
| bindObject/bindContext/bindElement                                            | Context binding aliases; relative paths retain the explicit base context, restored on unbind               |
| customData, dependents, dragDropConfig                                        | Independent collections with typed generic and named mutation methods                                      |
| data                                                                          | Key/value storage through custom data; opt-in safe `data-*` attributes                                     |
| inherited validation/error/model-context events                               | Named and generic attach/detach/fire methods, data and listener context                                    |
| addEventDelegate/removeEventDelegate                                          | DOM event delegates and Vue before/after update hooks with cleanup                                         |
| focus, focus info, field help and field group lookup                          | Native element focus, association IDs and Vue descendant handles                                           |
| applySettings, isPropertyInitial, reflection                                  | Validated properties, aggregations, associations, events and model settings                                |
| clone                                                                         | New Vue VNode with copied settings, owned models, independent binding subscriptions and suffixed IDs       |
| destroy/isDestroyed                                                           | Dispose owned bindings, collections and listeners; cancel pending popup lifecycle work                     |
| construction/placeAt                                                          | `mountUi5Popover(target, props)` returns `{ control, unmount }`; Vue owns the host                         |
| getParent/getEventingParent                                                   | Exposed API of the Vue component parent                                                                    |
| rerender                                                                      | Vue schedules a component update                                                                           |

Vue setters update local state and emit `update:*`. Use `v-model` to synchronize a parent value. Obtain the SAP-style method surface through a template ref typed as `Ui5PopoverPublicApi`.

## Native Vue boundary

The runtime audit checks actual callable public methods against SAPUI5 1.153.0. All audited names exist except `placeAt`, explicitly replaced by the Vue mounting helper. Shared framework metadata also lists private methods (`getUIArea`, `setParent`, `updateBindings`) and optional protected hooks (`getAccessibilityInfo`); those do not require legacy adapters. Vue provides component ownership, rendering and lifecycle.

Content and clone results are VNodes. Dependent objects may provide their own `clone(suffix)`; VNodes are cloned, while other opaque application objects retain their identity. Drag/drop configuration is stored as native configuration, with application behavior supplied through Vue handlers rather than the UI5 drag/drop runtime. See [verification results](sap-m-popover-verification.md).
