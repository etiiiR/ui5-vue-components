# Deprecated sap.ui.unified layout controls

SAPUI5 1.153.0 lists all five controls below as public and deprecated since 1.44.0. SAP says it discarded the concept and names no direct successor for these classes. [SAPUI5 1.153.0 API inventory](https://sapui5.hana.ondemand.com/1.153.0/test-resources/sap/ui/unified/designtime/api.json)

| SAPUI5 class                     | Legacy role                                           | Migration guidance                                                                                                                           |
| -------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `sap.ui.unified.ContentSwitcher` | Animated switching between two control areas          | Use Vue state and a transition for the two views.                                                                                            |
| `sap.ui.unified.SplitContainer`  | Main and secondary content areas                      | Use `Ui5DynamicSideContent` when the secondary content should adapt to available space or `Ui5Splitter` when users need to resize the panes. |
| `sap.ui.unified.Shell`           | Full-screen root used by the original Fiori Launchpad | Let Fiori Launchpad own the shell for hosted apps. Compose a Vue app layout for standalone apps.                                             |
| `sap.ui.unified.ShellLayout`     | Base layout for the original Launchpad shell          | Keep the root layout under the host's control. Compose the layout directly in Vue for standalone apps.                                       |
| `sap.ui.unified.ShellOverlay`    | Overlay tied to the original shell                    | Use `Ui5Dialog` for app-level modal content. Keep Launchpad overlays in the host.                                                            |

The package implements `sap.m.Shell` as `Ui5Shell` and `sap.m.SplitContainer` as `Ui5SplitContainer`. The corresponding `sap.ui.unified` APIs remain outside those components' contracts.

For legacy applications that require compatibility, prioritize `ContentSwitcher` and `SplitContainer`. Their state and aggregations can stay within the app. Defer the shell family until a consuming app requires the old root-shell contract.
