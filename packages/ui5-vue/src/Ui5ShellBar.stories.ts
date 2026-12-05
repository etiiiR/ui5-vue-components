import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import workbenchLogo from '../../../src/assets/logo.svg?url'
import Ui5Avatar from './Ui5Avatar.vue'
import Ui5OverflowToolbarButton from './Ui5OverflowToolbarButton.vue'
import Ui5SearchManager from './Ui5SearchManager.vue'
import Ui5ShellBar from './Ui5ShellBar.vue'

const meta = {
  title: 'sap.f/ShellBar',
  component: Ui5ShellBar,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Ui5ShellBar>
export default meta
type Story = StoryObj<typeof meta>

const logo = workbenchLogo
function shellBar(width: string, { withSearchManager, ...props }: Record<string, unknown> = {}) {
  return () => () => h('div', { style: `width: ${width}` }, [h(Ui5ShellBar, {
    id: 'sb',
    title: 'Application Title',
    secondTitle: 'Short description',
    homeIcon: logo,
    showCopilot: true,
    showSearch: true,
    showNotifications: true,
    showProductSwitcher: true,
    showNavButton: true,
    notificationsNumber: '2',
    ...props,
  }, {
    default: () => h(Ui5OverflowToolbarButton, { id: 'sb-add', icon: 'sap-icon://action-settings', type: 'Transparent', text: 'Settings' }),
    profile: () => h(Ui5Avatar, { id: 'sb-av', initials: 'UI' }),
    ...(withSearchManager ? { searchManager: () => h(Ui5SearchManager, { id: 'sb-sm', placeholder: 'Search' }) } : {}),
  })])
}

/** Like the SAPUI5 1.153 reference at 1200px (Desktop range): every button, a notifications badge and the profile. */
export const Default: Story = { render: shellBar('1200px') }
/** A menu on the title: the title becomes a MenuButton. */
export const WithMenu: Story = {
  render: shellBar('1200px', { menu: { items: [{ text: 'Application 1' }, { text: 'Application 2' }] } }),
}
/** The hamburger menu button instead of the title menu (no hidden heading). */
export const MenuButton: Story = { render: shellBar('1200px', { showMenuButton: true, showNavButton: false }) }
/** Tablet range: buttons move into the overflow when the toolbar is too narrow. */
export const Tablet: Story = { render: shellBar('700px') }
/** Phone range: the second title hides, the title text is dropped and all toolbar buttons go to the overflow (with the badge). */
export const Phone: Story = { render: shellBar('400px') }
/** Phone range with a title menu: the home icon moves into the MenuButton. */
export const PhoneWithMenu: Story = {
  render: shellBar('400px', { menu: { items: [{ text: 'Application 1' }, { text: 'Application 2' }] } }),
}

/** A SearchManager: the search sits in the toolbar (closed) and opens with a Cancel button; at ExtraLargeDesktop it is always open between the boxes. */
export const WithSearchManager: Story = { render: shellBar('900px', { showSearch: false, withSearchManager: true }) }
export const WithSearchManagerExtraLarge: Story = { render: shellBar('1600px', { showSearch: false, withSearchManager: true }) }
