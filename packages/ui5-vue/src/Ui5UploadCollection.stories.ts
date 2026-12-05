import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5UploadCollectionItem } from './ui5UploadCollection'
import { h } from 'vue'
import Ui5UploadCollection from './Ui5UploadCollection.vue'

const meta = {
  title: 'sap.m/UploadCollection (deprecated)',
  component: Ui5UploadCollection,
} satisfies Meta<typeof Ui5UploadCollection>
export default meta
type Story = StoryObj<typeof meta>

const items: Ui5UploadCollectionItem[] = [
  { id: 'uc-i1', documentId: 'd1', fileName: 'Report.pdf', mimeType: 'application/pdf', url: '/r.pdf', attributes: [{ title: 'Uploaded By', text: 'Jane Doe' }], statuses: [{ title: 'Approval', text: 'Approved', state: 'Success' }], markers: [{ type: 'Locked' }] },
  { id: 'uc-i2', documentId: 'd2', fileName: 'Notes.txt', enableEdit: false },
]
function uploadCollection(props: Record<string, unknown> = {}) {
  return () => () => h('div', { style: 'width: 800px' }, [h(Ui5UploadCollection, { id: 'uc', uploadUrl: '/upload', ...props })])
}

/** Like the SAPUI5 1.153 reference: no attachments. Deprecated since 1.88, use UploadSet / UploadSetwithTable. */
export const Empty: Story = { render: uploadCollection() }
/** Two attachments with a marker, an attribute and a status. */
export const Items: Story = { render: uploadCollection({ items }) }
/** Pending upload (instantUpload false): the "Add" button and upload(). */
export const Pending: Story = { render: uploadCollection({ instantUpload: false }) }
/** Multi selection. */
export const MultiSelect: Story = { render: uploadCollection({ items, mode: 'MultiSelect' }) }
/** Upload disabled. */
export const UploadDisabled: Story = { render: uploadCollection({ uploadEnabled: false }) }
