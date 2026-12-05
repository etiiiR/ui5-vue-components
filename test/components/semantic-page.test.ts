import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import Ui5SemanticDetailPage from '../../packages/ui5-vue/src/Ui5SemanticDetailPage.vue'
import Ui5SemanticMasterPage from '../../packages/ui5-vue/src/Ui5SemanticMasterPage.vue'
import { ui5SemanticActionConfigs, ui5SemanticModeAfter, ui5SemanticMultiSelectState, ui5SemanticPageActions, ui5SemanticPlacement, ui5SemanticShareMenuConfig } from '../../packages/ui5-vue/src/ui5SemanticPage'
import Ui5SemanticPage from '../../packages/ui5-vue/src/Ui5SemanticPage.vue'

const footerTexts = (w: ReturnType<typeof mount>) => w.findAll('.sapMPageFooter .sapMBtn').map(b => b.text().trim() || b.attributes('title') || b.attributes('aria-label'))

describe('sap.m.semantic configuration', () => {
  it('places actions by position and sorts the footer and share sections by order', () => {
    const placement = ui5SemanticPlacement('Detail', {
      printAction: {},
      deleteAction: {},
      favoriteAction: {},
      editAction: {},
      mainAction: { text: 'Go' },
      addAction: {},
      saveAsTileAction: {},
      sendEmailAction: {},
      messagesIndicator: { count: 2 },
      pagingAction: {},
    })
    expect(placement.footerRightTextOnly.map(a => a.name)).toEqual(['mainAction', 'editAction', 'deleteAction'])
    expect(placement.footerRightIconOnly.map(a => a.name)).toEqual(['addAction', 'favoriteAction'])
    expect(placement.shareMenu.map(a => a.name)).toEqual(['saveAsTileAction', 'sendEmailAction', 'printAction'])
    expect(placement.footerLeft.map(a => a.name)).toEqual(['messagesIndicator'])
    expect(placement.headerRight.map(a => a.name)).toEqual(['pagingAction'])
  })
  it('only accepts the actions of the page class', () => {
    expect(ui5SemanticPlacement('Master', { sort: {}, printAction: {}, multiSelectAction: {} }).shareMenu).toEqual([])
    expect(ui5SemanticPlacement('Master', { sort: {}, printAction: {} }).footerRightIconOnly.map(a => a.name)).toEqual(['sort'])
    expect(ui5SemanticPlacement('Detail', { sort: {} }).footerRightIconOnly).toEqual([])
    expect(ui5SemanticPageActions.Fullscreen).toEqual(ui5SemanticPageActions.Detail)
    expect(ui5SemanticPlacement('Page', { mainAction: {} }).footerRightTextOnly).toEqual([])
  })
  it('has the SemanticConfiguration orders, kinds and modes', () => {
    expect(ui5SemanticActionConfigs.mainAction).toMatchObject({ position: 'footerRight_TextOnly', order: 0, buttonType: 'Emphasized' })
    expect(ui5SemanticActionConfigs.favoriteAction).toMatchObject({ kind: 'toggle', iconOnly: true, order: 1 })
    expect(ui5SemanticActionConfigs.positiveAction.buttonType).toBe('Accept')
    expect(ui5SemanticActionConfigs.negativeAction.buttonType).toBe('Reject')
    expect(ui5SemanticModeAfter('editAction', 'display')).toBe('edit')
    expect(ui5SemanticModeAfter('saveAction', 'edit')).toBe('display')
    expect(ui5SemanticModeAfter('mainAction', 'edit')).toBe('edit')
    expect(ui5SemanticMultiSelectState(true).icon).toBe('sap-icon://sys-cancel')
  })
  it('puts the share button in the footer (Classic) or the header (Optimized)', () => {
    expect(ui5SemanticShareMenuConfig('Classic')).toEqual({ baseButtonPlacement: 'Bottom', actionSheetPlacement: 'Top' })
    expect(ui5SemanticShareMenuConfig('Optimized')).toEqual({ baseButtonPlacement: 'Top', actionSheetPlacement: 'Bottom' })
  })
})

describe('sap.m.semantic.DetailPage', () => {
  it('renders the page wrapper, the footer toolbar and the actions in order', () => {
    const w = mount(Ui5SemanticDetailPage, { props: { id: 'sp', title: 'Detail', showNavButton: true, actions: { mainAction: { text: 'Go' }, editAction: {}, addAction: {}, printAction: {} } }, slots: { customFooterContent: () => h(Ui5Button, { text: 'Custom F' }) } })
    expect(w.classes()).toContain('sapMSemanticPage')
    expect(w.find('.sapMPage').attributes('aria-label')).toBe('Details')
    expect(w.find('#sp-footer').exists()).toBe(true)
    expect(footerTexts(w).slice(0, 5)).toEqual(['Go', 'Edit', 'Custom F', 'Add', 'Share'])
  })
  it('fires press for an action and toggles favorite', async () => {
    const w = mount(Ui5SemanticDetailPage, { props: { actions: { mainAction: { text: 'Go' }, favoriteAction: {} } } })
    await w.findAll('.sapMPageFooter .sapMBtn').find(b => b.text().trim() === 'Go')!.trigger('click')
    expect(w.findComponent(Ui5SemanticPage).emitted('press')?.[0]?.[0]).toEqual({ action: 'mainAction' })
    const favorite = w.findAll('.sapMPageFooter .sapMBtn').find(b => b.attributes('aria-pressed') !== undefined)!
    expect(favorite.attributes('aria-pressed')).toBe('false')
    await favorite.trigger('click')
    expect(w.findComponent(Ui5SemanticPage).emitted('press')?.[1]?.[0]).toEqual({ action: 'favoriteAction', pressed: true })
  })
  it('does not fire press for a disabled action and hides invisible ones', async () => {
    const w = mount(Ui5SemanticDetailPage, { props: { actions: { mainAction: { text: 'Go', enabled: false }, editAction: { visible: false } } } })
    expect(footerTexts(w)).not.toContain('Edit')
    await w.findAll('.sapMPageFooter .sapMBtn').find(b => b.text().trim() === 'Go')!.trigger('click')
    expect(w.findComponent(Ui5SemanticPage).emitted('press')).toBeUndefined()
  })
  it('shows the messages indicator only with messages', () => {
    const none = mount(Ui5SemanticDetailPage, { props: { actions: { messagesIndicator: { count: 0 } } } })
    expect(none.find('.sapMPageFooter [id$="messagesIndicator"]').exists()).toBe(false)
    const some = mount(Ui5SemanticDetailPage, { props: { actions: { messagesIndicator: { count: 3 } } } })
    expect(some.find('.sapMPageFooter .sapMBtnContent').text().trim()).toBe('3')
    expect(some.find('.sapMPageFooter .sapMBtn').attributes('title')).toBe('3 Messages - Show Message List')
  })
  it('puts the share button in the footer or the header by the rule set', () => {
    const classic = mount(Ui5SemanticDetailPage, { props: { actions: { printAction: {} } } })
    expect(classic.find('.sapMPageFooter [id$="shareButton"]').exists()).toBe(true)
    const optimized = mount(Ui5SemanticDetailPage, { props: { semanticRuleSet: 'Optimized', title: 'T', actions: { printAction: {} } } })
    expect(optimized.find('.sapMPageHeader [id$="shareButton"]').exists()).toBe(true)
    expect(optimized.find('.sapMPageFooter [id$="shareButton"]').exists()).toBe(false)
    expect(mount(Ui5SemanticDetailPage, { props: { actions: { mainAction: { text: 'Go' } } } }).find('[id$="shareButton"]').exists()).toBe(false)
  })
  it('forwards navButtonPress and puts custom header content before the semantic header actions', async () => {
    const w = mount(Ui5SemanticDetailPage, { props: { title: 'T', showNavButton: true }, slots: { customHeaderContent: () => h(Ui5Button, { text: 'Custom H' }) } })
    await w.find('.sapMPageHeader .sapMBtn').trigger('click')
    expect(w.findComponent(Ui5SemanticPage).emitted('navButtonPress')).toHaveLength(1)
    expect(w.find('.sapMBarRight').text()).toContain('Custom H')
  })
})

describe('sap.m.semantic.MasterPage', () => {
  it('shows sort, filter and group as icon-only actions and a select for group', () => {
    const w = mount(Ui5SemanticMasterPage, { props: { title: 'Master', actions: { sort: {}, filter: {}, group: { select: { items: ['A', 'B'] } } } } })
    expect(w.find('.sapMPage').attributes('aria-label')).toBe('Master')
    const titles = w.findAll('.sapMPageFooter .sapMBtn').map(b => b.attributes('title'))
    expect(titles).toEqual(expect.arrayContaining(['Sort', 'Filter']))
    expect(w.find('.sapMPageFooter .sapMSlt').exists()).toBe(true)
  })
  it('toggles the multi select action icon and tooltip in the header', async () => {
    const w = mount(Ui5SemanticMasterPage, { props: { title: 'Master', actions: { multiSelectAction: {} } } })
    const button = () => w.find('.sapMPageHeader .sapMBarRight .sapMBtn')
    expect(button().attributes('title')).toBe('Multiple Selection')
    await button().trigger('click')
    expect(button().attributes('title')).toBe('Cancel Multiple Selection')
    expect(w.findComponent(Ui5SemanticPage).emitted('press')?.[0]?.[0]).toEqual({ action: 'multiSelectAction', pressed: true })
  })
})
