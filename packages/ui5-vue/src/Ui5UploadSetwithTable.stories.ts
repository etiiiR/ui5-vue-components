import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import UploadTableLifecycleSample from '../../../src/samples/UploadTableLifecycleSample.vue'
import Ui5ActionsPlaceholder from './Ui5ActionsPlaceholder.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5ResponsiveTable from './Ui5ResponsiveTable.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'
import Ui5UploadSetwithTable from './Ui5UploadSetwithTable.vue'

const meta = {
  title: 'sap.m/Table/UploadSetwithTable',
  id: 'sap-m-plugins-uploadsetwithtable',
  component: Ui5UploadSetwithTable,
} satisfies Meta<typeof Ui5UploadSetwithTable>
export default meta
type Story = StoryObj<typeof meta>

function table(rows: Array<Record<string, unknown>>) {
  return () => () => h('div', { style: 'width: 800px' }, [h(Ui5UploadSetwithTable, { uploadUrl: '/upload', rowConfiguration: { fileNamePath: 'fileName', mediaTypePath: 'mediaType', urlPath: 'url' } }, {
    default: ({ noData, dropTarget }: { noData: unknown, dropTarget: Record<string, unknown> }) => h(Ui5ResponsiveTable, { id: 'uswt', ...dropTarget, rows, columns: [{ key: 'fileName', header: 'File Name' }], ariaLabelledBy: ['uswt-title'] }, {
      headerToolbar: () => h(Ui5OverflowToolbar, { id: 'uswt-tb' }, () => [h(Ui5Title, { id: 'uswt-title', text: 'Documents' }), h(Ui5ToolbarSpacer), h(Ui5ActionsPlaceholder, { placeholderFor: 'UploadButtonPlaceholder' })]),
      noData: () => noData,
    }),
  })])
}

/** Like the SAPUI5 1.153 reference: an empty sap.m.Table with the upload button and the drag and drop illustration. */
export const Empty: Story = { render: table([]) }
/** A table with a document row. */
export const WithRows: Story = { render: table([{ fileName: 'Report.pdf', mediaType: 'application/pdf', url: '/r.pdf' }]) }

export const TransferLifecycle: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Choose or drop a PDF. The in-memory transport reports progress and fails the first completed attempt for each file. Retry to complete the upload, cancel it while it is in progress, or delete a finished transfer. Try a different file type to see validation.',
      },
    },
  },
  render: () => () => h(UploadTableLifecycleSample),
}
