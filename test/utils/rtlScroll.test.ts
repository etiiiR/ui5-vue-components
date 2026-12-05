import type { RtlScrollModel } from '../../packages/ui5-vue/src/utils/rtlScroll'
import { describe, expect, it } from 'vitest'
import { getRtlScrollPositions } from '../../packages/ui5-vue/src/utils/rtlScroll'

describe('rtl scroll position normalization', () => {
  it.each([
    { model: 'negative', start: 0, middle: -100, end: -200 },
    { model: 'reverse', start: 0, middle: 100, end: 200 },
    { model: 'default', start: 200, middle: 100, end: 0 },
  ] as const satisfies Array<{ model: RtlScrollModel, start: number, middle: number, end: number }>)('normalizes the $model scroll model', ({ model, start, middle, end }) => {
    const element = (scrollLeft: number) => ({ scrollLeft, scrollWidth: 300, clientWidth: 100 })

    expect(getRtlScrollPositions(element(start), model)).toEqual({ left: 200, right: 0 })
    expect(getRtlScrollPositions(element(middle), model)).toEqual({ left: 100, right: 100 })
    expect(getRtlScrollPositions(element(end), model)).toEqual({ left: 0, right: 200 })
  })
})
