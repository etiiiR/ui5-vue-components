import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ToggleButton from './Ui5ToggleButton.vue'

const meta = {
  title: 'sap.m/ToggleButton',
  component: Ui5ToggleButton,
  args: { text: 'Follow', icon: 'sap-icon://add', iconFirst: true, pressed: false },
} satisfies Meta<typeof Ui5ToggleButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Pressed: Story = { args: { pressed: true } }
export const Disabled: Story = { args: { enabled: false } }
export const Unstyled: Story = { args: { type: 'Unstyled' } }
export const IconOnly: Story = { args: { text: '', icon: 'sap-icon://settings', ariaLabel: 'Settings' } }
export const VisualParityMatrix: Story = {
  render: () => ({
    components: { Ui5ToggleButton },
    template: `
      <main style="display:flex;gap:3rem;padding:2rem;background:var(--sapBackgroundColor)">
        <section><h2>Cozy</h2><div style="display:flex;gap:.5rem;align-items:center">
          <Ui5ToggleButton text="Follow" />
          <Ui5ToggleButton text="Following" pressed />
          <Ui5ToggleButton text="Disabled" :enabled="false" />
          <Ui5ToggleButton icon="sap-icon://favorite" aria-label="Favorite" pressed />
        </div></section>
        <section class="sapUiSizeCompact"><h2>Compact</h2><div style="display:flex;gap:.5rem;align-items:center">
          <Ui5ToggleButton text="Follow" />
          <Ui5ToggleButton text="Following" pressed />
          <Ui5ToggleButton text="Disabled" :enabled="false" />
          <Ui5ToggleButton icon="sap-icon://favorite" aria-label="Favorite" pressed />
        </div></section>
      </main>
    `,
  }),
}
