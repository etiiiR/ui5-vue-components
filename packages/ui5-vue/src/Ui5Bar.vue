<script lang="ts">
import type { VNode, VNodeChild } from 'vue'
import type { Ui5BarArea, Ui5BarContextName, Ui5BarDesign, Ui5BarHTMLTag, Ui5BarProps, Ui5BarPublicApi, Ui5BarTitleAlignment } from './ui5Bar'
import { cloneVNode, Comment, computed, defineComponent, Fragment, getCurrentInstance, h, inject, isVNode, nextTick, onBeforeUnmount, onMounted, onUpdated, provide, ref, shallowReactive, useId, watch } from 'vue'
import { ui5BarMetadata } from './ui5BarMetadata'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5IBarContextKey } from './ui5IBarContext'

const contextClasses: Record<Ui5BarDesign, string[]> = {
  Auto: ['sapMContent-CTX'],
  Header: ['sapMHeader-CTX'],
  SubHeader: ['sapMSubHeader-CTX'],
  Footer: ['sapMFooter-CTX'],
}

/** BarInPageEnabler / BarInAnyContentEnabler contexts applied by Page, Dialog and similar parents. */
const ibarContexts: Record<Ui5BarContextName, { contextClass: string, tag: Ui5BarHTMLTag }> = {
  footer: { contextClass: 'sapMFooter-CTX sapContrast sapContrastPlus', tag: 'Footer' },
  header: { contextClass: 'sapMHeader-CTX', tag: 'Header' },
  subheader: { contextClass: 'sapMSubHeader-CTX', tag: 'Header' },
  dialogFooter: { contextClass: 'sapMFooter-CTX', tag: 'Footer' },
}

const flexItemStyle = { order: '0', flex: '0 1 auto', minHeight: 'auto', minWidth: 'auto' }

function supportsTouch() {
  return typeof window !== 'undefined' && ('ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0))
}

/** jQuery#outerWidth(true) as SAP measures it: rounded layout width plus horizontal margins. */
function outerWidth(element: HTMLElement | null | undefined) {
  if (!element)
    return 0
  const style = getComputedStyle(element)
  return element.offsetWidth + (Number.parseFloat(style.marginLeft) || 0) + (Number.parseFloat(style.marginRight) || 0)
}

export default defineComponent({
  name: 'Ui5Bar',
  props: {
    id: { type: String, default: undefined },
    visible: { type: Boolean, default: true },
    design: { type: String as () => Ui5BarDesign, default: 'Auto' },
    titleAlignment: { type: String as () => Ui5BarTitleAlignment, default: 'None' },
    enableFlexBox: { type: Boolean, default: false },
    translucent: { type: Boolean, default: false },
    contentLeft: { type: Array, default: () => [] },
    contentMiddle: { type: Array, default: () => [] },
    contentRight: { type: Array, default: () => [] },
    ariaLabelledBy: { type: Array as () => string[], default: () => [] },
    tooltip: { type: String, default: null },
  },
  emits: ['update:visible', 'update:design', 'update:titleAlignment', 'update:enableFlexBox', 'update:translucent', 'update:contentLeft', 'update:contentMiddle', 'update:contentRight', 'update:ariaLabelledBy'],
  setup(rawProps, { attrs, emit, expose, slots }) {
    const props = rawProps as Ui5BarProps
    const generatedId = useId()
    const root = ref<HTMLElement | null>(null)
    const areaStyles = ref<Record<Ui5BarArea, Record<string, string>>>({ contentLeft: {}, contentMiddle: {}, contentRight: {} })
    const htmlTag = ref<Ui5BarHTMLTag>('Div')
    const appliedContextClasses = ref<string[]>([])
    const rootAccessibilityRole = ref('toolbar')
    const rootAriaLevel = ref<string | undefined>()
    const isRtl = ref(typeof document !== 'undefined' && getComputedStyle(document.documentElement).direction === 'rtl')
    const values = shallowReactive({
      visible: props.visible ?? true,
      design: props.design ?? 'Auto',
      titleAlignment: props.titleAlignment ?? 'None',
      enableFlexBox: props.enableFlexBox ?? false,
      translucent: props.translucent ?? false,
      contentLeft: [...(props.contentLeft ?? [])],
      contentMiddle: [...(props.contentMiddle ?? [])],
      contentRight: [...(props.contentRight ?? [])],
      ariaLabelledBy: [...(props.ariaLabelledBy ?? [])],
    })
    const aggregations = values as unknown as Record<Ui5BarArea, VNodeChild[]>
    const overriddenAreas = new Set<Ui5BarArea>()
    const areaSlots = { contentLeft: 'left', contentMiddle: 'middle', contentRight: 'right' } as const
    function areaContent(area: Ui5BarArea): VNodeChild[] {
      return overriddenAreas.has(area) ? aggregations[area] : slots[areaSlots[area]]?.() ?? aggregations[area]
    }
    const controlId = computed(() => props.id || `ui5-bar-${generatedId}`)
    // PageRenderer#renderBarControl: _applyContextClassFor(context) and addStyleClass(styleClass)
    const parentContext = inject(ui5IBarContextKey, null)
    provide(ui5IBarContextKey, null)
    const parentContextClasses = computed(() => {
      const value = parentContext?.value
      if (!value)
        return []
      return [...(value.leadingClasses ?? []), ...(values.design === 'Auto' && value.context ? ibarContexts[value.context].contextClass.split(' ') : []), ...value.styleClasses]
    })
    const effectiveAriaLabelledBy = computed(() => values.ariaLabelledBy.length ? values.ariaLabelledBy : parentContext?.value?.ariaLabelledBy ? [parentContext.value.ariaLabelledBy] : [])
    const rootClasses = computed(() => [
      'sapMIBar',
      'sapMIBar-CTX',
      'sapMBar',
      ...contextClasses[values.design],
      values.translucent && supportsTouch() && 'sapMBarTranslucent',
      'sapMBar-CTX',
      ...new Set([...appliedContextClasses.value, ...parentContextClasses.value]),
      `sapMBarTitleAlign${values.titleAlignment}`,
    ])
    const contentAreas: Ui5BarArea[] = ['contentLeft', 'contentMiddle', 'contentRight']
    const areaClasses: Record<Ui5BarArea, string> = {
      contentLeft: 'sapMBarLeft',
      contentMiddle: 'sapMBarPH',
      contentRight: 'sapMBarRight',
    }
    let resizeObserver: ResizeObserver | undefined
    function setAreaStyles(next: Partial<Record<Ui5BarArea, Record<string, string>>>) {
      const merged: Record<Ui5BarArea, Record<string, string>> = { contentLeft: {}, contentMiddle: {}, contentRight: {}, ...next }
      const current = areaStyles.value
      const same = contentAreas.every((area) => {
        const keys = Object.keys(merged[area])
        return keys.length === Object.keys(current[area]).length && keys.every(key => current[area][key] === merged[area][key])
      })
      if (!same)
        areaStyles.value = merged
    }
    /** Measures with the layout styles cleared, like Bar#_updatePosition resets them before measuring. */
    function measureReset<T>(elements: HTMLElement[], properties: string[], measure: () => T): T {
      const saved = elements.map(element => properties.map(property => element.style.getPropertyValue(property)))
      elements.forEach(element => properties.forEach(property => element.style.removeProperty(property)))
      try {
        return measure()
      }
      finally {
        elements.forEach((element, index) => properties.forEach((property, propertyIndex) => {
          const value = saved[index]![propertyIndex]
          if (value)
            element.style.setProperty(property, value)
        }))
      }
    }
    // Bar#_getBarContainerWidth
    function barContainerWidth(container: HTMLElement) {
      const childrenWidth = [...container.children].reduce((sum, child) => sum + outerWidth(child as HTMLElement), 0)
      return Math.max(outerWidth(container), childrenWidth)
    }
    // Bar#_handleResize, Bar#_updatePosition and Bar#_getMidBarCss
    function syncMiddlePosition() {
      const element = root.value
      if (!element)
        return
      isRtl.value = getComputedStyle(element).direction === 'rtl'
      const left = element.querySelector<HTMLElement>(':scope > .sapMBarLeft')
      const right = element.querySelector<HTMLElement>(':scope > .sapMBarRight')
      const middle = element.querySelector<HTMLElement>(':scope > .sapMBarMiddle > .sapMBarPH')
      const hasLeft = Boolean(left?.children.length)
      const hasMiddle = Boolean(middle?.children.length)
      const hasRight = Boolean(right?.children.length)
      if ([hasLeft, hasMiddle, hasRight].filter(Boolean).length <= 1 || !left || !right || !middle) {
        setAreaStyles({})
        return
      }
      const measured = measureReset([left, right, middle], ['width', 'position', 'left', 'right', 'visibility'], () => {
        const middleStyle = getComputedStyle(middle)
        return {
          barWidth: outerWidth(element),
          rightWidth: outerWidth(right),
          leftWidth: barContainerWidth(left),
          middleWidth: outerWidth(middle),
          middleMargins: (Number.parseInt(middleStyle.marginLeft) || 0) + (Number.parseInt(middleStyle.marginRight) || 0),
        }
      })
      const { barWidth, rightWidth, leftWidth, middleWidth, middleMargins } = measured
      if (rightWidth > barWidth) {
        setAreaStyles({
          contentLeft: hasLeft ? { width: '0px' } : {},
          contentMiddle: hasMiddle ? { width: '0px', visibility: 'hidden' } : { visibility: 'hidden' },
          contentRight: { width: `${barWidth}px` },
        })
        return
      }
      if (barWidth < leftWidth + rightWidth) {
        setAreaStyles({
          contentLeft: { width: `${barWidth - rightWidth}px` },
          contentMiddle: { width: '0px', visibility: 'hidden' },
        })
        return
      }
      if (values.enableFlexBox) {
        setAreaStyles({ contentMiddle: { position: 'absolute', width: `${barWidth - leftWidth - rightWidth - middleMargins}px`, [isRtl.value ? 'right' : 'left']: `${leftWidth}px` } })
        return
      }
      const space = barWidth - leftWidth - rightWidth
      const overlapsLeft = leftWidth > barWidth / 2 - middleWidth / 2
      const overlapsRight = barWidth - rightWidth < barWidth / 2 + middleWidth / 2
      const alignment = values.titleAlignment
      setAreaStyles((alignment !== 'None' && alignment !== 'Center') || (space > 0 && (overlapsLeft || overlapsRight))
        ? { contentMiddle: { position: 'absolute', width: `${space}px`, left: `${isRtl.value ? rightWidth : leftWidth}px` } }
        : {})
    }
    function observeBarSize() {
      resizeObserver?.disconnect()
      const element = root.value
      if (!element || typeof ResizeObserver === 'undefined')
        return
      resizeObserver = new ResizeObserver(syncMiddlePosition)
      resizeObserver.observe(element)
      for (const selector of [':scope > .sapMBarLeft', ':scope > .sapMBarRight', ':scope > .sapMBarMiddle > .sapMBarPH']) {
        const area = element.querySelector<HTMLElement>(selector)
        if (area)
          resizeObserver.observe(area)
      }
    }
    let api!: Ui5BarPublicApi
    const isInteractiveControl = (child: unknown) => {
      if (!isVNode(child))
        return false
      if (typeof child.type === 'string')
        return ['a', 'button', 'input', 'select', 'textarea'].includes(child.type.toLowerCase())
      if (typeof child.type === 'object' && child.type !== null) {
        const type = child.type as { name?: string, __name?: string }
        return /Button|Link|Select|Input|Checkbox|Radio|Switch|MenuItem|Segmented/.test(type.name || type.__name || '')
      }
      return false
    }

    watch(() => props.visible, value => values.visible = value ?? true)
    watch(() => props.design, value => values.design = value ?? 'Auto')
    watch(() => props.titleAlignment, value => values.titleAlignment = value ?? 'None')
    watch(() => props.enableFlexBox, value => values.enableFlexBox = value ?? false)
    watch(() => props.translucent, value => values.translucent = value ?? false)
    for (const area of contentAreas) {
      watch(() => props[area] as Ui5BarProps[typeof area] | undefined, (value) => {
        values[area] = [...(value ?? [])] as never
      })
    }
    watch(() => props.ariaLabelledBy, value => values.ariaLabelledBy = [...(value ?? [])])
    onMounted(() => {
      void nextTick(() => {
        syncMiddlePosition()
        observeBarSize()
      })
      window.addEventListener('resize', syncMiddlePosition)
    })
    onUpdated(() => void nextTick(syncMiddlePosition))
    onBeforeUnmount(() => {
      resizeObserver?.disconnect()
      window.removeEventListener('resize', syncMiddlePosition)
    })

    function setProperty<Key extends 'visible' | 'design' | 'titleAlignment' | 'enableFlexBox' | 'translucent'>(key: Key, value: (typeof values)[Key]) {
      values[key] = value
      emit(`update:${key}`, value)
      return api
    }
    function setArea(area: Ui5BarArea, children: VNodeChild[]) {
      overriddenAreas.add(area)
      aggregations[area] = [...children]
      emit(`update:${area}`, [...children])
      return api
    }
    function addArea(area: Ui5BarArea, child: VNodeChild) {
      return setArea(area, [...areaContent(area), child])
    }
    function insertArea(area: Ui5BarArea, child: VNodeChild, index: number) {
      const children = [...areaContent(area)]
      children.splice(Math.max(0, Math.min(index, children.length)), 0, child)
      return setArea(area, children)
    }
    function removeArea(area: Ui5BarArea, index: number) {
      if (index < 0 || index >= areaContent(area).length)
        return null
      const next = [...areaContent(area)]
      const [removed] = next.splice(index, 1)
      setArea(area, next)
      return removed ?? null
    }
    function removeAllArea(area: Ui5BarArea) {
      const removed = [...areaContent(area)]
      setArea(area, [])
      return removed
    }
    function setAriaLabelledBy(value: string[]) {
      values.ariaLabelledBy = [...value]
      emit('update:ariaLabelledBy', [...value])
      return api
    }
    function addAriaLabelledBy(value: string) {
      return setAriaLabelledBy([...values.ariaLabelledBy, value])
    }
    function removeAriaLabelledBy(index: number) {
      if (index < 0 || index >= values.ariaLabelledBy.length)
        return null
      const next = [...values.ariaLabelledBy]
      const [removed] = next.splice(index, 1)
      setAriaLabelledBy(next)
      return removed ?? null
    }
    function removeAllAriaLabelledBy() {
      const removed = [...values.ariaLabelledBy]
      setAriaLabelledBy([])
      return removed
    }

    api = {
      getId: () => controlId.value,
      getDomRef: () => values.visible ? root.value : null,
      getMetadata: () => ui5BarMetadata,
      isA: name => ui5BarMetadata.isA(name),
      toString: () => `Element sap.m.Bar#${controlId.value}`,
      getVisible: () => values.visible,
      setVisible: value => setProperty('visible', value),
      getDesign: () => values.design,
      setDesign: value => setProperty('design', value),
      getTitleAlignment: () => values.titleAlignment,
      setTitleAlignment: value => setProperty('titleAlignment', value),
      getEnableFlexBox: () => values.enableFlexBox,
      setEnableFlexBox: value => setProperty('enableFlexBox', value),
      getTranslucent: () => values.translucent,
      setTranslucent: value => setProperty('translucent', value),
      getContentLeft: () => [...areaContent('contentLeft')],
      setContentLeft: value => setArea('contentLeft', value),
      addContentLeft: value => addArea('contentLeft', value),
      insertContentLeft: (child, index) => insertArea('contentLeft', child, index),
      removeContentLeft: index => removeArea('contentLeft', index),
      removeAllContentLeft: () => removeAllArea('contentLeft'),
      getContentMiddle: () => [...areaContent('contentMiddle')],
      setContentMiddle: value => setArea('contentMiddle', value),
      addContentMiddle: value => addArea('contentMiddle', value),
      insertContentMiddle: (child, index) => insertArea('contentMiddle', child, index),
      removeContentMiddle: index => removeArea('contentMiddle', index),
      removeAllContentMiddle: () => removeAllArea('contentMiddle'),
      getContentRight: () => [...areaContent('contentRight')],
      setContentRight: value => setArea('contentRight', value),
      addContentRight: value => addArea('contentRight', value),
      insertContentRight: (child, index) => insertArea('contentRight', child, index),
      removeContentRight: index => removeArea('contentRight', index),
      removeAllContentRight: () => removeAllArea('contentRight'),
      getHTMLTag: () => htmlTag.value,
      setHTMLTag: (value) => {
        htmlTag.value = value
        return api
      },
      getContext: () => ({ ...ibarContexts }),
      isContextSensitive: () => values.design === 'Auto',
      applyTagAndContextClassFor: (context) => {
        const options = ibarContexts[context]
        if (!options)
          return api
        htmlTag.value = options.tag
        if (values.design === 'Auto')
          appliedContextClasses.value = [...new Set([...appliedContextClasses.value, ...options.contextClass.split(' ')])]
        return api
      },
      _getRootAccessibilityRole: () => rootAccessibilityRole.value,
      _setRootAccessibilityRole: (value) => {
        rootAccessibilityRole.value = value
        return api
      },
      _getRootAriaLevel: () => rootAriaLevel.value,
      _setRootAriaLevel: (value) => {
        rootAriaLevel.value = value
        return api
      },
      _getAccessibilityRole: () => accessibilityRole(currentAreas()),
      getAriaLabelledBy: () => [...values.ariaLabelledBy],
      setAriaLabelledBy,
      addAriaLabelledBy,
      removeAriaLabelledBy,
      removeAllAriaLabelledBy,
    }
    expose(withUi5ControlBase(api, ui5BarMetadata, { instance: getCurrentInstance() }))

    /** Expands slot fragments so every control is a direct bar child, like SAP aggregation content. */
    function flattenChildren(children: unknown[]): unknown[] {
      return children.flatMap((child) => {
        if (!isVNode(child))
          return [child]
        if (child.type === Comment)
          return []
        if (child.type === Fragment)
          return Array.isArray(child.children) ? flattenChildren(child.children) : []
        return [child]
      })
    }
    function currentAreas() {
      return contentAreas.map(area => flattenChildren(areaContent(area)))
    }
    // Bar#_getAccessibilityRole
    function accessibilityRole(areas: unknown[][]) {
      const interactiveCount = areas.reduce((count, children) => count + children.filter(isInteractiveControl).length, 0)
      if (rootAccessibilityRole.value === 'toolbar' && interactiveCount < 2)
        return undefined
      return rootAccessibilityRole.value || undefined
    }
    const containerIds: Record<Ui5BarArea, string> = { contentLeft: 'BarLeft', contentMiddle: 'BarPH', contentRight: 'BarRight' }
    function renderArea(area: Ui5BarArea, children: unknown[], onlyArea: boolean, anyContent: boolean) {
      const id = `${controlId.value}-${containerIds[area]}`
      if (area === 'contentMiddle' && values.enableFlexBox) {
        // BarRenderer renders an internal sap.m.HBox (alignItems Center) as the middle placeholder.
        const hbox = h('div', {
          id,
          class: ['sapMFlexBox', 'sapMHBox', 'sapMFlexBoxJustifyStart', 'sapMFlexBoxAlignItemsCenter', 'sapMFlexBoxWrapNoWrap', 'sapMFlexBoxAlignContentStretch', 'sapMFlexBoxBGTransparent', 'sapMBarPH', onlyArea && 'sapMBarFlexBoxWidth100'],
          style: areaStyles.value[area],
        }, children.map(child => h('div', { class: ['sapMFlexItemAlignAuto', 'sapMFlexBoxBGTransparent', 'sapMFlexItem'], style: flexItemStyle }, [child as VNodeChild])))
        return h('div', { id: `${controlId.value}-BarMiddle`, class: 'sapMBarMiddle' }, [hbox])
      }
      const barChildren = children.map(child => isVNode(child)
        ? cloneVNode(child, { class: 'sapMBarChild' })
        : h('span', { class: 'sapMBarChild' }, child as string))
      // Bar#_handleResize marks empty containers only while the bar has content and flex box mode is off.
      const empty = anyContent && !children.length && !values.enableFlexBox
      const container = h('div', {
        id,
        class: [areaClasses[area], 'sapMBarContainer', isRtl.value && area === 'contentRight' && 'sapMRTL', empty && 'sapMBarEmpty'],
        style: { ...(onlyArea ? { width: '100%' } : {}), ...areaStyles.value[area] },
      }, barChildren)
      return area === 'contentMiddle'
        ? h('div', { id: `${controlId.value}-BarMiddle`, class: 'sapMBarMiddle' }, [container])
        : container
    }

    return (): VNode => {
      if (!values.visible)
        return h('span', { 'id': `sap-ui-invisible-${controlId.value}`, 'data-sap-ui': `sap-ui-invisible-${controlId.value}`, 'aria-hidden': 'true', 'class': 'sapUiHiddenPlaceholder' })

      const areas = currentAreas()
      const areaHasContent = areas.map(children => children.length > 0)
      const role = accessibilityRole(areas)
      const onlyAreaIndex = areaHasContent.filter(Boolean).length === 1 ? areaHasContent.findIndex(Boolean) : -1
      const anyContent = areaHasContent.includes(true)

      return h(htmlTag.value.toLowerCase(), {
        ...attrs,
        'id': controlId.value,
        'ref': root,
        'class': rootClasses.value,
        'role': role,
        'aria-level': rootAriaLevel.value,
        'aria-labelledby': role && effectiveAriaLabelledBy.value.length ? effectiveAriaLabelledBy.value.join(' ') : undefined,
        'data-sap-ui-fastnavgroup': 'true',
        'title': props.tooltip || undefined,
      }, contentAreas.map((area, index) => renderArea(area, areas[index]!, onlyAreaIndex === index, anyContent)))
    }
  },
})
</script>
