describe('sap.m.List context menu', () => {
  it('opens the configured context menu for data and slotted items', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    for (const state of [
      { story: 'context-menu', itemId: '1' },
      { story: 'slotted-context-menu', itemId: 'slotted-context-item' },
    ]) {
      cy.visit(`${storybookUrl}/iframe.html?id=sap-m-list--${state.story}&viewMode=story`)
      cy.get('.sapMList .sapMLIB').first().rightclick()
      cy.get('[data-testid="context-menu-item"]').should('have.text', state.itemId)
    }
  })
})
