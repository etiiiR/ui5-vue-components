// Test replacement of packages/ui5-vue/src/ui5LazyComponents.ts: tests mount these components with the page, as before they
// were split off. The lazy loading itself is covered by test/components/lazy-component.test.ts.
import Ui5FilterBarAdaptFiltersDialog from '../../packages/ui5-vue/src/internal/Ui5FilterBarAdaptFiltersDialog.vue'
import Ui5FilterConditionsDialog from '../../packages/ui5-vue/src/internal/Ui5FilterConditionsDialog.vue'
import Ui5MessagePopover from '../../packages/ui5-vue/src/Ui5MessagePopover.vue'
import Ui5MetadataTableSettings from '../../packages/ui5-vue/src/Ui5MetadataTableSettings.vue'

export { default as Ui5GridTable } from '../../packages/ui5-vue/src/Ui5GridTable.vue'
export const ui5MetadataTableSettings = { eager: Ui5MetadataTableSettings }
export const ui5FilterBarAdaptFiltersDialog = { eager: Ui5FilterBarAdaptFiltersDialog }
export const ui5FilterConditionsDialog = { eager: Ui5FilterConditionsDialog }
export const ui5MessagePopover = { eager: Ui5MessagePopover }
