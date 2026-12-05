import type { Meta, StoryObj } from '@storybook/vue3-vite'
import demoAvatar from '../../../src/assets/workbench-avatar.svg?url'
import Ui5Avatar from './Ui5Avatar.vue'

const meta = {
  title: 'sap.m/Avatar',
  component: Ui5Avatar,
  args: { initials: 'JD', displaySize: 'S' },
  argTypes: {
    displayShape: { control: 'inline-radio', options: ['Circle', 'Square'] },
    displaySize: { control: 'select', options: ['XS', 'S', 'M', 'L', 'XL', 'Custom'] },
    backgroundColor: { control: 'select', options: ['Accent1', 'Accent2', 'Accent3', 'Accent4', 'Accent5', 'Accent6', 'Accent7', 'Accent8', 'Accent9', 'Accent10', 'Transparent', 'TileIcon', 'Placeholder'] },
  },
} satisfies Meta<typeof Ui5Avatar>

export default meta
type Story = StoryObj<typeof meta>
const image = demoAvatar

export const Initials: Story = {}
export const Image: Story = { args: { initials: null, src: image } }
export const ImageContain: Story = { args: { initials: 'JD', src: image, imageFitType: 'Contain', displaySize: 'L', backgroundColor: 'Accent2' } }
export const ImageError: Story = { args: { initials: 'JD', src: '/missing-avatar.png' } }
export const Icon: Story = { args: { initials: null, src: 'sap-icon://employee', backgroundColor: 'Accent6' } }
export const Placeholder: Story = { args: { initials: null } }
export const Square: Story = { args: { displayShape: 'Square', displaySize: 'M' } }
export const SquarePlaceholder: Story = { args: { initials: null, displayShape: 'Square', displaySize: 'M', backgroundColor: 'Accent3' } }
export const ThreeInitials: Story = { args: { initials: 'WWW', displaySize: 'XS' } }
export const ThreeInitialsFit: Story = { args: { initials: 'ABC', displaySize: 'L' } }
export const ExtraLarge: Story = { args: { displaySize: 'XL', backgroundColor: 'Accent9' } }
export const Custom: Story = { args: { displaySize: 'Custom', customDisplaySize: '5rem', customFontSize: '2rem' } }
export const Border: Story = { args: { showBorder: true, backgroundColor: 'Accent1' } }
export const Transparent: Story = { args: { initials: null, src: 'sap-icon://lab', backgroundColor: 'Transparent' } }
export const TileIcon: Story = { args: { initials: null, src: 'sap-icon://lab', backgroundColor: 'TileIcon', displayShape: 'Square' } }
export const PlaceholderColor: Story = { args: { backgroundColor: 'Placeholder' } }
export const Pressable: Story = { args: { onPress: () => undefined } }
export const Active: Story = { args: { onPress: () => undefined, active: true } }
export const Badge: Story = { args: { onPress: () => undefined, badgeIcon: 'sap-icon://edit', displaySize: 'L' } }
export const BadgeValueState: Story = { args: { badgeIcon: 'sap-icon://alert', badgeValueState: 'Error', displaySize: 'M' } }
export const BadgeColor: Story = { args: { badgeIcon: 'sap-icon://accept', badgeIconColor: 'Indication4', displaySize: 'M' } }
export const DetailBox: Story = { args: { initials: null, src: image, displaySize: 'L', detailBox: { imageContent: [{ imageSrc: image, title: 'Avatar' }] } } }
export const Disabled: Story = { args: { enabled: false, tooltip: 'Tip' } }
