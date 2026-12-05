describe('sap.ui.table column header keyboard actions', () => {
  it('keeps Shift+Arrow handling on an interactive header action', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapMPluginsColumnAIAction', { timeout: 60000 }).should('be.visible').then(($action) => {
      const action = $action[0] as HTMLButtonElement
      const header = action.closest<HTMLElement>('.sapUiTableHeaderDataCell')!
      const width = header.getBoundingClientRect().width
      action.focus()
      const event = new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true, cancelable: true })
      action.dispatchEvent(event)

      expect(event.defaultPrevented).to.equal(false)
      expect(header.getBoundingClientRect().width).to.equal(width)
    })
  })
})
