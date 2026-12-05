import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'

export default {
  title: 'sap.ui.core/LocalBusyIndicator',
  component: Ui5LocalBusyIndicator,
  args: { size: 'Medium' },
  argTypes: {
    size: { control: 'select', options: ['Small', 'Medium', 'Large', 'Auto', 'Section'] },
  },
}

export const Medium = {}
export const Small = { args: { size: 'Small' } }
export const Large = { args: { size: 'Large' } }
export const Section = { args: { size: 'Section' } }
export const Auto = { args: { size: 'Auto' } }
