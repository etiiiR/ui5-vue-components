import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, ref } from 'vue'
import { Ui5BadgeCustomData } from './ui5BadgeCustomData'
import Ui5Button from './Ui5Button.vue'
import Ui5Label from './Ui5Label.vue'
import './checkbox-parity.css'

const meta = {
  title: 'sap.m/Button',
  component: Ui5Button,
  args: {
    text: 'Save',
    type: 'Default',
  },
} satisfies Meta<typeof Ui5Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Emphasized: Story = {
  args: { type: 'Emphasized' },
}

export const Transparent: Story = {
  args: { type: 'Transparent' },
}

export const Accept: Story = {
  args: { text: 'Accept', type: 'Accept' },
}

export const Reject: Story = {
  args: { text: 'Reject', type: 'Reject' },
}

export const Ghost: Story = {
  args: { type: 'Ghost' },
}

export const Back: Story = {
  args: { text: 'Back', type: 'Back' },
}

export const Up: Story = {
  args: { text: 'Up', type: 'Up' },
}

export const Critical: Story = {
  args: { text: 'Critical', type: 'Critical' },
}

export const Negative: Story = {
  args: { text: 'Negative', type: 'Negative' },
}

export const Success: Story = {
  args: { text: 'Success', type: 'Success' },
}

export const Neutral: Story = {
  args: { text: 'Neutral', type: 'Neutral' },
}

export const Attention: Story = {
  args: { text: 'Attention', type: 'Attention' },
}

export const Unstyled: Story = {
  args: { text: 'Unstyled', type: 'Unstyled' },
}

export const WithIcon: Story = {
  args: { icon: 'sap-icon://save' },
}

export const IconOnly: Story = {
  args: { text: '', icon: 'sap-icon://settings', ariaLabel: 'Settings' },
}

export const IconAfterText: Story = {
  args: { icon: 'sap-icon://save', iconFirst: false },
}

export const WithBadge: Story = {
  render: () => ({
    setup() {
      const badge = new Ui5BadgeCustomData({ value: 7, animation: 'Update' })
      return () => h('div', { style: 'padding: 1rem' }, [h(Ui5Button, { text: 'Notifications', customData: [badge] })])
    },
  }),
}

export const AttentionBadge: Story = {
  render: () => ({
    setup() {
      const badge = new Ui5BadgeCustomData({ value: 1, animation: 'Update' })
      return () => h('div', { style: 'padding: 1rem' }, [h(Ui5Button, { text: 'Notifications', badgeStyle: 'Attention', customData: [badge] })])
    },
  }),
}

export const Disabled: Story = {
  args: { enabled: false },
}

export const KeyboardAndAccessKeyRegression: Story = {
  render: () => ({
    setup() {
      const pressCount = ref(0)
      const tapCount = ref(0)
      return () => h('div', {
        'id': 'button-keyboard-regression',
        'data-press-count': pressCount.value,
        'data-tap-count': tapCount.value,
      }, [
        h(Ui5Button, {
          id: 'button-keyboard-regression-active',
          text: 'Submit',
          highlightAccKeysRef: true,
          onPress: () => pressCount.value++,
          onTap: () => tapCount.value++,
        }),
        h(Ui5Button, {
          id: 'button-keyboard-regression-disabled',
          text: 'Disabled',
          enabled: false,
          onPress: () => pressCount.value++,
          onTap: () => tapCount.value++,
        }),
      ])
    },
  }),
}

export const VisualParityMatrix: Story = {
  render: () => ({
    components: { Ui5Button, Ui5Label },
    template: `
      <main class="ui5-button-parity-page parity-page">
        <section class="ui5-button-parity-density parity-density">
          <h2>Cozy</h2>
          <div v-for="state in states" :key="'cozy-' + state.id" class="ui5-button-parity-row parity-row">
            <Ui5Label class="parity-caption" :text="state.label" />
            <Ui5Button v-bind="state.props" />
          </div>
        </section>
        <section class="sapUiSizeCompact ui5-button-parity-density parity-density">
          <h2>Compact</h2>
          <div v-for="state in states" :key="'compact-' + state.id" class="ui5-button-parity-row parity-row">
            <Ui5Label class="parity-caption" :text="state.label" />
            <Ui5Button v-bind="state.props" />
          </div>
        </section>
      </main>
    `,
    setup() {
      return {
        states: [
          { id: 'default', label: 'Default', props: { text: 'Save' } },
          { id: 'emphasized', label: 'Emphasized', props: { text: 'Save', type: 'Emphasized' } },
          { id: 'back', label: 'Back', props: { text: 'Back', type: 'Back' } },
          { id: 'up', label: 'Up', props: { text: 'Up', type: 'Up' } },
          { id: 'critical', label: 'Critical', props: { text: 'Critical', type: 'Critical' } },
          { id: 'negative', label: 'Negative', props: { text: 'Negative', type: 'Negative' } },
          { id: 'success', label: 'Success', props: { text: 'Success', type: 'Success' } },
          { id: 'neutral', label: 'Neutral', props: { text: 'Neutral', type: 'Neutral' } },
          { id: 'attention', label: 'Attention', props: { text: 'Attention', type: 'Attention' } },
          { id: 'unstyled', label: 'Unstyled', props: { text: 'Unstyled', type: 'Unstyled' } },
          { id: 'accept', label: 'Accept', props: { text: 'Accept', type: 'Accept', icon: 'sap-icon://accept' } },
          { id: 'reject', label: 'Reject', props: { text: 'Reject', type: 'Reject', icon: 'sap-icon://decline' } },
          { id: 'transparent', label: 'Transparent', props: { text: 'Show Details', type: 'Transparent' } },
          { id: 'disabled', label: 'Disabled', props: { text: 'Save', enabled: false } },
          { id: 'icon-only', label: 'Icon only', props: { icon: 'sap-icon://settings', ariaLabel: 'Settings' } },
        ],
      }
    },
  }),
}
/** Icon-only buttons without tooltip take the icon's semantic text (else its name) as tooltip, type icons included. */
export const IconTooltips: Story = {
  render: () => ({
    components: { Ui5Button },
    template: `<div>
      <Ui5Button id="bt-overflow" icon="sap-icon://overflow" />
      <Ui5Button id="bt-search" icon="sap-icon://search" />
      <Ui5Button id="bt-edit" icon="sap-icon://edit" />
      <Ui5Button id="bt-success" type="Success" />
      <Ui5Button id="bt-back" type="Back" />
      <Ui5Button id="bt-explicit" icon="sap-icon://search" tooltip="Find" />
    </div>`,
  }),
}
