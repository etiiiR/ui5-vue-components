import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import { ui5FSemanticActionConfigs, ui5FSemanticPlacement } from '../../packages/ui5-vue/src/ui5FSemanticPage'
import Ui5FSemanticPage from '../../packages/ui5-vue/src/Ui5FSemanticPage.vue'
import Ui5Title from '../../packages/ui5-vue/src/Ui5Title.vue'

const btnLabel = (b: Element) => (b.querySelector('.sapMBtnContent')?.textContent ?? '').trim() || b.getAttribute('title') || ''
const labels = (root: Element | null) => [...(root?.querySelectorAll('button.sapMBtn:not(.sapMTBHiddenElement)') ?? [])].map(btnLabel)
const mountPage = (props: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) => mount(Ui5FSemanticPage, { attachTo: document.body, props, slots: slots as never })

describe('sap.f.semantic configuration', () => {
  it('orders title, navigation, footer and share actions by the configuration', () => {
    const placement = ui5FSemanticPlacement({
      printAction: {},
      sendEmailAction: {},
      flagAction: {},
      favoriteAction: {},
      addAction: {},
      editAction: {},
      titleMainAction: { text: 'M' },
      closeAction: {},
      fullScreenAction: {},
      negativeAction: {},
      positiveAction: {},
      footerMainAction: {},
      messagesIndicator: { count: 1 },
    })
    expect(placement.titleText.map(a => a.name)).toEqual(['titleMainAction', 'editAction', 'addAction'])
    expect(placement.titleIcon.map(a => a.name)).toEqual(['favoriteAction', 'flagAction'])
    expect(placement.navigation.map(a => a.name)).toEqual(['fullScreenAction', 'closeAction'])
    expect(placement.footerRight.map(a => a.name)).toEqual(['footerMainAction', 'positiveAction', 'negativeAction'])
    expect(placement.footerLeft.map(a => a.name)).toEqual(['messagesIndicator'])
    expect(placement.shareMenu.map(a => a.name)).toEqual(['sendEmailAction', 'printAction'])
    expect(placement.showShareMenu).toBe(true)
  })
  it('shows a single visible share action directly and hides invisible actions', () => {
    const one = ui5FSemanticPlacement({ printAction: {}, sendEmailAction: { visible: false } })
    expect(one.singleShareAction?.name).toBe('printAction')
    expect(one.showShareMenu).toBe(false)
    expect(ui5FSemanticPlacement({ messagesIndicator: { count: 0 } }).footerLeft).toEqual([])
  })
  it('has the SemanticConfiguration settings', () => {
    expect(ui5FSemanticActionConfigs.titleMainAction).toMatchObject({ mainAction: true, buttonType: 'Emphasized', order: 0 })
    expect(ui5FSemanticActionConfigs.footerMainAction).toMatchObject({ placement: 'footerRight', textKey: 'SEMANTIC_CONTROL_SAVE' })
    expect(ui5FSemanticActionConfigs.positiveAction.buttonType).toBe('Accept')
    expect(ui5FSemanticActionConfigs.fullScreenAction).toMatchObject({ placement: 'navigation', neverOverflow: true })
  })
})

describe('sap.f.semantic.SemanticPage', () => {
  it('renders the page wrapper with the Semantic Page role description', () => {
    const w = mountPage({ id: 'sp' })
    expect(w.classes()).toContain('sapFSemanticPage')
    expect(w.get('article').attributes('aria-roledescription')).toBe('Semantic Page')
    expect(w.find('#sp-page').exists()).toBe(true)
    w.unmount()
  })
  it('places the title actions in order and the navigation actions in their toolbar', () => {
    const w = mountPage({ id: 'sp', actions: { titleMainAction: { text: 'Main' }, editAction: {}, deleteAction: {}, favoriteAction: {}, printAction: {}, sendEmailAction: {}, closeAction: {}, fullScreenAction: {} } }, { titleHeading: () => h(Ui5Title, { text: 'T' }), titleCustomTextActions: () => h(Ui5Button, { text: 'Custom' }) })
    expect(labels(w.get('[id$="_actionsToolbar"]').element)).toEqual(['Main', 'Custom', 'Edit', 'Delete', 'favorite', 'Share'])
    expect(labels(w.get('[id$="navActionsToolbar"]').element)).toEqual(['Full Screen', 'Close'])
    w.unmount()
  })
  it('shows a single share action instead of the Share menu', () => {
    const w = mountPage({ actions: { editAction: {}, printAction: {} } })
    expect(labels(w.get('[id$="_actionsToolbar"]').element)).toEqual(['Edit', 'Print'])
    expect(w.find('[id$="shareButton"]').exists()).toBe(false)
    w.unmount()
  })
  it('places the footer actions: messages indicator, spacer, main, positive, negative, custom', () => {
    const w = mountPage({ id: 'sp', showFooter: true, actions: { footerMainAction: {}, positiveAction: {}, negativeAction: {}, messagesIndicator: { count: 3 } } }, { footerCustomActions: () => h(Ui5Button, { text: 'Custom footer' }) })
    const footer = w.get('#sp-pageFooter').element
    expect(labels(footer)).toEqual(['3', 'Save', 'Accept', 'Reject', 'Custom footer'])
    expect(footer.querySelector('button')?.getAttribute('title')).toBe('3 Messages')
    expect(footer.querySelector('.sapMTBSpacer')).not.toBeNull()
    w.unmount()
  })
  it('fires press for an action, toggles favorite and ignores disabled actions', async () => {
    const w = mountPage({ actions: { editAction: {}, deleteAction: { enabled: false }, favoriteAction: {} } })
    await w.findAll('button.sapMBtn').find(b => btnLabel(b.element) === 'Edit')!.trigger('click')
    await w.findAll('button.sapMBtn').find(b => btnLabel(b.element) === 'Delete')!.trigger('click')
    const favorite = w.findAll('button.sapMBtn').find(b => b.attributes('aria-pressed') !== undefined && b.attributes('title') === 'favorite')!
    await favorite.trigger('click')
    expect(w.emitted('press')).toEqual([[{ action: 'editAction' }], [{ action: 'favoriteAction', pressed: true }]])
    w.unmount()
  })
  it('opens the Share menu with the share actions in order', async () => {
    const w = mountPage({ id: 'sp', actions: { printAction: {}, sendEmailAction: {}, shareInJamAction: {} } })
    await w.get('[id$="shareButton"]').trigger('click')
    await new Promise(resolve => setTimeout(resolve, 50))
    const sheet = [...document.body.querySelectorAll('.sapMActionSheet button.sapMBtn')].map(btnLabel)
    expect(sheet).toEqual(['Send E-Mail', 'Share on SAP Work Zone', 'Print'])
    w.unmount()
  })
  it('renders heading, header content and the header expanded state', async () => {
    const w = mountPage({ headerExpanded: true }, { titleHeading: () => h(Ui5Title, { text: 'My title' }), headerContent: () => h('span', { class: 'hdr' }, 'Header') })
    expect(w.find('.sapFDynamicPageTitle .sapMTitle').text()).toBe('My title')
    expect(w.find('.hdr').exists()).toBe(true)
    w.unmount()
  })
})
