import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5DockPanel } from './ui5DockingWorkspace'
import { h } from 'vue'
import Ui5DockingWorkspace from './Ui5DockingWorkspace.vue'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'
import Ui5TextArea from './Ui5TextArea.vue'

const panels: Ui5DockPanel[] = [
  { id: 'queue', title: 'Case queue', region: 'start', closable: false },
  { id: 'case-601', title: 'Case 601' },
  { id: 'case-604', title: 'Case 604' },
  { id: 'notes', title: 'Notes', region: 'end' },
]
const meta = {
  title: 'Extensions/DockingWorkspace',
  component: Ui5DockingWorkspace,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  args: { title: 'Returns workspace', panels, storageKey: 'ui5-returns-workspace-story' },
} satisfies Meta<typeof Ui5DockingWorkspace>

export default meta
type Story = StoryObj<typeof meta>

export const CaseWorkspace: Story = {
  render: args => ({
    setup() {
      return () => h('div', { style: 'padding: 1rem;' }, [
        h(Ui5DockingWorkspace, args, {
          panel: ({ panel }: { panel: Ui5DockPanel }) => {
            if (panel.id === 'notes')
              return h(Ui5TextArea, { width: '100%', placeholder: 'Add case notes', ariaLabel: 'Case notes' })
            if (panel.id === 'queue')
              return h('ul', [h('li', '601 · Damaged carton'), h('li', '604 · Missing packing slip')])
            return [
              h('h3', panel.id === 'case-601' ? 'Damaged carton' : 'Missing packing slip'),
              h(Ui5ObjectStatus, { text: 'Needs review', state: 'Warning' }),
            ]
          },
        }),
      ])
    },
  }),
}
