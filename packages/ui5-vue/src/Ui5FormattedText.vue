<script lang="ts">
import type { VNodeChild } from 'vue'
import type { Ui5FormattedTextAlignment, Ui5FormattedTextDirection, Ui5FormattedTextLinkConversion, Ui5FormattedTextProps, Ui5FormattedTextPublicApi } from './ui5FormattedTextTypes'
import { cloneVNode, computed, defineComponent, getCurrentInstance, h, isVNode, ref, shallowReactive, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5FormattedTextMetadata } from './ui5FormattedTextMetadata'
import { convertUi5FormattedTextLinks, sanitizeUi5FormattedText } from './ui5FormattedTextPolicy'

const placeholderPattern = /\uE000(\d+)\uE001/g

export default defineComponent({
  name: 'Ui5FormattedText',
  props: {
    id: { type: String, default: undefined },
    visible: { type: Boolean, default: true },
    htmlText: { type: String, default: '' },
    width: { type: String, default: null },
    height: { type: String, default: null },
    convertLinksToAnchorTags: { type: String as () => Ui5FormattedTextLinkConversion, default: 'None' },
    convertedLinksDefaultTarget: { type: String, default: '_blank' },
    textDirection: { type: String as () => Ui5FormattedTextDirection, default: 'Inherit' },
    textAlign: { type: String as () => Ui5FormattedTextAlignment, default: 'Begin' },
    disableStyleAttribute: { type: Boolean, default: false },
    controls: { type: Array, default: () => [] },
    tooltip: { type: String, default: null },
  },
  emits: ['update:visible', 'update:htmlText', 'update:width', 'update:height', 'update:convertLinksToAnchorTags', 'update:convertedLinksDefaultTarget', 'update:textDirection', 'update:textAlign', 'update:disableStyleAttribute', 'update:controls', 'update:tooltip'],
  setup(rawProps, { attrs, emit, expose }) {
    const props = rawProps as Ui5FormattedTextProps
    const generatedId = useId()
    const controlId = computed(() => props.id || `ui5-formatted-text-${generatedId}`)
    const root = ref<HTMLElement | null>(null)
    const values = shallowReactive({
      visible: props.visible ?? true,
      htmlText: sanitizeUi5FormattedText(props.htmlText ?? ''),
      width: props.width ?? null,
      height: props.height ?? null,
      convertLinksToAnchorTags: props.convertLinksToAnchorTags ?? 'None',
      convertedLinksDefaultTarget: props.convertedLinksDefaultTarget ?? '_blank',
      textDirection: props.textDirection ?? 'Inherit',
      textAlign: props.textAlign ?? 'Begin',
      disableStyleAttribute: props.disableStyleAttribute ?? false,
      controls: [...(props.controls ?? [])],
      tooltip: props.tooltip ?? null,
    })
    let limitedRenderingRules = false
    let api!: Ui5FormattedTextPublicApi

    watch(() => props.visible, value => values.visible = value ?? true)
    watch(() => props.htmlText, value => values.htmlText = sanitizeUi5FormattedText(value ?? '', { limited: limitedRenderingRules }))
    watch(() => props.width, value => values.width = value ?? null)
    watch(() => props.height, value => values.height = value ?? null)
    watch(() => props.convertLinksToAnchorTags, value => values.convertLinksToAnchorTags = value ?? 'None')
    watch(() => props.convertedLinksDefaultTarget, value => values.convertedLinksDefaultTarget = value ?? '_blank')
    watch(() => props.textDirection, value => values.textDirection = value ?? 'Inherit')
    watch(() => props.textAlign, value => values.textAlign = value ?? 'Begin')
    watch(() => props.disableStyleAttribute, value => values.disableStyleAttribute = value ?? false)
    watch(() => props.controls, value => values.controls = [...(value ?? [])])
    watch(() => props.tooltip, value => values.tooltip = value ?? null)

    function setProperty<Key extends 'visible' | 'htmlText' | 'width' | 'height' | 'convertLinksToAnchorTags' | 'convertedLinksDefaultTarget' | 'textDirection' | 'textAlign' | 'disableStyleAttribute' | 'tooltip'>(key: Key, value: (typeof values)[Key]) {
      values[key] = value as never
      emit(`update:${key}`, value)
      return api
    }
    function setControls(controls: VNodeChild[]) {
      values.controls = [...controls]
      emit('update:controls', [...controls])
      return api
    }
    function addControl(control: VNodeChild) {
      return setControls([...values.controls, control])
    }
    function insertControl(control: VNodeChild, index: number) {
      const next = [...values.controls]
      next.splice(Math.max(0, Math.min(index, next.length)), 0, control)
      return setControls(next)
    }
    function removeControl(index: number) {
      if (index < 0 || index >= values.controls.length)
        return null
      const next = [...values.controls]
      const [removed] = next.splice(index, 1)
      setControls(next)
      return removed ?? null
    }
    function removeAllControls() {
      const removed = [...values.controls]
      setControls([])
      return removed
    }
    function getProperty(name: keyof Omit<Ui5FormattedTextProps, 'id' | 'controls' | 'tooltip'>) {
      return values[name]
    }
    function setGenericProperty(name: keyof Omit<Ui5FormattedTextProps, 'id' | 'controls' | 'tooltip'>, value: unknown) {
      switch (name) {
        case 'visible': return setProperty('visible', Boolean(value))
        case 'htmlText': return setProperty('htmlText', sanitizeUi5FormattedText(String(value ?? ''), { limited: limitedRenderingRules }))
        case 'width': return setProperty('width', value == null ? null : String(value))
        case 'height': return setProperty('height', value == null ? null : String(value))
        case 'convertLinksToAnchorTags': return setProperty('convertLinksToAnchorTags', value as Ui5FormattedTextLinkConversion)
        case 'convertedLinksDefaultTarget': return setProperty('convertedLinksDefaultTarget', String(value ?? ''))
        case 'textDirection': return setProperty('textDirection', value as Ui5FormattedTextDirection)
        case 'textAlign': return setProperty('textAlign', value as Ui5FormattedTextAlignment)
        case 'disableStyleAttribute': return setProperty('disableStyleAttribute', Boolean(value))
      }
      return api
    }
    function setUseLimitedRenderingRules(value: boolean) {
      limitedRenderingRules = value
      values.htmlText = sanitizeUi5FormattedText(values.htmlText, { limited: value })
      return api
    }
    function getDisplayHtml() {
      const converted = convertUi5FormattedTextLinks(values.htmlText, values.convertLinksToAnchorTags, values.convertedLinksDefaultTarget)
      return sanitizeUi5FormattedText(converted, { limited: limitedRenderingRules, disableStyleAttribute: values.disableStyleAttribute })
        .replace(/%%(\d+)/g, '\uE000$1\uE001')
    }
    function controlAt(index: number): VNodeChild | undefined {
      const control = values.controls[index]
      return isVNode(control) ? cloneVNode(control, { key: `${controlId.value}-control-${index}` }) : control
    }
    function renderText(text: string): VNodeChild[] {
      const result: VNodeChild[] = []
      let previous = 0
      placeholderPattern.lastIndex = 0
      for (const match of text.matchAll(placeholderPattern)) {
        const index = match.index ?? 0
        if (index > previous)
          result.push(text.slice(previous, index))
        const child = controlAt(Number(match[1]))
        if (child != null)
          result.push(child)
        previous = index + match[0].length
      }
      if (previous < text.length)
        result.push(text.slice(previous))
      return result
    }
    function renderNode(node: Node): VNodeChild[] {
      if (node.nodeType === Node.TEXT_NODE)
        return renderText(node.textContent ?? '')
      if (!(node instanceof Element))
        return []
      const tag = node.tagName.toLowerCase()
      const props: Record<string, string> = {}
      for (const attribute of [...node.attributes])
        props[attribute.name] = attribute.value
      const children = [...node.childNodes].flatMap(renderNode)
      return [h(tag, props, children)]
    }
    function renderContent(): VNodeChild[] | undefined {
      const html = getDisplayHtml()
      const Parser = typeof DOMParser !== 'undefined' ? DOMParser : typeof document !== 'undefined' ? document.defaultView?.DOMParser : undefined
      if (!Parser)
        return undefined
      const parsed = new Parser().parseFromString(`<div>${html}</div>`, 'text/html')
      return [...(parsed.body.firstElementChild?.childNodes ?? [])].flatMap(renderNode)
    }

    api = {
      getId: () => controlId.value,
      getDomRef: () => values.visible ? root.value : null,
      getFocusDomRef: () => root.value?.querySelector('a') ?? null,
      getMetadata: () => ui5FormattedTextMetadata,
      isA: name => ui5FormattedTextMetadata.isA(name),
      toString: () => `Element sap.m.FormattedText#${controlId.value}`,
      getVisible: () => values.visible,
      setVisible: value => setProperty('visible', value),
      getHtmlText: () => values.htmlText,
      setHtmlText: value => setProperty('htmlText', sanitizeUi5FormattedText(value, { limited: limitedRenderingRules })),
      getWidth: () => values.width,
      setWidth: value => setProperty('width', value),
      getHeight: () => values.height,
      setHeight: value => setProperty('height', value),
      getConvertLinksToAnchorTags: () => values.convertLinksToAnchorTags,
      setConvertLinksToAnchorTags: value => setProperty('convertLinksToAnchorTags', value),
      getConvertedLinksDefaultTarget: () => values.convertedLinksDefaultTarget,
      setConvertedLinksDefaultTarget: value => setProperty('convertedLinksDefaultTarget', value),
      getTextDirection: () => values.textDirection,
      setTextDirection: value => setProperty('textDirection', value),
      getTextAlign: () => values.textAlign,
      setTextAlign: value => setProperty('textAlign', value),
      getDisableStyleAttribute: () => values.disableStyleAttribute,
      setDisableStyleAttribute: value => setProperty('disableStyleAttribute', value),
      getControls: () => [...values.controls],
      setControls,
      addControl,
      insertControl,
      indexOfControl: control => values.controls.indexOf(control),
      removeControl,
      removeAllControls,
      destroyControls: () => {
        removeAllControls()
        return api
      },
      getProperty,
      setProperty: setGenericProperty,
      setUseLimitedRenderingRules,
      getAccessibilityInfo: () => ({ description: values.htmlText.replace(/<[^>]*>/g, '').replace(/%%(\d+)/g, (_placeholder, index: string) => String((values.controls[Number(index)] as { props?: { text?: string } } | undefined)?.props?.text ?? '')) }),
    }
    expose(withUi5ControlBase(api, ui5FormattedTextMetadata, { instance: getCurrentInstance() }))

    return () => {
      if (!values.visible) {
        return h('span', {
          'id': `sap-ui-invisible-${controlId.value}`,
          'data-sap-ui': `sap-ui-invisible-${controlId.value}`,
          'aria-hidden': 'true',
          'class': 'sapUiHiddenPlaceholder',
        })
      }
      const classes = ['sapMFT', values.width && 'sapMFTOverflowWidth', values.height && 'sapMFTOverflowHeight']
      const style: Record<string, string> = {}
      if (values.width)
        style.width = values.width
      if (values.height)
        style.height = values.height
      if (values.textAlign !== 'Initial')
        style.textAlign = values.textAlign.toLowerCase()
      const children = renderContent()
      return h('div', {
        ...attrs,
        id: controlId.value,
        ref: root,
        class: classes,
        dir: values.textDirection === 'Inherit' ? undefined : values.textDirection.toLowerCase(),
        title: values.tooltip || undefined,
        style,
      }, children)
    }
  },
})
</script>

<style>
.sapMFT {
  font-family: var(--sapFontFamily);
  vertical-align: top;
  font-size: var(--sapFontSize);
}

.sapMFT .sapMLnk {
  font-size: inherit;
  display: initial;
  white-space: initial;
  overflow: initial;
  text-overflow: initial;
  word-wrap: initial;
}

.sapMFT .sapMTitle {
  display: inherit;
}

.sapMFTOverflowWidth {
  overflow-x: auto;
}

.sapMFTOverflowHeight {
  overflow-y: auto;
}

.sapUiInverted-CTX .sapMFT {
  color: var(--sapContent_ContrastTextColor);
}

.sapUiInverted-CTX .sapUiTable .sapMFT {
  color: var(--sapTextColor);
}
</style>
