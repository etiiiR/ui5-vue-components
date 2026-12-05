const allowedTags = new Set(['a', 'abbr', 'bdi', 'blockquote', 'br', 'cite', 'code', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'pre', 'strong', 'span', 'u', 's', 'dl', 'dt', 'dd', 'ul', 'ol', 'li'])
const limitedTags = new Set(['a', 'br', 'em', 'span', 'strong', 'u'])
const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll('\'', '&#39;')
}

function parseAttributes(source: string) {
  const result: Record<string, string> = {}
  const pattern = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g
  for (const match of source.matchAll(pattern))
    result[match[1]!.toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? ''
  return result
}

function isSafeUrl(value: string) {
  const href = value.trim()
  if (!href || [...href].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127) || href.includes('\\'))
    return false
  const scheme = href.match(/^([a-z][\w+.-]*):/i)?.[1]?.toLowerCase()
  return !scheme || ['http', 'https', 'ftp', 'mailto', 'tel'].includes(scheme)
}

function sanitizeStyle(value: string) {
  return value.split(';').flatMap((declaration) => {
    const separator = declaration.indexOf(':')
    if (separator < 1)
      return []
    const property = declaration.slice(0, separator).trim().toLowerCase()
    const content = declaration.slice(separator + 1).trim()
    if (!/^(?:--[\w-]+|[a-z-]+)$/.test(property) || property === 'position' || !content || /[;{}<>]|url\s*\(|expression\s*\(|javascript\s*:|@import|-moz-binding|behavior\s*:/i.test(content))
      return []
    return [`${property}: ${content}`]
  }).join('; ')
}

/** Sanitizes sap.m.FormattedText markup using the OpenUI5 tag and attribute policy. */
export function sanitizeUi5FormattedText(text: string, options: { disableStyleAttribute?: boolean, limited?: boolean } = {}) {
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
    const tagMatch = content.match(/^[a-z][\w-]*/i)
    if (!tagMatch) {
      if (!skippedTags.length)
        output.push(escapeHtml(token))
      continue
    }

    const name = tagMatch[0].toLowerCase()
    const selfClosing = /\/\s*>$/.test(token) || voidTags.has(name)
    if (skippedTags.length) {
      if (!closing && !selfClosing) {
        skippedTags.push(name)
      }
      else if (closing) {
        const index = skippedTags.lastIndexOf(name)
        if (index >= 0) {
          skippedTags.length = index
        }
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
    if (!(options.limited ? limitedTags : allowedTags).has(name)) {
      if (!selfClosing)
        skippedTags.push(name)
      continue
    }

    const input = parseAttributes(content.slice(tagMatch[0].length))
    const attrs: string[] = []
    const pushAttr = (key: string, value: string) => attrs.push(`${key}="${escapeHtml(value)}"`)
    if (name === 'a') {
      const href = input.href
      const validHref = !href || isSafeUrl(href)
      if (href)
        pushAttr('href', validHref ? href : '#')
      if (input.title)
        pushAttr('title', input.title)
      if (input.dir && /^(?:ltr|rtl|auto)$/i.test(input.dir))
        pushAttr('dir', input.dir)
      const target = input.target || (validHref ? '_blank' : '')
      if (target)
        pushAttr('target', target)
      if (target === '_blank')
        pushAttr('rel', 'noopener noreferrer')
      const cssClass = input.class && /^[\w\s-]+$/.test(input.class)
        ? input.class.split(/\s+/).includes('sapMLnk') ? input.class : `sapMLnk ${input.class}`
        : 'sapMLnk'
      pushAttr('class', cssClass)
    }
    else {
      const isTitle = name.startsWith('h') && /^h[1-6]$/.test(name)
      const titleClass = `sapMTitle sapMTitleStyle${name.toUpperCase()}`
      if (input.class && /^[\w\s-]+$/.test(input.class))
        pushAttr('class', isTitle && !input.class.includes(`sapMTitleStyle${name.toUpperCase()}`) ? `${titleClass} ${input.class}` : input.class)
      else if (isTitle)
        pushAttr('class', titleClass)
      if (input.dir && /^(?:ltr|rtl|auto)$/i.test(input.dir))
        pushAttr('dir', input.dir)
    }

    if (!options.disableStyleAttribute && input.style) {
      const style = sanitizeStyle(input.style)
      if (style)
        pushAttr('style', `${style}; position: static !important`)
    }
    // OpenUI5 enforces static positioning on every rendered descendant after rendering.
    if (!attrs.some(attr => attr.startsWith('style=')))
      pushAttr('style', 'position: static !important')
    output.push(`<${name}${attrs.length ? ` ${attrs.join(' ')}` : ''}>`)
    if (!selfClosing)
      openTags.push(name)
  }

  while (openTags.length)
    output.push(`</${openTags.pop()!}>`)
  return output.join('')
}

/* eslint regexp/prefer-w: off, regexp/no-useless-escape: off */
const protocolLink = /\b(?:https?|ftp):\/\/[-A-Z0-9+&@#\/%?=~_|!:,.;()$]*[-A-Z0-9+&@#\/%=~_|]/gi
const wwwLink = /www\.[^\s><]+(?:\b|$)/gi

function scanHtmlRanges(text: string) {
  const ranges: Array<{ start: number, end: number }> = []
  const lowerText = text.toLowerCase()
  let cursor = 0
  while (cursor < text.length) {
    const start = text.indexOf('<', cursor)
    if (start < 0)
      break
    let quote = ''
    let end = start + 1
    while (end < text.length) {
      const character = text[end]!
      if (quote) {
        if (character === quote)
          quote = ''
      }
      else if (character === '"' || character === '\'') {
        quote = character
      }
      else if (character === '>') {
        end++
        break
      }
      end++
    }
    if (end > text.length || text[end - 1] !== '>')
      break
    const tag = lowerText.slice(start, end)
    if (/^<a(?:\s|>)/.test(tag)) {
      const closingStart = lowerText.indexOf('</a', end)
      if (closingStart >= 0) {
        const closingEnd = text.indexOf('>', closingStart)
        if (closingEnd >= 0) {
          ranges.push({ start, end: closingEnd + 1 })
          cursor = closingEnd + 1
          continue
        }
      }
    }
    ranges.push({ start, end })
    cursor = end
  }
  return ranges
}

/** Mirrors sap.m.FormattedText link conversion before HTML sanitization. */
export function convertUi5FormattedTextLinks(text: string, mode: 'None' | 'ProtocolOnly' | 'All', target: string) {
  if (mode === 'None')
    return text
  const excluded = scanHtmlRanges(text)
  let converted = text.replace(protocolLink, (candidate, ...args) => {
    const offset = Number(args.at(-2))
    return excluded.some(range => range.start < offset && range.end > offset + candidate.length) || !isSafeUrl(candidate)
      ? candidate
      : `<a href="${escapeHtml(candidate)}" target="${escapeHtml(target)}">${candidate}</a>`
  })
  if (mode === 'All') {
    const allExcluded = scanHtmlRanges(converted)
    converted = converted.replace(wwwLink, (candidate, ...args) => {
      const offset = Number(args.at(-2))
      const href = `//${candidate}`
      return allExcluded.some(range => range.start < offset && range.end > offset + candidate.length) || !isSafeUrl(href)
        ? candidate
        : `<a href="${escapeHtml(href)}" target="${escapeHtml(target)}">${candidate}</a>`
    })
  }
  return converted
}
