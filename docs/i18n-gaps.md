# Translation gaps (en / de / fr / it)

Written for: developers finishing the i18n work and whoever reviews the German, French and Italian texts.

The app ships four languages: en, de, fr, it. This report lists English (or otherwise untranslated) texts that reach a user of a shipped component. Demo and sample content is listed separately because it is not part of the library UI.

## Status

Sections 1 and 2 are fixed in the working tree (not committed). Section 3 is left as it is. Section 4 lists the items I deliberately did not change.

## 1. Hard-coded English in library components (fixed)

| File                                                           | Text                                              | Fix                                                    |
| -------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------ |
| `packages/ui5-vue/src/internal/Ui5ObjectActionParameters.vue`  | `Cancel`                                          | `ui5ObjectActionParametersMessages.ts` (`cancel`)      |
| `packages/ui5-vue/src/internal/Ui5ObjectActionParameters.vue`  | `Select`, `Yes`, `No` (Boolean parameter choices) | same bundle (`select`, `yes`, `no`)                    |
| `packages/ui5-vue/src/internal/Ui5ObjectActionParameters.vue`  | `Enter a value.` (validation message)             | same bundle (`enterValue`)                             |
| `packages/ui5-vue/src/internal/Ui5FioriAnalyticalChart.vue`    | `No data`                                         | `ui5FioriAnalyticalChartMessages.ts` (`noData`)        |
| `packages/ui5-vue/src/internal/Ui5FioriAnalyticalChart.vue`    | `Unassigned` (fallback category)                  | same bundle (`unassigned`)                             |
| `packages/ui5-vue/src/internal/Ui5FlexibleColumnSeparator.vue` | `aria-label="Resize columns"`                     | `ui5FlexibleColumnLayoutMessages.ts` (`resizeColumns`) |
| `packages/ui5-vue/src/Ui5Avatar.vue`                           | `aria-label="Image placeholder"`                  | `ui5AvatarPlaceholderMessages.ts` (`imagePlaceholder`) |
| `packages/ui5-vue/src/Ui5MultiComboBox.vue`                    | `aria-label="Selected values"` (tokenizer)        | `ui5MultiComboBoxLabelsMessages.ts` (`selectedValues`) |

Not changed:

- `src/components/TheFooter.vue` `title="GitHub"`: a brand name, and the footer belongs to the starter layout (`src/layouts/home.vue`), which uses its own i18n module.
- `packages/core/src/ui5Locale.ts` fallback `Search`: only used for languages outside en, de, fr, it.

## 2. Translations identical to English (fixed)

| Bundle                            | Lang | Key                               | Old        | New                 |
| --------------------------------- | ---- | --------------------------------- | ---------- | ------------------- |
| `ui5FilterBarMessages.ts`         | de   | `FILTER_BAR_GO_BTN_SHORTCUT_HINT` | `Enter`    | `Eingabe`           |
| `ui5FioriFloorplanMessages.ts`    | fr   | `table`                           | `Table`    | `Tableau`           |
| `ui5PdfViewerMessages.ts`         | de   | `download`                        | `Download` | `Herunterladen`     |
| `ui5ObjectStatusLocaleData.ts`    | it   | `ACC_CTR_TYPE_SWITCH`             | `Switch`   | `Interruttore`      |
| `ui5ShellMessages.ts`             | it   | `wizard`                          | `Wizard`   | `Procedura guidata` |
| `ui5VariantManagementMessages.ts` | it   | `default`                         | `Default`  | `Predefinito`       |
| `ui5VariantManagementMessages.ts` | it   | `view`                            | `View`     | `Vista`             |

Identical values that are correct in the target language and were left unchanged: "OK" in de, fr and it; "Filter", "Information", "Navigation", "Details", "Operator", "Token", "Options", "Notifications", "Condition", "Action", "Public", "Pages", "Sections", "Minutes", "Gold", "Neutral" and "Name:" in de or fr; "Joule", "Logo", "Menu" as product or UI terms; "AM/PM", "Min", "Sec", "Wizard" (it), and "Local" (fr). A native speaker should still confirm these.

The new translations are my own wording. Please have a native speaker review them, together with the texts added earlier in the i18n work.

## 3. Mixed-language or English demo content (not changed)

These are samples and stories, not shipped library UI.

- `src/samples/CapMetadataControlsSample.vue`: English buttons ("Discard Draft", "Save", "Reset changes", "Save draft", "Demo user") next to the German title "Aktionszeilen" (lines 131–183).
- `src/samples/FioriPlanningSample.vue` line 78, `FioriSavedViewsSample.vue` line 28 and `PlanningMetadataSample.vue` line 46: "Kategorien" is German while the rest is English.
- English-only samples: `mdc.vue`, `BasicTableSample.vue`, `DynamicPagePartsSample.vue`, `FioriDraftCreationSample.vue`, `FioriRequiredFiltersSample.vue`, `FlexibleColumnLayoutSample.vue`, `ODataModelSample.vue`, `MetadataValueHelpSample.vue`, `FioriPlanningSample.vue`.

Stories may also contain English sample data. "Settings", "Fields" and "Sort" in `Ui5P13nPopup.stories.ts` were fixed earlier.

## 4. Earlier fixes (for reference)

- Filter conditions dialog and its validation errors: `ui5FilterConditionsMessages.ts`, `Ui5FilterConditionsDialog.vue`, `odata/filterConditions.ts`.
- P13n popup story: `ui5P13nMessages.ts` (settings, fields, sort, open).

## Verification

- Lint (`eslint --fix`) passes on every changed file.
- Tests for the touched components: 546 pass and 21 fail. The same 21 fail on the committed versions of the same seven test files (`avatar`, `control-base-coverage`, `date-picker`, `fiori-floorplans`, `message-view`, `multi-combo-box`, `storybook-documentation`), so they predate these changes. Two causes I confirmed: MultiComboBox hits "Maximum recursive updates exceeded" even on the committed file, and the storybook documentation test fails on its own.
- Type check: see the final status in the reply.

## Method (for re-running the search)

- Searched `.vue` files under `src/components`, `src/internal` and `src/samples` for English string attributes (`text`, `label`, `title`, `placeholder`, `tooltip`, `aria-label`, and similar), and English literals in `.ts` files.
- Loaded the 104 matching files under `src/components` and checked the 51 bundles that have en, de, fr and it sections. A temporary vitest file did this and was removed afterwards. It found no missing keys.
- Not checked: runtime text built from SAP or backend data, and the `ui5IconTexts.ts` tables for languages outside the four shipped ones (for example `'delete': 'Delete'` in kk, mk, ru and sl).
