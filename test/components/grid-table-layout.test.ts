import { describe, expect, it } from 'vitest'
import { measureHorizontalScrollbarHeight } from '../../packages/ui5-vue/src/ui5TableLayout'

describe('sap.ui.table scroll viewport layout', () => {
  it('excludes viewport borders from the horizontal scrollbar reservation', () => {
    const scrollArea = document.createElement('div')
    scrollArea.style.borderTop = '2px solid transparent'
    scrollArea.style.borderBottom = '1px solid transparent'
    document.body.append(scrollArea)
    Object.defineProperties(scrollArea, {
      scrollWidth: { configurable: true, value: 900 },
      clientWidth: { configurable: true, value: 500 },
      offsetHeight: { configurable: true, value: 500 },
      clientHeight: { configurable: true, value: 483 },
    })

    try {
      expect(measureHorizontalScrollbarHeight(scrollArea)).toBe(14)
    }
    finally {
      scrollArea.remove()
    }
  })

  it('returns zero when content does not overflow horizontally', () => {
    const scrollArea = document.createElement('div')
    Object.defineProperties(scrollArea, {
      scrollWidth: { configurable: true, value: 500 },
      clientWidth: { configurable: true, value: 500 },
      offsetHeight: { configurable: true, value: 500 },
      clientHeight: { configurable: true, value: 483 },
    })

    expect(measureHorizontalScrollbarHeight(scrollArea)).toBe(0)
  })

  it('reserves the platform scrollbar height when native scrollbars overlay content', () => {
    const scrollArea = document.createElement('div')
    Object.defineProperties(scrollArea, {
      scrollWidth: { configurable: true, value: 900 },
      clientWidth: { configurable: true, value: 500 },
      offsetHeight: { configurable: true, value: 500 },
      clientHeight: { configurable: true, value: 499 },
    })

    expect(measureHorizontalScrollbarHeight(scrollArea, 16)).toBe(16)
  })
})
