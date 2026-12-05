import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import { Ui5FileUploaderParameter } from './ui5FileUploader'
import Ui5FileUploader from './Ui5FileUploader.vue'

const meta = {
  title: 'sap.ui.unified/FileUploader',
  component: Ui5FileUploader,
} satisfies Meta<typeof Ui5FileUploader>
export default meta
type Story = StoryObj<typeof meta>

function fileUploader(props: Record<string, unknown> = {}) {
  return () => () => h('div', { style: 'width: 600px' }, [h(Ui5FileUploader, { id: 'fu', name: 'myFile', uploadUrl: '/upload', ...props })])
}

/** Like the SAPUI5 1.153 reference: the field with the placeholder and the browse icon. */
export const Default: Story = { render: fileUploader() }
/** Several files of the given types and mime types (the selected files show as tokens). */
export const Multiple: Story = { render: fileUploader({ multiple: true, fileType: ['pdf', 'txt'], mimeType: ['text/plain'] }) }
/** Only the browse Button. */
export const ButtonOnly: Story = { render: fileUploader({ buttonOnly: true }) }
/** An icon-only browse Button. */
export const IconOnly: Story = { render: fileUploader({ buttonOnly: true, iconOnly: true, icon: 'sap-icon://upload' }) }
/** Disabled. */
export const Disabled: Story = { render: fileUploader({ enabled: false }) }
/** Required, with an error value state. */
export const ValueStateError: Story = { render: fileUploader({ valueState: 'Error', valueStateText: 'Wrong file', required: true }) }
/** A warning value state, an own placeholder and width. */
export const ValueStateWarning: Story = { render: fileUploader({ valueState: 'Warning', placeholder: 'Choose a file', width: '400px' }) }
/** Additional data, parameters (hidden form fields), a button text and a tooltip. */
export const Parameters: Story = { render: fileUploader({ additionalData: 'abc', parameters: [new Ui5FileUploaderParameter({ name: 'p1', value: 'v1' })], buttonText: 'Upload', tooltip: 'Tip' }) }
