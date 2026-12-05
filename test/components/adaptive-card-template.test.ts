/* eslint-disable no-template-curly-in-string -- Adaptive Card templates write ${…} bindings in plain strings. */
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import { expandAdaptiveTemplate } from '../../packages/ui5-vue/src/internal/ui5AdaptiveCardTemplate'
import { renderAdaptiveMarkdown } from '../../packages/ui5-vue/src/internal/ui5AdaptiveMarkdown'

describe('adaptive Card templating', () => {
  const data = { title: 'Orders', count: 3, owner: { name: 'Ada' }, items: [{ id: 'a', qty: 2 }, { id: 'b', qty: 0 }, { id: 'c', qty: 5 }] }

  it('keeps the type of a whole binding and interpolates bindings inside text', () => {
    expect(expandAdaptiveTemplate({ text: '${count}', label: '${title} (${count}) by ${owner.name}' }, data))
      .toEqual({ text: 3, label: 'Orders (3) by Ada' })
  })

  it('repeats an element per $data entry with $index and $root, and drops it when $when is false', () => {
    const template = { body: [{ $data: '${items}', $when: '${qty > 0}', type: 'TextBlock', text: '${$index}: ${id} of ${$root.title}' }] }
    expect(expandAdaptiveTemplate(template, data)).toEqual({ body: [
      { type: 'TextBlock', text: '0: a of Orders' },
      { type: 'TextBlock', text: '2: c of Orders' },
    ] })
  })

  it('switches the context to an object $data', () => {
    expect(expandAdaptiveTemplate({ items: [{ $data: '${owner}', text: 'Hi ${name}' }] }, data)).toEqual({ items: [{ text: 'Hi Ada' }] })
  })

  it('evaluates operators and prebuilt functions without eval', () => {
    const template = {
      a: '${if(count >= 3, \'many\', \'few\')}',
      b: '${toUpper(owner.name) + \'!\'}',
      c: '${count * 2 + 1}',
      d: '${length(items)}',
      e: '${!exists(missing) && empty(\'\')}',
      f: '${join(split(\'x,y\', \',\'), \'+\')}',
      g: '${items[2].id}',
      h: '${formatNumber(1234.5, 1, \'en-US\')}',
    }
    expect(expandAdaptiveTemplate(template, data)).toEqual({ a: 'many', b: 'ADA!', c: 7, d: 3, e: true, f: 'x+y', g: 'c', h: '1,234.5' })
  })

  it('leaves unresolved and invalid bindings as written', () => {
    expect(expandAdaptiveTemplate({ a: '${missing.value}', b: 'Total: ${nope(1)}', c: '${constructor}', d: '${1 +}' }, data))
      .toEqual({ a: '${missing.value}', b: 'Total: ${nope(1)}', c: '${constructor}', d: '${1 +}' })
  })
})

describe('adaptive Card markdown', () => {
  function html(source: string) {
    return mount({ render: () => h('div', renderAdaptiveMarkdown(source)) }).html()
  }

  it('renders emphasis, code, lists and safe links', () => {
    const output = html('**Bold** and _italic_ ~~gone~~ `x`\nnext line\n\n- one\n- [two](https://example.com)\n\n1. first')
    expect(output).toContain('<strong>Bold</strong>')
    expect(output).toContain('<em>italic</em>')
    expect(output).toContain('<s>gone</s>')
    expect(output).toContain('<code>x</code>')
    expect(output).toContain('<br>')
    expect(output).toMatch(/<ul>\s*<li>one<\/li>\s*<li><a href="https:\/\/example.com\/" target="_blank" rel="noopener noreferrer">two<\/a><\/li>\s*<\/ul>/)
    expect(output).toMatch(/<ol>\s*<li>first<\/li>\s*<\/ol>/)
  })

  it('never creates HTML from the text or links to script URLs', () => {
    const output = html('<img src=x onerror=alert(1)> [click](javascript:alert(1))')
    expect(output).not.toContain('<img')
    expect(output).toContain('&lt;img')
    expect(output).not.toContain('href')
    expect(output).toContain('click')
  })
})
