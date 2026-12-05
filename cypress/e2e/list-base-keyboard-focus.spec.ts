describe('sap.m.ListBase keyboard focus', () => {
  it('enters the first Edit field forward and the last field in reverse forms navigation', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-listbase--keyboard-edit&viewMode=story`)

    cy.get('#keyboard-before').focus()
    cy.get('#listbase-keyboard-edit-listUl').focus()
    cy.focused().should('have.id', 'control-first')

    cy.get('#keyboard-after').focus()
    cy.get('#listbase-keyboard-edit-listUl').focus()
    cy.focused().should('have.id', 'control-last')
  })
})
