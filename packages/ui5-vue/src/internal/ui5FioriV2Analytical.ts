import type { ODataControlMetadataRequest } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterDescriptor, ODataListParameters } from '@ui5-vue/odata/model'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import type { ODataV2AnalyticalProperty } from '@ui5-vue/odata/v2Analytical'
import type { Ui5FioriV2AnalyticalChartConfig } from '../ui5FioriFloorplans'
import { resolveODataV2AnalyticalMetadata } from '@ui5-vue/odata/v2Analytical'
import { ref, shallowRef, watch } from 'vue'
import { createUi5AnalyticalTableSource } from '../ui5AnalyticalTable'

const ui = 'com.sap.vocabularies.UI.v1'

interface V2ChartSource {
  config: Ui5FioriV2AnalyticalChartConfig
  dimension: ODataV2AnalyticalProperty
  measure: ODataV2AnalyticalProperty
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined
}

function annotationReference(value: unknown, term: 'PresentationVariant' | 'Chart') {
  const path = typeof value === 'string' ? value : record(value)?.$AnnotationPath
  if (typeof path !== 'string')
    return undefined
  const [name, qualifier] = path.split('#')
  if (name === `@${ui}.${term}` || name === `@UI.${term}`)
    return qualifier ? `${ui}.${term}#${qualifier}` : `${ui}.${term}`
}

function chartAnnotationKey(annotations: Record<string, unknown>, request: ODataControlMetadataRequest) {
  if (request.chartQualifier !== undefined)
    return request.chartQualifier ? `${ui}.Chart#${request.chartQualifier}` : `${ui}.Chart`

  const variantKey = (term: string) => `${ui}.${term}${request.qualifier && request.term === term ? `#${request.qualifier}` : ''}`
  const useCombined = request.term === 'SelectionPresentationVariant' || ((!request.term || request.term === 'LineItem') && !request.qualifier)
  const combined = useCombined ? record(annotations[variantKey('SelectionPresentationVariant')]) : undefined
  const presentationReference = annotationReference(combined?.PresentationVariant, 'PresentationVariant')
  const linkedPresentation = record(presentationReference ? annotations[presentationReference] : combined?.PresentationVariant)
  const presentation = linkedPresentation ?? record(annotations[variantKey('PresentationVariant')])
  const visualizations: unknown[] = Array.isArray(presentation?.Visualizations) ? presentation.Visualizations : []
  return visualizations.map(entry => annotationReference(entry, 'Chart')).find(key => key && annotations[key] !== undefined) ?? `${ui}.Chart`
}

export async function resolveUi5FioriV2Chart(
  model: ODataV2Model,
  request: ODataControlMetadataRequest,
  chart?: Ui5FioriV2AnalyticalChartConfig,
  bindingPath?: string,
): Promise<V2ChartSource | undefined> {
  const contextPath = request.context?.getPath().replace(/\/$/, '')
  const path = request.path.startsWith('/') ? request.path : contextPath && (request.path ? `${contextPath}/${request.path}` : contextPath)
  if (!path)
    return

  const { dimensions, measures, annotations } = await resolveODataV2AnalyticalMetadata(model, path)
  const key = chartAnnotationKey(annotations, request)
  const annotation = record(annotations[key])
  if (!chart && !annotation) {
    if (request.chartQualifier !== undefined)
      throw new Error(`Chart annotation ${key} was not found.`)
    return
  }
  const dimensionNames: unknown[] = Array.isArray(annotation?.Dimensions) ? annotation.Dimensions : []
  const measureNames: unknown[] = Array.isArray(annotation?.Measures) ? annotation.Measures : []
  const dimension = dimensions.find(field => field.path === (chart?.dimension ?? (dimensionNames.length === 1 ? dimensionNames[0] : undefined)))
  const measure = measures.find(field => field.path === (chart?.measure.path ?? (measureNames.length === 1 ? measureNames[0] : undefined)))
  if (!dimension || !measure)
    throw new Error('An OData V2 chart requires one dimension and one measure declared by the analytical service.')

  return {
    config: chart ?? {
      path: bindingPath ?? path,
      dimension: dimension.path,
      measure: { path: measure.path },
      title: typeof annotation?.Title === 'string' && annotation.Title ? annotation.Title : dimension.label,
      chartType: typeof annotation?.ChartType === 'string' ? annotation.ChartType.split('/').at(-1) : undefined,
    },
    dimension,
    measure,
  }
}

export function useUi5FioriV2Series(
  model: ODataV2Model,
  chart: () => V2ChartSource | undefined,
  filters: () => readonly ODataFilterDescriptor[] | undefined,
  parameters: () => ODataListParameters | undefined,
  searchText: () => string | undefined,
) {
  const points = shallowRef<readonly { category: unknown, value: number, unit?: string }[]>([])
  const error = shallowRef<unknown>()
  const loading = ref(false)
  watch([chart, filters, parameters, searchText], async ([chart, filters, parameters, searchText], _, cleanup) => {
    const controller = new AbortController()
    cleanup(() => controller.abort())
    points.value = []
    error.value = undefined
    loading.value = !!chart
    if (!chart)
      return
    try {
      const { config, dimension, measure } = chart
      const search = searchText?.trim()
      const source = createUi5AnalyticalTableSource({
        model,
        path: config.path,
        groups: [dimension],
        columns: [{ field: measure, options: { leadingProperty: measure.path } }],
        filters,
        parameters: { $filter: parameters?.$filter ?? parameters?.filter, custom: search ? { ...parameters?.custom, search } : parameters?.custom },
        pageSize: 100,
      })
      const result: typeof points.value[number][] = []
      let page = await source.load(undefined, controller.signal)
      while (!controller.signal.aborted) {
        for (const { row } of page.nodes) {
          const value = row[measure.path]
          if ((typeof value !== 'number' && typeof value !== 'string') || !Number.isFinite(Number(value)))
            continue
          const unit = measure.unitPath ? row[measure.unitPath] : undefined
          result.push({ category: row[dimension.path], value: Number(value), ...(typeof unit === 'string' ? { unit } : {}) })
        }
        if (!page.next)
          break
        page = await page.next(controller.signal)
      }
      if (!controller.signal.aborted)
        points.value = result
    }
    catch (cause) {
      if (!controller.signal.aborted)
        error.value = cause
    }
    finally {
      if (!controller.signal.aborted)
        loading.value = false
    }
  }, { immediate: true })
  return { points, error, loading }
}
