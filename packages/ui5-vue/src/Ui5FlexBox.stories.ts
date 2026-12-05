import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5FlexBox from './Ui5FlexBox.vue'

const meta = {
  title: 'sap.m/FlexBox',
  component: Ui5FlexBox,
  args: { width: '22rem', gap: '0.5rem', alignItems: 'Center' },
} satisfies Meta<typeof Ui5FlexBox>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => ({ components: { Ui5FlexBox }, setup: () => ({ args }), template: '<Ui5FlexBox v-bind="args"><div class="sample-item">First</div><div class="sample-item">Second</div><div class="sample-item">Third</div></Ui5FlexBox>' }),
}
export const Column: Story = { args: { direction: 'Column', alignItems: 'Start' }, ...Default }
export const Wrapping: Story = { args: { width: '12rem', wrap: 'Wrap', gap: '0.5rem' }, ...Default }
export const ListRenderType: Story = { args: { renderType: 'List' }, ...Default }

// Scenarios of the OpenUI5 FlexBox sample gallery, with this library's own content.
function boxes(count: number, extraStyle = '') {
  return Array.from({ length: count }, (_, index) => `<div class="sample-item" style="padding:0.5rem 1rem;border:1px solid var(--sapList_BorderColor);border-radius:0.25rem;${extraStyle}">Item ${index + 1}</div>`).join('')
}
function flexStory(args: Record<string, unknown>, content = boxes(3), frame = 'width:22rem;height:8rem;border:1px dashed var(--sapList_BorderColor)'): Story {
  return {
    args: args as Story['args'],
    render: storyArgs => ({ components: { Ui5FlexBox }, setup: () => ({ args: storyArgs }), template: `<div style="${frame}"><Ui5FlexBox v-bind="args">${content}</Ui5FlexBox></div>` }),
  }
}
export const AlignCenter: Story = flexStory({ height: '100%', width: '100%', justifyContent: 'Center', alignItems: 'Center' })
export const AlignEnd: Story = flexStory({ height: '100%', width: '100%', justifyContent: 'End', alignItems: 'End' })
export const SpaceBetween: Story = flexStory({ width: '100%', justifyContent: 'SpaceBetween' })
export const SpaceAround: Story = flexStory({ width: '100%', justifyContent: 'SpaceAround' })
export const RowReverse: Story = flexStory({ width: '100%', direction: 'RowReverse' })
export const ColumnReverse: Story = flexStory({ height: '100%', direction: 'ColumnReverse', alignItems: 'Start' })
export const EqualHeightColumns: Story = flexStory(
  { width: '100%', alignItems: 'Stretch', gap: '1rem' },
  '<div class="sample-item" style="flex:1;padding:0.5rem;border:1px solid var(--sapList_BorderColor)">Short text</div><div class="sample-item" style="flex:1;padding:0.5rem;border:1px solid var(--sapList_BorderColor)">A longer paragraph that wraps onto several lines, while the other columns grow to the same height.</div><div class="sample-item" style="flex:1;padding:0.5rem;border:1px solid var(--sapList_BorderColor)">Medium length text</div>',
  'width:30rem',
)
export const RowAndColumnGap: Story = flexStory({ width: '100%', wrap: 'Wrap', rowGap: '1rem', columnGap: '2rem', gap: undefined }, boxes(7), 'width:22rem')
export const Nested: Story = {
  render: () => ({
    components: { Ui5FlexBox },
    template: `<Ui5FlexBox width="30rem" gap="1rem" align-items="Stretch">
      <Ui5FlexBox direction="Column" gap="0.5rem" style="flex:1">${boxes(2)}</Ui5FlexBox>
      <Ui5FlexBox direction="Column" gap="0.5rem" justify-content="Center" style="flex:2;border:1px dashed var(--sapList_BorderColor);padding:0.5rem">${boxes(3)}</Ui5FlexBox>
    </Ui5FlexBox>`,
  }),
}
export const Inline: Story = {
  render: () => ({
    components: { Ui5FlexBox },
    template: `<p>Text before <Ui5FlexBox display-inline gap="0.25rem" align-items="Center">${boxes(2)}</Ui5FlexBox> and text after the inline box.</p>`,
  }),
}
