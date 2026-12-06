// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { compileScript, parse } from 'vue/compiler-sfc'
import { createVueStoryExamples } from '../../.storybook/vueStoryExampleSource'

function examplesFrom(component: string) {
  const file = resolve(`packages/ui5-vue/src/${component}.stories.ts`)
  return createVueStoryExamples(file, readFileSync(file, 'utf8'))
}

describe('vue story examples', () => {
  it.each([
    ['Ui5Switch', 'Controlled', ['const state = ref(false)', 'v-model:state="state"', 'Set On']],
    ['Ui5ShellBar', 'WithSearchManager', ['withSearchManager: true', 'Ui5SearchManager', 'data:image/svg+xml']],
    ['Ui5CommandPalette', 'PurchaseOrderReview', ['Ui5ChangeReview', 'Ui5CommandPalette', 'Ui5DataTable']],
    ['Ui5GridTable', 'Basic', ['sapUiSizeCompact', 'Notebook Basic 15']],
  ])('compiles the %s %s example with its demo data and interaction', (component, story, details) => {
    const result = examplesFrom(component)
    expect(result.failures).toEqual({})
    const code = result.examples[story]!
    expect(code).toContain('<script setup lang="ts">')
    expect(code).toContain('<template>')
    expect(code).not.toContain('@storybook/')
    for (const text of details)
      expect(code).toContain(text)
    const { descriptor, errors } = parse(code)
    expect(errors).toEqual([])
    expect(() => compileScript(descriptor, { id: story, inlineTemplate: true })).not.toThrow()
  })

  it('leaves interactive args and authored examples to Storybook', () => {
    expect(examplesFrom('Ui5Button').examples.Emphasized).toBeUndefined()
    expect(examplesFrom('Ui5FlexibleColumnLayout').examples).toEqual({})
  })
})
