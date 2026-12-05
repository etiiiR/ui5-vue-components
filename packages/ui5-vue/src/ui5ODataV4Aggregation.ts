import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { ODataEntity, ODataV4DataAggregation } from '@ui5-vue/odata/model'
import type { Ui5TablePluginAdapter, Ui5TablePluginHost } from './ui5Table'
import { ODataListBinding } from '@ui5-vue/odata/model'
import { markRaw, shallowRef, watch } from 'vue'

export interface Ui5ODataV4AggregationOptions {
  aggregation?: ODataV4DataAggregation
  enabled?: boolean
  grandTotalLabel?: string
  groupHeaderFormatter?: (context: Ui5ModelBindingContext | undefined, path: string) => string
  onError?: (error: unknown) => void
}

/** Grouped rows and unit-aware grand totals for a V4 binding owned by the application. */
export class Ui5ODataV4Aggregation implements Ui5TablePluginAdapter {
  readonly type = 'sap.ui.table.plugins.ODataV4Aggregation'
  private readonly enabledState = shallowRef(true)
  private readonly totals = shallowRef<readonly ODataEntity[]>([])
  private readonly failure = shallowRef<unknown>()
  private aggregation?: ODataV4DataAggregation
  private previous?: ODataV4DataAggregation
  private previousFilterBefore?: boolean
  private lastApplied?: string
  private totalKey?: string
  private table?: Ui5TablePluginHost
  private binding?: ODataListBinding
  private stop?: () => void
  private request?: AbortController
  private totalTask?: Promise<void>

  constructor(private readonly options: Ui5ODataV4AggregationOptions = {}) {
    markRaw(this)
    this.enabledState.value = options.enabled ?? true
    this.aggregation = this.copy(options.aggregation)
  }

  private copy(value?: ODataV4DataAggregation) {
    return value ? JSON.parse(JSON.stringify(value)) as ODataV4DataAggregation : undefined
  }

  getEnabled() { return this.enabledState.value }
  setEnabled(enabled: boolean) {
    this.enabledState.value = enabled
    return this
  }

  getAggregation() { return this.binding ? this.binding.getAggregation() : this.copy(this.aggregation) }
  getGrandTotals() { return this.totals.value }
  getError() { return this.failure.value }

  async setAggregation(aggregation?: ODataV4DataAggregation): Promise<void> {
    this.aggregation = this.copy(aggregation)
    if (this.binding)
      await this.configure(this.binding)
  }

  async refreshGrandTotals(): Promise<void> {
    const binding = this.binding
    if (binding)
      await this.loadTotals(binding, true)
  }

  isApplicable(table: Ui5TablePluginHost) {
    const binding = table.getBinding()
    return !!table.setODataAggregationView && (!binding || (binding instanceof ODataListBinding && binding.supportsAggregation))
  }

  onActivate(table: Ui5TablePluginHost) {
    this.table = table
    this.stop = watch(() => table.getBinding(), (binding) => {
      this.releaseBinding()
      if (!(binding instanceof ODataListBinding) || !binding.supportsAggregation)
        return
      this.binding = binding
      this.previous = binding.getAggregation()
      this.previousFilterBefore = binding.parameters.$$aggregationFilterBefore
      binding.attachDataReceived(this.onDataReceived)
      if (this.aggregation || this.previous)
        void this.configure(binding, true).catch(() => undefined)
      else
        void this.loadTotals(binding)
    }, { immediate: true })
  }

  onDeactivate(table: Ui5TablePluginHost) {
    this.stop?.()
    this.stop = undefined
    this.releaseBinding()
    table.setODataAggregationView?.(this)
    this.table = undefined
  }

  private report(error: unknown) {
    this.failure.value = error
    this.options.onError?.(error)
  }

  private releaseBinding() {
    this.request?.abort()
    this.request = undefined
    this.totalTask = undefined
    this.totals.value = []
    this.totalKey = undefined
    this.table?.setODataAggregationView?.(this)
    const binding = this.binding
    this.binding = undefined
    if (binding) {
      binding.detachDataReceived(this.onDataReceived)
      if (this.lastApplied !== undefined && this.lastApplied === JSON.stringify(binding.getAggregation() ?? null))
        void binding.setAggregation(this.previous, { filterBeforeAggregation: this.previousFilterBefore ?? false }).catch(error => this.report(error))
    }
    this.previous = undefined
    this.previousFilterBefore = undefined
    this.lastApplied = undefined
  }

  private readonly onDataReceived = () => {
    if (this.binding)
      void this.loadTotals(this.binding)
  }

  private async configure(binding: ODataListBinding, useExisting = false) {
    const value = this.copy(this.aggregation ?? (useExisting ? binding.getAggregation() : undefined))
    const key = JSON.stringify(value ?? null)
    try {
      if (key !== JSON.stringify(binding.getAggregation() ?? null) || (value && !binding.parameters.$$aggregationFilterBefore)) {
        this.lastApplied = key
        await binding.setAggregation(value, { filterBeforeAggregation: true })
      }
      if (this.binding === binding)
        await this.loadTotals(binding)
    }
    catch (error) {
      if (this.binding === binding)
        this.report(error)
      throw error
    }
  }

  private publish(binding: ODataListBinding) {
    const aggregation = binding.getAggregation()
    this.table?.setODataAggregationView?.(this, aggregation
      ? {
          totals: this.totals.value,
          totalLabel: this.options.grandTotalLabel ?? 'Grand total',
          groupHeaderFormatter: this.options.groupHeaderFormatter,
          measures: new Map(Object.entries(aggregation.aggregate ?? {}).map(([path, measure]) => [path, measure.unit])),
        }
      : undefined)
  }

  private loadTotals(binding: ODataListBinding, force = false): Promise<void> {
    const key = binding.getAggregationTotalQueryKey()
    if (!force && key === this.totalKey)
      return this.totalTask ?? Promise.resolve()
    this.totalKey = key
    this.request?.abort()
    const request = new AbortController()
    this.request = request
    this.failure.value = undefined
    this.totals.value = []
    this.publish(binding)
    this.totalTask = this.fetchTotals(binding, request)
    return this.totalTask
  }

  private async fetchTotals(binding: ODataListBinding, request: AbortController) {
    try {
      const rows = await binding.requestAggregationGrandTotals(request.signal)
      if (!request.signal.aborted && this.binding === binding) {
        this.totals.value = rows
        this.publish(binding)
      }
    }
    catch (error) {
      if (!request.signal.aborted && this.binding === binding) {
        this.totalKey = undefined
        this.report(error)
      }
    }
    finally {
      if (this.request === request)
        this.totalTask = undefined
    }
  }
}
