import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import CapMetadataControlsSample from '../../../src/samples/CapMetadataControlsSample.vue'
import draftSource from '../../../src/samples/CapMetadataControlsSample.vue?raw'
import MetadataFormSample from '../../../src/samples/MetadataFormSample.vue'
import formSource from '../../../src/samples/MetadataFormSample.vue?raw'
import MetadataValueHelpSample from '../../../src/samples/MetadataValueHelpSample.vue'
import valueHelpSource from '../../../src/samples/MetadataValueHelpSample.vue?raw'
import PlanningMetadataSample from '../../../src/samples/PlanningMetadataSample.vue'
import planningSource from '../../../src/samples/PlanningMetadataSample.vue?raw'
import { storySource } from '../../../src/samples/storySource'

const meta = {
  title: 'Samples/OData/Metadata Controls',
  id: 'odata-metadata-controls',
  parameters: {
    sapBackend: 'cap',
    docs: {
      description: {
        component: 'Run `pnpm cap:install` and start Storybook in CAP mode. To see a server-side lock, start editing as Alice, switch to Bob, and press Edit. Switch back to Alice to resume or discard the draft.',
      },
    },
  },
} satisfies Meta
export default meta

function metadataStory(renderer: 'grid' | 'responsive' | 'form'): StoryObj {
  return {
    render: () => h(PlanningMetadataSample, { renderer }),
    parameters: { docs: { source: storySource(planningSource, { name: 'renderer', value: renderer }) } },
  }
}

function draftStory(renderer: 'grid' | 'responsive' | 'form'): StoryObj {
  return {
    render: () => h(CapMetadataControlsSample, { renderer }),
    parameters: { docs: { source: storySource(draftSource, { name: 'renderer', value: renderer }) } },
  }
}

export const GridTable = metadataStory('grid')
export const ResponsiveTable = metadataStory('responsive')
export const AnnotationForm = metadataStory('form')

export const ResponsiveDraftPopin = draftStory('responsive')
export const GridDraft = draftStory('grid')
export const DraftForm = draftStory('form')

export const ManualForm: StoryObj = {
  render: () => h(MetadataFormSample),
  parameters: { docs: { source: storySource(formSource) } },
}

export const FieldValueHelp: StoryObj = {
  render: () => h(MetadataValueHelpSample),
  parameters: { docs: { source: storySource(valueHelpSource) } },
}
