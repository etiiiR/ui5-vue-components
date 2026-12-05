import { describe, expect, it } from 'vitest'
import { sanitizeMessageStripFormattedText } from '../../packages/ui5-vue/src/ui5FormattedText'

describe('sap.m.FormattedText limited MessageStrip policy', () => {
  it('preserves the supported inline tags and adds the UI5 link class and safe target', () => {
    expect(sanitizeMessageStripFormattedText('<strong>Saved</strong> <em>successfully</em> <a href="https://example.com">Details</a><br><u>Review</u>'))
      .toBe('<strong>Saved</strong> <em>successfully</em> <a href="https://example.com" target="_blank" rel="noopener noreferrer" class="sapMLnk">Details</a><br><u>Review</u>')
  })

  it('drops disallowed element subtrees and escapes text nodes', () => {
    expect(sanitizeMessageStripFormattedText('<script>alert(1)</script><strong>Safe & sound</strong><img src=x> remains safe'))
      .toBe('<strong>Safe &amp; sound</strong> remains safe')
  })

  it('blocks executable link protocols and dangerous inline CSS', () => {
    expect(sanitizeMessageStripFormattedText('<a href="javascript:alert(1)">unsafe</a><span style="color:red;background:url(javascript:alert(1))">safe style</span>'))
      .toBe('<a href="#" class="sapMLnk">unsafe</a><span style="color: red">safe style</span>')
  })

  it('supports sanitized inline SAP icon spans', () => {
    expect(sanitizeMessageStripFormattedText('<span class="sapUiIcon" style="font-family:SAP-icons" data-sap-ui-icon-content="\uE00A">x</span>'))
      .toBe('<span class="sapUiIcon" style="font-family: SAP-icons" data-sap-ui-icon-content="\uE00A">x</span>')
  })
})
