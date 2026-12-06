# Component documentation in Storybook

Run `pnpm storybook` and select a component's **Docs** entry. The page includes interactive examples, controls, the generated SAP API reference, and an expandable **Component source** section with copyable Vue source.

The sidebar follows the SAPUI5 library names and sorts controls alphabetically within each library. Open **sap.m → Table** for the responsive table examples, Column Menu, and related controls, or **sap.ui.table → Table** for the grid table examples. **Vui5**, **Samples**, and **Themes** follow the SAP libraries.

The standalone responsive comparison pages are available during development. The static Storybook build omits them.

The component and Storybook builds use the checked-in generated data. Some locale refresh scripts accept a local `references/openui5` checkout of OpenUI5 1.153.0. That optional checkout is ignored by Git. [OpenUI5 source](https://github.com/UI5/openui5/tree/1.153.0)

Storybook Docs uses React internally. Keep the development dependencies `react` and `react-dom` pinned to the same exact version when updating them; mismatched versions prevent Docs from rendering.

Use **Show code** on an example, or open a story's **Code** panel, to copy usage code. Stories with interactive Controls use Storybook's reactive snippets. Stories with fixed demo fixtures show a complete Vue SFC generated from the fixture, including its data, event handlers, and styling. A story can supply its own `parameters.docs.source.code` when it has a handwritten example.

The implementation source imports other library files. To use a component in your application, copy a usage example and import the component from `@ui5-vue/components`, along with the package stylesheet.

References are loaded directly from `docs/controls/*.md`. After changing a component API, run `pnpm docs:controls` to refresh them. Storybook uses the story title or component ID to find the reference and reads the recorded component source path. For example, `sap.m/Button` maps to `sap-m-Button.md`. When moving an existing story, set its CSF `id` to the original component ID to preserve links and references.

The setup uses the official Storybook Docs addon and its [Code panel](https://storybook.js.org/docs/writing-docs/code-panel).

Every control with a generated reference receives an overview, a property summary, content/slot mappings, event payloads, and links to the live samples. The expandable Story examples section contains the original story setup, sample data and event handlers. TypeScript contracts appear when the component imports a public API or props contract; components defining their types inline expose those definitions in Component source.

Handwritten guides in `docs/storybook/` override the generated overview for a control. Their filenames follow the same SAP name convention as `docs/controls/`. A fenced `vue` example is displayed as a separate copyable complete Vue example. This keeps the four curated guides while providing baseline coverage for the rest of the library without maintaining duplicate reference files.
