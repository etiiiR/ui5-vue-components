<script lang="ts">
import type { PropType } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ToolbarSpacerProps, Ui5ToolbarSpacerPublicApi } from './ui5ToolbarSpacer'
import { computed, defineComponent, getCurrentInstance, h, normalizeClass, normalizeStyle, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { isUi5CssSize } from './ui5CssSize'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { ui5ToolbarSpacerMetadata } from './ui5ToolbarSpacerMetadata'

export default defineComponent({
  name: 'Ui5ToolbarSpacer',
  inheritAttrs: false,
  props: {
    id: { type: String, default: undefined },
    visible: { type: Boolean, default: true },
    width: { type: String, default: '' },
    tooltip: { type: [String, Object] as PropType<Ui5ElementTooltip>, default: null },
    layoutData: Object as PropType<object | null>,
  },
  emits: ['update:width', 'update:visible', 'update:tooltip', 'update:layoutData'],
  setup(rawProps, { attrs, emit, expose }) {
    const props = rawProps as Ui5ToolbarSpacerProps
    const generatedId = useId()
    const root = ref<HTMLElement | null>(null)
    const visible = ref(props.visible ?? true)
    const styleClasses = ref<string[]>([])
    const controlId = computed(() => props.id || `ui5-toolbar-spacer-${generatedId}`)
    function normalizeWidth(value: unknown): string {
      const normalized = value ?? ''
      if (typeof normalized !== 'string' || !isUi5CssSize(normalized))
        throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected sap.ui.core.CSSSize for property "width" of Element sap.m.ToolbarSpacer#${controlId.value}`)
      return normalized
    }
    const width = ref(normalizeWidth(props.width))
    const tooltip = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
    const layoutData = shallowRef<unknown>(null)
    watch(() => props.width, value => width.value = normalizeWidth(value))
    watch(() => props.visible, value => visible.value = value ?? true)
    watch(() => props.tooltip, value => tooltip.value = value ?? null)
    watch(() => props.layoutData, value => setLayoutData(toRaw(value ?? null), false))
    let api!: Ui5ToolbarSpacerPublicApi

    function setWidth(value: string | null) {
      width.value = normalizeWidth(value)
      emit('update:width', width.value)
      return api
    }
    function setTooltip(value: Ui5ElementTooltip) {
      tooltip.value = value
      emit('update:tooltip', value)
      return api
    }
    function setProperty(name: 'width' | 'visible', value: string | boolean | null) {
      if (name === 'width')
        return setWidth(typeof value === 'string' ? value : null)
      visible.value = Boolean(value)
      emit('update:visible', visible.value)
      return api
    }
    function setLayoutData(value: unknown, notify = true) {
      if (value && typeof value === 'object' && 'isA' in value && typeof value.isA === 'function' && value.isA('sap.m.ToolbarLayoutData')) {
        console.warn('sap.m.ToolbarLayoutData should not be set in the layoutData aggregation of sap.m.ToolbarSpacer')
        return api
      }
      layoutData.value = value
      if (notify)
        emit('update:layoutData', value)
      return api
    }
    const styleClassApi = createUi5ControlStyleClassApi(
      () => styleClasses.value,
      value => styleClasses.value = value,
      () => root.value,
      () => api,
    )
    api = {
      getId: () => controlId.value,
      getIdForLabel: () => controlId.value,
      getDomRef: () => root.value,
      getVisible: () => visible.value,
      setVisible: (value) => {
        visible.value = value
        emit('update:visible', value)
        return api
      },
      getMetadata: () => ui5ToolbarSpacerMetadata,
      isA: name => ui5ToolbarSpacerMetadata.isA(name),
      toString: () => `Element sap.m.ToolbarSpacer#${controlId.value}`,
      getProperty: name => name === 'width' ? width.value : visible.value,
      setProperty,
      getWidth: () => width.value,
      setWidth,
      getTooltip: () => tooltip.value,
      setTooltip,
      getTooltip_AsString: () => getTooltipAsString(tooltip.value),
      getTooltip_Text: () => getTooltipText(tooltip.value),
      ...styleClassApi,
      getLayoutData: () => layoutData.value,
      setLayoutData,
      destroyLayoutData: () => setLayoutData(null),
      destroyTooltip: () => setTooltip(null),
      getAggregation: name => name === 'tooltip' ? tooltip.value : name === 'layoutData' ? layoutData.value : null,
      setAggregation: (name, value) => {
        if (name === 'tooltip')
          return setTooltip(value as Ui5ElementTooltip)
        if (name === 'layoutData')
          return setLayoutData(value)
        throw new Error(`Aggregation "${name}" does not exist in sap.m.ToolbarSpacer`)
      },
    }
    if (props.layoutData != null)
      setLayoutData(toRaw(props.layoutData), false)
    expose(withUi5ControlBase(api, ui5ToolbarSpacerMetadata, { instance: getCurrentInstance() }))

    return () => !visible.value
      ? h('span', {
          'id': `sap-ui-invisible-${controlId.value}`,
          'data-sap-ui': `sap-ui-invisible-${controlId.value}`,
          'aria-hidden': 'true',
          'class': 'sapUiHiddenPlaceholder',
        })
      : h('div', {
          ...attrs,
          id: controlId.value,
          ref: root,
          title: getTooltipAsString(tooltip.value),
          class: normalizeClass([attrs.class, styleClasses.value, 'sapMTBSpacer', !width.value && 'sapMTBSpacerFlex']),
          style: normalizeStyle([attrs.style, width.value ? { width: width.value } : undefined]),
        })
  },
})
</script>

<style>
.sapMTBSpacer {
  box-sizing: border-box;
  height: 1px;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
}

.sapMTBSpacerFlex {
  flex: auto;
}
</style>
