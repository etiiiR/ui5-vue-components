const limitedTags = new Set(['a', 'br', 'em', 'span', 'strong', 'u'])
const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])
const styleProperties = new Set(['background-color', 'color', 'font-family', 'font-size', 'font-style', 'font-weight', 'text-decoration', 'vertical-align'])

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll('\'', '&#39;')
}

function attributes(source: string) {
  const result: Record<string, string> = {}
  const pattern = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g
  for (const match of source.matchAll(pattern))
    result[match[1]!.toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? ''
  return result
}

function safeHref(value: string) {
  const href = value.trim()
  if (!href || [...href].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127) || href.includes('\\'))
    return false
  const lowerHref = href.toLowerCase()
  if (/^[a-z][a-z\d+.-]*:/.test(lowerHref))
    return /^(?:https?:|mailto:|tel:)/.test(lowerHref)
  return true
}

function safeStyle(value: string) {
  return value.split(';').flatMap((declaration) => {
    const separator = declaration.indexOf(':')
    if (separator < 1)
      return []
    const property = declaration.slice(0, separator).trim().toLowerCase()
    const content = declaration.slice(separator + 1).trim()
    if (!styleProperties.has(property) || !content || /[;{}<>]|url\s*\(|expression\s*\(/i.test(content))
      return []
    if (property === 'font-family' && !/^['"\w\s,-]+$/.test(content))
      return []
    return [`${property}: ${content}`]
  }).join('; ')
}

/** Applies sap.m.FormattedText's limited MessageStrip tag/attribute policy. */
export function sanitizeMessageStripFormattedText(text: string) {
  const tokens = text.match(/<!--[\s\S]*?-->|<\/?[a-z][^>]*>|[^<]+|</gi) ?? []
  const output: string[] = []
  const openTags: string[] = []
  const skippedTags: string[] = []

  for (const token of tokens) {
    if (token.startsWith('<!--') || token.startsWith('<!'))
      continue
    const tagContent = token.startsWith('<') && token.endsWith('>') ? token.slice(1, -1).trim() : ''
    const closing = tagContent.startsWith('/')
    const content = closing ? tagContent.slice(1).trimStart() : tagContent
    const nameMatch = content.match(/^[a-z][\w-]*/i)
    if (nameMatch) {
      const name = nameMatch[0].toLowerCase()
      const selfClosing = /\/\s*>$/.test(token) || voidTags.has(name)

      if (skippedTags.length) {
        if (!closing && !selfClosing) {
          skippedTags.push(name)
        }
        else if (closing) {
          const index = skippedTags.lastIndexOf(name)
          if (index >= 0)
            skippedTags.length = index
        }
        continue
      }

      if (closing) {
        const index = openTags.lastIndexOf(name)
        if (index >= 0) {
          while (openTags.length > index)
            output.push(`</${openTags.pop()!}>`)
        }
        continue
      }

      if (!limitedTags.has(name)) {
        if (!selfClosing)
          skippedTags.push(name)
        continue
      }
      const input = attributes(content.slice(nameMatch[0].length))
      const rendered: string[] = []
      if (name === 'a') {
        const href = input.href
        if (href)
          rendered.push(`href="${escapeHtml(safeHref(href) ? href : '#')}"`)
        const target = input.target || (href && safeHref(href) ? '_blank' : '')
        if (target)
          rendered.push(`target="${escapeHtml(target)}"`)
        if (target === '_blank')
          rendered.push('rel="noopener noreferrer"')
        rendered.push('class="sapMLnk"')
      }
      else if (name === 'span') {
        if (input.class && /^[\w\s-]+$/.test(input.class))
          rendered.push(`class="${escapeHtml(input.class)}"`)
        if (input.style) {
          const style = safeStyle(input.style)
          if (style)
            rendered.push(`style="${escapeHtml(style)}"`)
        }
        if (input['data-sap-ui-icon-content'])
          rendered.push(`data-sap-ui-icon-content="${escapeHtml(input['data-sap-ui-icon-content'])}"`)
      }
      output.push(`<${name}${rendered.length ? ` ${rendered.join(' ')}` : ''}>`)
      if (!selfClosing)
        openTags.push(name)
      continue
    }

    if (!skippedTags.length)
      output.push(escapeHtml(token))
  }

  while (openTags.length)
    output.push(`</${openTags.pop()!}>`)
  return output.join('')
}
