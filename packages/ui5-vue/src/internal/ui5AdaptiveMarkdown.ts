import type { VNode } from 'vue'
import { defineComponent, h } from 'vue'

/**
 * The markdown that sap.ui.integration renders in Adaptive Card text when the manifest sets
 * `sap.card/configuration/enableMarkdown` (markdown-it in UI5). Built as Vue nodes, never as HTML:
 * paragraphs, line breaks, bulleted and numbered lists, **bold**, *italic* / _italic_, ~~strikethrough~~,
 * `code` and [links](https://…) to http, https and mailto addresses.
 */

const inlinePattern = /\*\*(.+?)\*\*|__(.+?)__|~~(.+?)~~|\*(.+?)\*|_(.+?)_|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/

function safeLink(href: string) {
  try {
    const url = new URL(href)
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : undefined
  }
  catch {
    return undefined
  }
}

function inline(source: string): Array<VNode | string> {
  const nodes: Array<VNode | string> = []
  let rest = source
  for (let match = inlinePattern.exec(rest); match; match = inlinePattern.exec(rest)) {
    if (match.index)
      nodes.push(rest.slice(0, match.index))
    const [whole, bold, boldUnderscore, strike, italic, italicUnderscore, code, linkText, href] = match
    if (bold ?? boldUnderscore)
      nodes.push(h('strong', inline(bold ?? boldUnderscore!)))
    else if (strike)
      nodes.push(h('s', inline(strike)))
    else if (italic ?? italicUnderscore)
      nodes.push(h('em', inline(italic ?? italicUnderscore!)))
    else if (code)
      nodes.push(h('code', code))
    else if (linkText)
      nodes.push(safeLink(href!) ? h('a', { href: safeLink(href!), target: '_blank', rel: 'noopener noreferrer' }, inline(linkText)) : linkText)
    rest = rest.slice(match.index + whole.length)
  }
  if (rest)
    nodes.push(rest)
  return nodes
}

function lines(paragraph: readonly string[]) {
  return paragraph.flatMap((line, index) => index ? [h('br'), ...inline(line)] : inline(line))
}

export function renderAdaptiveMarkdown(source: string): VNode[] {
  const blocks: VNode[] = []
  let paragraph: string[] = []
  let list: { ordered: boolean, items: string[] } | undefined
  const flush = () => {
    if (paragraph.length)
      blocks.push(h('p', lines(paragraph)))
    if (list)
      blocks.push(h(list.ordered ? 'ol' : 'ul', list.items.map(item => h('li', inline(item)))))
    paragraph = []
    list = undefined
  }
  for (const line of source.split(/\r?\n/)) {
    const item = /^\s*(?:([-*+])|\d+[.)])\s(.*)$/.exec(line)
    if (!line.trim()) {
      flush()
    }
    else if (item) {
      const ordered = !item[1]
      if (paragraph.length || (list && list.ordered !== ordered))
        flush()
      list ??= { ordered, items: [] }
      list.items.push(item[2]!.trim())
    }
    else {
      if (list)
        flush()
      paragraph.push(line.trim())
    }
  }
  flush()
  return blocks
}

/** Renders Adaptive Card text as markdown inside the element's own block. */
export const Ui5AdaptiveMarkdown = defineComponent({
  name: 'Ui5AdaptiveMarkdown',
  props: { text: { type: String, required: true } },
  setup(props) {
    return () => h('div', { class: 'ui5-adaptive-markdown' }, renderAdaptiveMarkdown(props.text))
  },
})
