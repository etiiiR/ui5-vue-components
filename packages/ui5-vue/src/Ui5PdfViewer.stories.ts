import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import demoDocument from '../../../src/assets/workbench-demo.pdf?url'
import Ui5PdfViewer from './Ui5PdfViewer.vue'

const meta = {
  title: 'sap.m/PDFViewer',
  component: Ui5PdfViewer,
  render: args => ({ components: { Ui5PdfViewer }, setup: () => ({ args }), template: '<div style="width:40rem;height:25rem"><Ui5PdfViewer v-bind="args" /></div>' }),
  args: { source: demoDocument, displayType: 'Link' },
} satisfies Meta<typeof Ui5PdfViewer>
export default meta
type Story = StoryObj<typeof meta>
export const Link: Story = {}
export const Embedded: Story = { args: { displayType: 'Embedded', isTrustedSource: true } }
export const Empty: Story = { args: { source: null, displayType: 'Auto' } }
/** PDFViewer#open on desktop for a trusted source: the viewer moves into the popup Dialog. */
export const OpenInPopup: Story = {
  args: { displayType: 'Embedded', isTrustedSource: true, title: 'Sample PDF' },
  render: args => ({
    components: { Ui5PdfViewer },
    setup: () => ({ args, viewer: ref<{ open: () => unknown } | null>(null) }),
    template: '<div><button id="open-pdf" type="button" @click="viewer?.open()">Open</button><div style="width:40rem;height:25rem"><Ui5PdfViewer ref="viewer" v-bind="args" /></div></div>',
  }),
}
