import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5AvatarGroup from './Ui5AvatarGroup.vue'

const meta = {
  title: 'sap.f/AvatarGroup',
  component: Ui5AvatarGroup,
  argTypes: {
    groupType: { control: 'inline-radio', options: ['Group', 'Individual'] },
    avatarDisplaySize: { control: 'select', options: ['XS', 'S', 'M', 'L', 'XL', 'Custom'] },
  },
} satisfies Meta<typeof Ui5AvatarGroup>

export default meta
type Story = StoryObj<typeof meta>
const items = ['JD', 'AB', 'CD', 'EF', 'GH', 'IJ', 'KL', 'MN'].map(initials => ({ initials }))

export const Group: Story = { args: { items, onPress: () => undefined }, render: args => ({ components: { Ui5AvatarGroup }, setup: () => ({ args }), template: '<div style="width:15rem"><Ui5AvatarGroup v-bind="args" /></div>' }) }
export const Individual: Story = { args: { ...Group.args, groupType: 'Individual' }, render: Group.render }
export const Large: Story = { args: { ...Group.args, avatarDisplaySize: 'L' }, render: Group.render }
export const NonInteractive: Story = { args: { ...Group.args, interactive: false }, render: Group.render }
