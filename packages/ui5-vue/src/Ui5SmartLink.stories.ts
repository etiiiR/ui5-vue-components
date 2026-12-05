import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import { createSampleNavigationService } from '../../../src/samples/navigationServiceSample'
import { Ui5SmartLink } from './index'

const meta = {
  title: 'sap.ui.comp/SmartLink',
  component: Ui5SmartLink,
} satisfies Meta<typeof Ui5SmartLink>

export default meta
type Story = StoryObj<typeof meta>

function navigationStory(semanticObject: string, label: string): Story {
  return {
    render: () => ({
      setup() {
        const targetCount = shallowRef<number>()
        const destination = shallowRef('')
        const navigationService = createSampleNavigationService({
          onNavigate: hash => destination.value = hash,
        })
        const readLinks = navigationService.getLinks
        if (readLinks) {
          navigationService.getLinks = async (filters) => {
            const links = await readLinks(filters)
            targetCount.value = links[0]?.length ?? 0
            return links
          }
        }
        return () => h('div', { style: 'padding: 2rem' }, [
          h(Ui5SmartLink, {
            text: label,
            navigation: {
              semanticObject,
              fieldName: 'Reference',
              context: { Reference: label, Plant: 'CH01' },
              semanticObjectMappings: { [semanticObject]: { Reference: 'ID' } },
              navigationService,
            },
          }),
          h('p', 'Focus the link and press Enter to resolve available targets.'),
          h('p', { role: 'status' }, [
            targetCount.value === undefined ? '' : `Available targets: ${targetCount.value}.`,
            destination.value ? ` Destination: ${destination.value}` : '',
          ]),
        ])
      },
    }),
  }
}

export const NoTargets = navigationStory('Unknown', 'REF-0042')
export const OneTarget = navigationStory('SalesOrder', 'SO-0042')
export const MultipleTargets = navigationStory('Product', 'HT-1000')
