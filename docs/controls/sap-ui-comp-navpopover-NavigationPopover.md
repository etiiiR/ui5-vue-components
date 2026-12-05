# `sap.ui.comp.navpopover.NavigationPopover` → `Ui5NavigationPopover`

Generated from the pinned SAPUI5 1.153 metadata (`packages/ui5-vue/src/ui5NavigationPopoverMetadata.ts`) and the compiled Vue component (`packages/ui5-vue/src/Ui5NavigationPopover.vue`). Regenerate with `pnpm docs:controls`.

Inherits from `sap.m.ResponsivePopover`. Rendering is native Vue; no SAPUI5 runtime is required.

## Properties

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `semanticObjectName` (deprecated) | `string` | `''` | ref API `getSemanticObjectName()` / `setSemanticObjectName()` |
| `semanticAttributes` (deprecated) | `object` | `null` | ref API `getSemanticAttributes()` / `setSemanticAttributes()` |
| `appStateKey` (deprecated) | `string` | `''` | ref API `getAppStateKey()` / `setAppStateKey()` |
| `mainNavigationId` | `string` | `''` | prop `mainNavigationId`, `v-model:mainNavigationId` |
| `availableActionsPersonalizationText` | `string` | — | prop `availableActionsPersonalizationText` |

<details><summary>Inherited properties</summary>

| SAPUI5 property | Type | Default | Vue binding |
| --- | --- | --- | --- |
| `blocked` (deprecated since 1.69) | `boolean` | `false` | ref API `getBlocked()` / `setBlocked()` |
| `busy` | `boolean` | `false` | ref API `getBusy()` / `setBusy()` |
| `busyIndicatorDelay` | `int` | `1000` | ref API `getBusyIndicatorDelay()` / `setBusyIndicatorDelay()` |
| `busyIndicatorSize` | `sap.ui.core.BusyIndicatorSize` | `'Medium'` | ref API `getBusyIndicatorSize()` / `setBusyIndicatorSize()` |
| `visible` | `boolean` | `true` | ref API `getVisible()` / `setVisible()` |
| `fieldGroupIds` | `string[]` | `[]` | ref API `getFieldGroupIds()` / `setFieldGroupIds()` |
| `placement` | `sap.m.PlacementType` | `'Right'` | ref API `getPlacement()` / `setPlacement()` |
| `showHeader` | `boolean` | `true` | ref API `getShowHeader()` / `setShowHeader()` |
| `title` | `string` | `''` | ref API `getTitle()` / `setTitle()` |
| `icon` | `sap.ui.core.URI` | `''` | ref API `getIcon()` / `setIcon()` |
| `modal` | `boolean` | `false` | ref API `getModal()` / `setModal()` |
| `offsetX` | `int` | `0` | ref API `getOffsetX()` / `setOffsetX()` |
| `offsetY` | `int` | `0` | ref API `getOffsetY()` / `setOffsetY()` |
| `showArrow` | `boolean` | `true` | ref API `getShowArrow()` / `setShowArrow()` |
| `contentWidth` | `sap.ui.core.CSSSize` | `''` | ref API `getContentWidth()` / `setContentWidth()` |
| `contentHeight` | `sap.ui.core.CSSSize` | `''` | ref API `getContentHeight()` / `setContentHeight()` |
| `horizontalScrolling` | `boolean` | `true` | ref API `getHorizontalScrolling()` / `setHorizontalScrolling()` |
| `verticalScrolling` | `boolean` | `true` | ref API `getVerticalScrolling()` / `setVerticalScrolling()` |
| `showCloseButton` | `boolean` | `true` | ref API `getShowCloseButton()` / `setShowCloseButton()` |
| `resizable` | `boolean` | `false` | ref API `getResizable()` / `setResizable()` |
| `titleAlignment` | `sap.m.TitleAlignment` | `'Auto'` | ref API `getTitleAlignment()` / `setTitleAlignment()` |

</details>

## Aggregations

| SAPUI5 aggregation | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `tooltip` | `sap.ui.core.TooltipBase` | 0..1 | ref API `getTooltip()` / `setTooltip()` |
| `customData` | `sap.ui.core.CustomData` | 0..n | ref API `getCustomData()`, `addCustomData()`, `insertCustomData()`, `removeCustomData()` |
| `layoutData` | `sap.ui.core.LayoutData` | 0..1 | ref API `getLayoutData()` / `setLayoutData()` |
| `dependents` | `sap.ui.base.ManagedObject` | 0..n | ref API `getDependents()`, `addDependent()`, `insertDependent()`, `removeDependent()` |
| `dragDropConfig` | `sap.ui.core.dnd.DragDropBase` | 0..n | ref API `getDragDropConfig()`, `addDragDropConfig()`, `insertDragDropConfig()`, `removeDragDropConfig()` |
| `content` | `sap.ui.core.Control` | 0..n | ref API `getContent()`, `addContent()`, `insertContent()`, `removeContent()` |
| `customHeader` | `sap.m.IBar` | 0..1 | ref API `getCustomHeader()` / `setCustomHeader()` |
| `subHeader` | `sap.m.IBar` | 0..1 | ref API `getSubHeader()` / `setSubHeader()` |
| `beginButton` | `sap.m.Button` | 0..1 | ref API `getBeginButton()` / `setBeginButton()` |
| `endButton` | `sap.m.Button` | 0..1 | ref API `getEndButton()` / `setEndButton()` |
| `footer` | `sap.m.Toolbar` | 0..1 | ref API `getFooter()` / `setFooter()` |
| `availableActions` | `sap.ui.comp.navpopover.LinkData` | 0..n | prop `availableActions`; ref API `getAvailableActions()`, `addAvailableAction()`, `insertAvailableAction()`, `removeAvailableAction()` |
| `mainNavigation` | `sap.ui.comp.navpopover.LinkData` | 0..1 | prop `mainNavigation`; ref API `getMainNavigation()` / `setMainNavigation()` |
| `ownNavigation` | `sap.ui.comp.navpopover.LinkData` | 0..1 | ref API `getOwnNavigation()` / `setOwnNavigation()` |

## Associations

| SAPUI5 association | Type | Cardinality | Vue binding |
| --- | --- | --- | --- |
| `fieldHelpDisplay` | `sap.ui.core.Element` | 0..1 | ref API `getFieldHelpDisplay()` |
| `initialFocus` | `sap.ui.core.Control` | 0..1 | ref API `getInitialFocus()` |
| `ariaLabelledBy` | `sap.ui.core.Control` | 0..n | ref API `getAriaLabelledBy()` |
| `ariaDescribedBy` | `sap.ui.core.Control` | 0..n | ref API `getAriaDescribedBy()` |
| `source` | `sap.ui.core.Control` | 0..1 | prop `source` (control IDs) |
| `extraContent` | `sap.ui.core.Control` | 0..1 | ref API `getExtraContent()` |
| `component` | `sap.ui.core.Element` | 0..1 | ref API `getComponent()` |

## Events

| SAPUI5 event | Parameters | Vue |
| --- | --- | --- |
| `validationSuccess` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachValidationSuccess()` / `detachValidationSuccess()` |
| `validationError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachValidationError()` / `detachValidationError()` |
| `parseError` | `element`, `property`, `type`, `newValue`, `oldValue`, `message` | ref API `attachParseError()` / `detachParseError()` |
| `formatError` | `element`, `property`, `type`, `newValue`, `oldValue` | ref API `attachFormatError()` / `detachFormatError()` |
| `modelContextChange` | — | ref API `attachModelContextChange()` / `detachModelContextChange()` |
| `validateFieldGroup` | `fieldGroupIds` | ref API `attachValidateFieldGroup()` / `detachValidateFieldGroup()` |
| `beforeOpen` | `openBy` | emit `beforeOpen`; ref API `attachBeforeOpen()` / `detachBeforeOpen()` |
| `afterOpen` | `openBy` | emit `afterOpen`; ref API `attachAfterOpen()` / `detachAfterOpen()` |
| `beforeClose` | `openBy`, `origin` | emit `beforeClose`; ref API `attachBeforeClose()` / `detachBeforeClose()` |
| `afterClose` | `openBy`, `origin` | emit `afterClose`; ref API `attachAfterClose()` / `detachAfterClose()` |
| `targetsObtained` | — | emit `targetsObtained`; ref API `attachTargetsObtained()` / `detachTargetsObtained()` |
| `navigate` | `text`, `href` | emit `navigate`; ref API `attachNavigate()` / `detachNavigate()` |
| `availableActionsPersonalizationPress` | — | emit `availableActionsPersonalizationPress`; ref API `attachAvailableActionsPersonalizationPress()` / `detachAvailableActionsPersonalizationPress()` |

## Methods

262 of 264 public and inherited SAPUI5 methods are callable on the component's template ref; the missing ones are listed under Limits.

Setters return the ref for chaining and emit the matching `update:*` event; the ref's TypeScript type is `Ui5NavigationPopoverPublicApi` where exported.

## Limits

- Rendering, lifecycle and DOM ownership are Vue's: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.
- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.
- Not implemented yet: `open`, `retrieveNavTargets`.
