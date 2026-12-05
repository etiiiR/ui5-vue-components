<script setup lang="ts">
import type { Ui5MdcGeomapCoordinate, Ui5MdcGeomapDelegate, Ui5MdcGeomapItem, Ui5MdcGeomapLocation, Ui5MdcGeomapProperty, Ui5MdcGeomapRow } from './ui5MdcGeomap'
import { computed, shallowRef, useId, useTemplateRef, watch, watchEffect } from 'vue'
import { ui5GeomapLocations } from './ui5MdcGeomap'
import Ui5MessageStrip from './Ui5MessageStrip.vue'

const props = withDefaults(defineProps<{
  header: string
  delegate: Ui5MdcGeomapDelegate
  items?: readonly Ui5MdcGeomapItem[]
  centerLat?: number
  centerLng?: number
  width?: string
  height?: string
  enableSelectionControl?: boolean
  enableNavigationControl?: boolean
  /** Geographic outlines, with each point written as [longitude, latitude]. */
  outlines?: readonly (readonly Ui5MdcGeomapCoordinate[])[]
  attribution?: string
}>(), { width: '100%', height: '20rem', enableSelectionControl: true, enableNavigationControl: true })
const emit = defineEmits<{
  zoomChange: [zoom: number]
  itemSelect: [event: { location: Ui5MdcGeomapLocation, selected: boolean }]
  error: [error: unknown]
}>()
const zoom = defineModel<number>('zoom', { default: 1 })
const selected = defineModel<string | null>('selectedKey', { default: null })
const properties = shallowRef<readonly Ui5MdcGeomapProperty[]>([])
const rows = shallowRef<readonly Ui5MdcGeomapRow[]>([])
const loading = shallowRef(true)
const failure = shallowRef<unknown>()
const reload = shallowRef(0)
const title = useId()
const canvas = useTemplateRef('canvas')
const locations = computed(() => ui5GeomapLocations(rows.value, properties.value, props.items))
watch(() => [props.delegate, reload.value] as const, async ([delegate], _, cleanup) => {
  const controller = new AbortController()
  cleanup(() => controller.abort())
  loading.value = true
  failure.value = undefined
  rows.value = []
  try {
    const metadata = await delegate.fetchProperties(controller.signal)
    if (controller.signal.aborted)
      return
    properties.value = metadata
    const data = await delegate.fetchRows({ properties: metadata, signal: controller.signal })
    if (!controller.signal.aborted)
      rows.value = data
  }
  catch (error) {
    if (!controller.signal.aborted) {
      failure.value = error
      emit('error', error)
    }
  }
  finally {
    if (!controller.signal.aborted)
      loading.value = false
  }
}, { immediate: true })

const viewport = computed(() => {
  const scale = Math.max(1, Math.min(12, Number.isFinite(zoom.value) ? zoom.value : 1))
  const lat = Math.max(-90, Math.min(90, props.centerLat ?? 0))
  const lng = Math.max(-180, Math.min(180, props.centerLng ?? 0))
  return { lat, lng, lonSpan: 360 / 2 ** (scale - 1), latSpan: 180 / 2 ** (scale - 1) }
})

function project(longitude: number, latitude: number) {
  const { lat, lng, lonSpan, latSpan } = viewport.value
  const delta = ((longitude - lng + 540) % 360) - 180
  return { x: 0.5 + delta / lonSpan, y: 0.5 - (latitude - lat) / latSpan }
}

const markers = computed(() => locations.value.flatMap((location) => {
  const { x, y } = project(location.longitude, location.latitude)
  return x >= 0 && x <= 1 && y >= 0 && y <= 1
    ? [{ location, left: `${x * 100}%`, top: `${y * 100}%` }]
    : []
}))

watchEffect(() => {
  const element = canvas.value
  const coordinates = props.outlines ?? []
  const { lonSpan, latSpan, lat, lng } = viewport.value
  if (!element || typeof CanvasRenderingContext2D === 'undefined')
    return
  const context = element.getContext('2d')
  if (!context)
    return
  const { width, height } = element
  const colors = getComputedStyle(element)
  context.clearRect(0, 0, width, height)
  context.strokeStyle = colors.getPropertyValue('--sapList_BorderColor').trim() || '#b3c0ca'
  context.lineWidth = 1
  const step = lonSpan > 180 ? 30 : lonSpan > 30 ? 10 : lonSpan > 5 ? 1 : 0.25
  const left = lng - lonSpan / 2
  const right = lng + lonSpan / 2
  const bottom = lat - latSpan / 2
  const top = lat + latSpan / 2
  context.beginPath()
  for (let longitude = Math.ceil(left / step) * step; longitude < right; longitude += step) {
    const x = (longitude - left) / lonSpan * width
    context.moveTo(x, 0)
    context.lineTo(x, height)
  }
  for (let latitude = Math.ceil(bottom / step) * step; latitude < top; latitude += step) {
    const y = (top - latitude) / latSpan * height
    context.moveTo(0, y)
    context.lineTo(width, y)
  }
  context.stroke()
  context.fillStyle = colors.getPropertyValue('--sapGroup_ContentBackground').trim() || '#e3ecd9'
  for (const outline of coordinates) {
    context.beginPath()
    for (const [index, [longitude, latitude]] of outline.entries()) {
      const { x, y } = project(longitude, latitude)
      if (index === 0)
        context.moveTo(x * width, y * height)
      else
        context.lineTo(x * width, y * height)
    }
    context.closePath()
    context.fill()
    context.stroke()
  }
}, { flush: 'post' })

function changeZoom(delta: number) {
  const next = Math.max(1, Math.min(12, zoom.value + delta))
  if (next === zoom.value)
    return
  zoom.value = next
  emit('zoomChange', next)
}
function select(location: Ui5MdcGeomapLocation) {
  if (!props.enableSelectionControl)
    return
  const active = selected.value !== location.id
  selected.value = active ? location.id : null
  emit('itemSelect', { location, selected: active })
}
defineExpose({
  refresh: () => { reload.value++ },
  getPropertyInfo: () => [...properties.value],
  getLocations: () => [...locations.value],
})
</script>

<template>
  <section class="mdc-geomap" :aria-labelledby="title" :aria-busy="loading" :style="{ width }">
    <h2 :id="title">
      {{ header }}
    </h2>
    <Ui5MessageStrip v-if="failure" type="Error" :text="failure instanceof Error ? failure.message : String(failure)" show-icon />
    <div class="mdc-geomap__panel" :style="{ height }">
      <canvas ref="canvas" class="mdc-geomap__canvas" width="900" height="450" aria-hidden="true" />
      <button
        v-for="{ location, left, top } in markers"
        :key="location.id"
        type="button"
        class="mdc-geomap__marker"
        :style="{ left, top }"
        :title="location.label"
        :aria-label="location.label"
        :aria-pressed="selected === location.id"
        :disabled="!enableSelectionControl"
        @click="select(location)"
      />
      <div v-if="enableNavigationControl" class="mdc-geomap__navigation" role="group" aria-label="Map zoom">
        <button type="button" aria-label="Zoom in" :disabled="zoom >= 12" @click="changeZoom(1)">
          +
        </button>
        <button type="button" aria-label="Zoom out" :disabled="zoom <= 1" @click="changeZoom(-1)">
          −
        </button>
      </div>
      <small v-if="attribution" class="mdc-geomap__attribution">{{ attribution }}</small>
    </div>
    <p v-if="!loading && !failure && !locations.length" role="status">
      No locations found.
    </p>
    <ul v-else-if="locations.length" aria-label="Map locations">
      <li v-for="location in locations" :key="location.id">
        <button v-if="enableSelectionControl" type="button" :aria-pressed="selected === location.id" @click="select(location)">
          {{ location.label }}
        </button>
        <span v-else>{{ location.label }}</span>
        <span> {{ location.latitude }}, {{ location.longitude }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.mdc-geomap__panel {
  background: var(--sapNeutralBackground, #e6edf3);
  position: relative;
  border: 1px solid var(--sapList_BorderColor, #91a3b3);
  overflow: hidden;
}
.mdc-geomap__canvas {
  width: 100%;
  height: 100%;
  display: block;
}
.mdc-geomap__marker {
  position: absolute;
  transform: translate(-50%, -50%);
  width: 1.25rem;
  height: 1.25rem;
  border: 2px solid white;
  border-radius: 50%;
  background: var(--sapHighlightColor, #0064d9);
  cursor: pointer;
}
.mdc-geomap__marker[aria-pressed='true'] {
  box-shadow: 0 0 0 3px var(--sapContent_FocusColor, #102f4c);
}
.mdc-geomap__navigation {
  position: absolute;
  inset-block-start: 0.5rem;
  inset-inline-end: 0.5rem;
  display: grid;
}
.mdc-geomap__attribution {
  position: absolute;
  inset-block-end: 0;
  inset-inline-end: 0;
  background: var(--sapBackgroundColor, white);
  padding: 0.25rem;
}
</style>
