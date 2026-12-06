import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5UploadSetItem } from './ui5UploadSet'
import { h } from 'vue'
import Ui5UploadSet from './Ui5UploadSet.vue'

const meta = {
  title: 'sap.m/upload/UploadSet',
  component: Ui5UploadSet,
} satisfies Meta<typeof Ui5UploadSet>
export default meta
type Story = StoryObj<typeof meta>

const items: Ui5UploadSetItem[] = [
  { id: 'us-i1', fileName: 'Report.pdf', mediaType: 'application/pdf', url: '/files/report.pdf', uploadState: 'Complete', attributes: [{ title: 'Uploaded By', text: 'Jane Doe' }, { title: 'File Size', text: '505 KB' }], statuses: [{ title: 'Approval', text: 'Approved', state: 'Success' }], markers: [{ type: 'Locked' }] },
  { id: 'us-i2', fileName: 'Notes.txt', uploadState: 'Complete', enabledEdit: false },
]
const file = (name: string) => new File(['abc'], name, { type: 'text/plain' })
const incompleteItems: Ui5UploadSetItem[] = [
  { id: 'us-e', fileName: 'failed.txt', mediaType: 'text/plain', file: file('failed.txt'), uploadState: 'Error' },
  { id: 'us-u', fileName: 'uploading.txt', mediaType: 'text/plain', file: file('uploading.txt'), uploadState: 'Uploading', progress: 40 },
  { id: 'us-r', fileName: 'ready.txt', mediaType: 'text/plain', file: file('ready.txt'), uploadState: 'Ready' },
]
function uploadSet(props: Record<string, unknown> = {}) {
  return () => () => h('div', { style: 'width: 800px' }, [h(Ui5UploadSet, { id: 'us', uploadUrl: '/upload', instantUpload: false, mode: 'None', ...props })])
}

/** Like the SAPUI5 1.153 reference: two uploaded items with attributes, a status and a marker. */
export const Items: Story = { render: uploadSet({ items }) }
/** No items: the IllustratedMessage with the upload button. */
export const Empty: Story = { render: uploadSet() }
/** No items and upload disabled. */
export const EmptyUploadDisabled: Story = { render: uploadSet({ uploadEnabled: false }) }
/** Instant upload with multi selection. */
export const MultiSelect: Story = { render: uploadSet({ items, instantUpload: true, mode: 'MultiSelect' }) }
/** Pending items: ready, uploading and terminated (error) with their progress boxes. */
export const Incomplete: Story = { render: uploadSet({ incompleteItems }) }
