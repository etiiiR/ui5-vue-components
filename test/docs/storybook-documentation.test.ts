import { describe, expect, it } from 'vitest'
import { compileScript, parse } from 'vue/compiler-sfc'
import { getComponentContract, getComponentDocumentation, getComponentGuide, getComponentStories, getDocumentedComponentTitles } from '../../.storybook/componentDocumentation'

describe('storybook component reference', () => {
  it.each(getDocumentedComponentTitles())('provides an overview and implementation for %s', (title) => {
    const reference = getComponentDocumentation(title)
    expect(getComponentGuide(title).markdown).toContain('### Common API')
    expect(reference.source).toContain('<script')
  })

  it('documents sample stories by their application sample instead of a missing component', () => {
    const reference = getComponentDocumentation('Samples/Fiori Floorplans')
    // The story imports several samples; the reference shows one of them (the first one imported).
    expect(reference.sourcePath).toMatch(/^src\/samples\/\w+Sample\.vue$/)
    expect(reference.source).toContain('<script')
    expect(reference.stories).toContain('title: \'Samples/Fiori Floorplans\'')
    expect(reference.markdown).not.toContain('packages/ui5-vue/src/Ui5FioriFloorplans.vue')
  })

  it('includes original setup and event handlers with the samples', () => {
    const reference = getComponentDocumentation('sap.m/Dialog')
    expect(getComponentStories(reference.sourcePath)).toContain('v-model:open')
    expect(getComponentGuide('sap.m/Dialog').markdown).toContain('### Event payloads')
    expect(getComponentGuide('sap.m/Dialog').markdown).toContain('### Content and slots')
  })
  it('embeds the API reference and exact Vue implementation', () => {
    const reference = getComponentDocumentation('sap.m/Button')
    expect(reference.markdown).toContain('## Properties')
    expect(reference.sourcePath).toBe('packages/ui5-vue/src/Ui5Button.vue')
    expect(reference.source).toContain('<script setup lang="ts">')
  })

  it('resolves controls whose Vue name differs from the SAP control name', () => {
    const reference = getComponentDocumentation('sap.ui.table/Table')
    expect(reference.sourcePath).toBe('packages/ui5-vue/src/Ui5GridTable.vue')
    expect(reference.source).toContain('<template>')
  })

  it('uses the SAP reference and curated guide for nested table stories', () => {
    const responsiveTable = getComponentDocumentation('sap.m/Table/Examples', 'sap-m-table')
    expect(responsiveTable.markdown).toContain('# `sap.m.Table` → `Ui5ResponsiveTable`')
    expect(getComponentGuide('sap.m/Table/Examples', 'sap-m-table').markdown).toContain('`sap.m.Table`')
    expect(getComponentGuide('sap.ui.table/Table/Examples', 'sap-ui-table-table').example).toContain('<Ui5GridTable')
  })

  it('keeps the Vue source with handwritten documentation after moving a story', () => {
    const reference = getComponentDocumentation('sap.f/FlexibleColumnLayout', 'layout-flexiblecolumnlayout')
    expect(reference.markdown).toContain('# FlexibleColumnLayout')
    expect(reference.sourcePath).toBe('packages/ui5-vue/src/Ui5FlexibleColumnLayout.vue')
    expect(reference.source).toContain('<script')
  })

  it('allows stories without a generated control reference', () => {
    expect(getComponentDocumentation('OData/Overview')).toEqual({
      markdown: undefined,
      source: undefined,
      sourcePath: undefined,
    })
  })

  it.each(['sap.m/Button', 'sap.m/Input', 'sap.m/Select', 'sap.ui.table/Table', 'Extensions/RadialMenu'])('provides a complete Vue example and API contract for %s', (title) => {
    const guide = getComponentGuide(title)
    expect(guide.markdown).toContain('### Common API')
    expect(guide.example).toContain('<script setup lang="ts">')
    const { descriptor, errors } = parse(guide.example ?? '')
    expect(errors).toEqual([])
    expect(() => compileScript(descriptor, { id: title })).not.toThrow()
    expect(getComponentContract(getComponentDocumentation(title).source)).toContain('export interface')
  })
})
