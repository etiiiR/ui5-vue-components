import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import CapMetadataControlsSample from '../../../src/samples/CapMetadataControlsSample.vue'
import draftControlsSource from '../../../src/samples/CapMetadataControlsSample.vue?raw'
import FioriDraftCreationSample from '../../../src/samples/FioriDraftCreationSample.vue'
import draftCreationSource from '../../../src/samples/FioriDraftCreationSample.vue?raw'
import FioriODataV2Sample from '../../../src/samples/FioriODataV2Sample.vue'
import v2FloorplanSource from '../../../src/samples/FioriODataV2Sample.vue?raw'
import FioriPlanningSample from '../../../src/samples/FioriPlanningSample.vue'
import planningSource from '../../../src/samples/FioriPlanningSample.vue?raw'
import FioriRequiredFiltersSample from '../../../src/samples/FioriRequiredFiltersSample.vue'
import requiredFiltersSource from '../../../src/samples/FioriRequiredFiltersSample.vue?raw'
import FioriSavedViewsSample from '../../../src/samples/FioriSavedViewsSample.vue'
import savedViewsSource from '../../../src/samples/FioriSavedViewsSample.vue?raw'
import FioriSimpleListReportSample from '../../../src/samples/FioriSimpleListReportSample.vue'
import simpleListReportSource from '../../../src/samples/FioriSimpleListReportSample.vue?raw'
import { storySource } from '../../../src/samples/storySource'

const meta = {
  title: 'Samples/Fiori Floorplans',
  id: 'odata-fiori-floorplans',
  parameters: { sapBackend: 'cap' },
} satisfies Meta
export default meta

type Story = StoryObj<typeof meta>

function floorplanStory(floorplan: 'list' | 'analytical' | 'worklist' | 'overview' | 'extended-object'): Story {
  return {
    render: () => h(FioriPlanningSample, { floorplan }),
    parameters: { docs: { source: storySource(planningSource, { name: 'floorplan', value: floorplan }) } },
  }
}

export const SimpleListReport: Story = {
  render: () => h(FioriSimpleListReportSample),
  parameters: { docs: { source: storySource(simpleListReportSource) } },
}

export const ListReportAndObjectPage = floorplanStory('list')
export const ExtendedObjectPage = floorplanStory('extended-object')
export const LiveFilterBar: Story = {
  render: () => h(FioriPlanningSample, { liveMode: true }),
  parameters: { docs: { source: storySource(planningSource.replace(':live-mode="props.liveMode"', 'live-mode')) } },
}
export const RequiredFilters: StoryObj<{ liveMode: boolean }> = {
  args: { liveMode: false },
  argTypes: { liveMode: { control: 'boolean' } },
  render: args => h(FioriRequiredFiltersSample, args),
  parameters: { docs: { source: storySource(requiredFiltersSource) } },
}
export const DefaultFilters: Story = {
  render: () => h(FioriRequiredFiltersSample, { liveMode: true, term: 'SelectionPresentationVariant', qualifier: 'LevelOneSorted' }),
  parameters: { docs: { source: storySource(requiredFiltersSource
    .replace(':live-mode="liveMode"', 'live-mode')
    .replace('term: \'LineItem\', qualifier: \'\'', 'term: \'SelectionPresentationVariant\', qualifier: \'LevelOneSorted\'')) } },
}
export const AnalyticalListPage = floorplanStory('analytical')
export const Worklist = floorplanStory('worklist')
export const OverviewPage = floorplanStory('overview')

export const ODataV2ListReportAndObjectPage: Story = {
  render: () => h(FioriODataV2Sample),
  parameters: { sapBackend: false, docs: { source: storySource(v2FloorplanSource) } },
}

export const ODataV2AnalyticalListPage: Story = {
  render: () => h(FioriODataV2Sample, { analytical: true }),
  parameters: { sapBackend: false, docs: { source: storySource(v2FloorplanSource.replace('defineProps<{ analytical?: boolean }>()', 'const analytical = true')) } },
}

export const SavedViews: Story = {
  render: () => h(FioriSavedViewsSample),
  parameters: { docs: { source: storySource(savedViewsSource) } },
}

export const DraftCreation: Story = {
  render: () => h(FioriDraftCreationSample),
  parameters: { docs: { source: storySource(draftCreationSource) } },
}

export const DraftObjectPage: Story = {
  render: () => h(CapMetadataControlsSample, { renderer: 'object' }),
  parameters: { docs: { source: storySource(draftControlsSource, { name: 'renderer', value: 'object' }) } },
}
