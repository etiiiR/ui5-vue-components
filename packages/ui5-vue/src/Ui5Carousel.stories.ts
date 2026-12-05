import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Carousel from './Ui5Carousel.vue'

const meta = {
  title: 'sap.m/Carousel',
  component: Ui5Carousel,
  render: args => ({
    components: { Ui5Carousel },
    setup: () => ({ args, pages: args.pages ?? [{ id: 'welcome', title: 'Welcome' }, { id: 'details', title: 'Details' }, { id: 'summary', title: 'Summary' }] }),
    template: '<div style="width:36rem;height:18rem"><Ui5Carousel v-bind="args" :pages="pages"><template #page="{ page, index }"><div style="display:grid;place-items:center;width:100%;height:100%;font-size:2rem">{{ index + 1 }}. {{ page.title }}</div></template></Ui5Carousel></div>',
  }),
} satisfies Meta<typeof Ui5Carousel>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const Empty: Story = { args: { pages: [] } }
export const Looping: Story = { args: { loop: true } }
export const MultiPageLayout: Story = { args: { customLayout: { visiblePagesCount: 2, scrollMode: 'VisiblePages' } } }
export const ResponsiveLayout: Story = { args: { customLayout: { responsive: true, minPageWidth: 148 } } }
export const WithoutIndicator: Story = { args: { showPageIndicator: false } }

export const TopIndicator: Story = { args: { pageIndicatorPlacement: 'Top' } }
export const OverContentTop: Story = { args: { pageIndicatorPlacement: 'OverContentTop' } }
export const OverContentBottom: Story = { args: { pageIndicatorPlacement: 'OverContentBottom' } }
export const IndicatorArrows: Story = { args: { arrowsPlacement: 'PageIndicator' } }
export const IndicatorArrowsTop: Story = { args: { arrowsPlacement: 'PageIndicator', pageIndicatorPlacement: 'Top' } }
export const IndicatorArrowsHidden: Story = { args: { arrowsPlacement: 'PageIndicator', showPageIndicator: false } }
export const NumericIndicator: Story = { args: { pages: Array.from({ length: 9 }, (_, index) => ({ id: `page-${index}`, title: `Page ${index + 1}` })) } }
export const TransparentBackground: Story = { args: { backgroundDesign: 'Transparent', pageIndicatorBackgroundDesign: 'Transparent', pageIndicatorBorderDesign: 'None' } }
export const SolidBackground: Story = { args: { backgroundDesign: 'Solid', pageIndicatorBackgroundDesign: 'Translucent' } }
