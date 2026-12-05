import type { Ref } from 'vue'
import { computed, watch } from 'vue'

export interface Ui5DataTablePagingOptions {
  /** The 1-based current page (a v-model of the table). */
  page: Ref<number>
  /** Rows per page. */
  pageSize: Ref<number>
  /** The number of rows after filtering: the filtered client rows, or the binding length ($count). */
  total: () => number
}

/**
 * Page state of Ui5DataTable's paginated mode, after useUi5CardPagination: the page stays within the page count when
 * the total or the page size changes, and the first row of the page is the window the sap.ui.table rows start at.
 */
export function useUi5DataTablePaging(options: Ui5DataTablePagingOptions) {
  const size = computed(() => Math.max(1, Math.trunc(options.pageSize.value) || 1))
  const total = computed(() => Math.max(0, Math.trunc(options.total()) || 0))
  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / size.value)))
  const page = computed(() => Math.min(Math.max(1, Math.trunc(options.page.value) || 1), pageCount.value))
  /** The 0-based index of the first row of the current page. */
  const firstRow = computed(() => (page.value - 1) * size.value)
  /** The 1-based first and last row numbers shown on the page ("26–50 of 240"); 0 and 0 when nothing is shown. */
  const shownRange = computed(() => total.value
    ? { from: firstRow.value + 1, to: Math.min(total.value, firstRow.value + size.value) }
    : { from: 0, to: 0 })

  function goTo(target: number) {
    const next = Math.min(Math.max(1, Math.trunc(target) || 1), pageCount.value)
    if (next !== options.page.value)
      options.page.value = next
  }

  function reset() {
    goTo(1)
  }

  // Keep the page valid: fewer rows after filtering, or a larger page size, can leave the page beyond the last one.
  watch(pageCount, () => goTo(options.page.value))

  return { page, pageCount, pageSize: size, total, firstRow, shownRange, goTo, reset }
}
