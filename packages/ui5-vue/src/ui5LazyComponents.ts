import type { Ui5ComponentSource } from './useUi5LazyComponent'
import { defineAsyncComponent } from 'vue'

/**
 * Components that the pages using them often never show, each in its own chunk instead of the page's. Unit tests replace
 * this module with eager components (`test/support/ui5LazyComponents.ts`, see `test.alias` in vite.config.ts).
 */

/** The grid table is the biggest single component; the responsive renderer (list reports) never needs it. */
export const Ui5GridTable = defineAsyncComponent(() => import('./Ui5GridTable.vue'))

// Popups that open on user action; mounted through `useUi5LazyComponent`.
export const ui5MetadataTableSettings: Ui5ComponentSource<typeof import('./Ui5MetadataTableSettings.vue').default> = () => import('./Ui5MetadataTableSettings.vue')
export const ui5FilterBarAdaptFiltersDialog: Ui5ComponentSource<typeof import('./internal/Ui5FilterBarAdaptFiltersDialog.vue').default> = () => import('./internal/Ui5FilterBarAdaptFiltersDialog.vue')
export const ui5FilterConditionsDialog: Ui5ComponentSource<typeof import('./internal/Ui5FilterConditionsDialog.vue').default> = () => import('./internal/Ui5FilterConditionsDialog.vue')
export const ui5MessagePopover: Ui5ComponentSource<typeof import('./Ui5MessagePopover.vue').default> = () => import('./Ui5MessagePopover.vue')
