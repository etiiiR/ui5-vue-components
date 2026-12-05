import type { Component } from 'vue'
import type { Ui5ManagedObjectMetadata } from '../../packages/ui5-vue/src/ui5InputBaseMetadata'
import { mount } from '@vue/test-utils'
import { beforeAll, describe, expect, it } from 'vitest'

const components = import.meta.glob<{ default: Component }>('../../packages/ui5-vue/src/Ui5*.vue')
const metadataModules = import.meta.glob<Record<string, unknown>>('../../packages/ui5-vue/src/ui5*Metadata.ts')

// Controls whose full inherited API comes from the shared Control base layer.
const controls = ['App', 'Breadcrumbs', 'BusyDialog', 'BusyIndicator', 'Button', 'CalendarLegend', 'Carousel', 'CheckBox', 'ColorPalette', 'ColorPalettePopover', 'Dialog', 'DraftIndicator', 'DynamicPage', 'ExpandableText', 'FeedContent', 'FeedListItemAction', 'FlexBox', 'FormattedText', 'GenericTag', 'HeaderContainer', 'IconTabHeader', 'IconTabSeparator', 'ImageContent', 'Label', 'LightBox', 'Link', 'LinkTileContent', 'ListItemAction', 'Menu', 'MenuButton', 'MessagePopover', 'NavContainer', 'NewsContent', 'ObjectMarker', 'PagingButton', 'Panel', 'ProgressIndicator', 'PullToRefresh', 'QuickView', 'QuickViewBase', 'QuickViewCard', 'RadioButton', 'RangeSlider', 'RatingIndicator', 'ResponsivePopover', 'ScrollContainer', 'SearchField', 'SegmentedButton', 'SelectDialog', 'SelectList', 'Shell', 'SlideTile', 'SliderTooltipBase', 'SplitApp', 'SplitContainer', 'TabContainer', 'Text', 'TileAttribute', 'TileContent', 'TimePickerSliders', 'Title', 'ToggleButton', 'Toolbar', 'ToolbarSeparator', 'ToolbarSpacer', 'VariantManagement', 'WheelSlider', 'Wizard']

async function load(name: string) {
  const component = (await components[`../../packages/ui5-vue/src/Ui5${name}.vue`]!()).default
  const module = await metadataModules[`../../packages/ui5-vue/src/ui5${name}Metadata.ts`]!()
  const metadata = Object.values(module).find(value => typeof (value as Ui5ManagedObjectMetadata | null)?.getAllPublicMethods === 'function') as Ui5ManagedObjectMetadata
  return { component, metadata }
}

// Import every control once up front: the first test would otherwise pay for transforming the whole component graph
// and run past the default timeout when the full suite runs in parallel.
beforeAll(() => Promise.all(controls.map(load)), 120_000)

describe.each(controls)('sap.m.%s base API coverage', (name) => {
  it('exposes every public and inherited method of the pinned metadata', async () => {
    const { component, metadata } = await load(name)
    const wrapper = mount(component)
    const api = wrapper.vm as unknown as Record<string, unknown>
    expect(metadata.getAllPublicMethods().filter(method => typeof api[method] !== 'function')).toEqual([])
    wrapper.unmount()
  })

  it('provides the inherited Control model, event and style-class API', async () => {
    const { component, metadata } = await load(name)
    const methods = new Set(metadata.getAllPublicMethods())
    const eventId = Object.keys(metadata.getAllEvents())[0]
    const wrapper = mount(component)
    const api = wrapper.vm as unknown as Record<string, (...args: unknown[]) => unknown>
    const model = { getProperty: () => 'value' }
    api.setModel!(model, 'test')
    expect(api.getModel!('test')).toBe(model)
    if (eventId) {
      let fired = 0
      api.attachEvent!(eventId, () => fired++)
      api.fireEvent!(eventId, {})
      expect(fired).toBe(1)
    }
    if (methods.has('addStyleClass')) {
      api.addStyleClass!('base-coverage')
      expect(api.hasStyleClass!('base-coverage')).toBe(true)
    }
    wrapper.unmount()
  })
})
