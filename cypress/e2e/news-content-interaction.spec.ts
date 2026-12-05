describe('sap.m.NewsContent interaction', () => {
  it('activates its press listener from the pointer and Enter key', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-newscontent--interactive&viewMode=story`)

    cy.get('.sapMNwC')
      .should('have.attr', 'tabindex', '0')
      .and('have.attr', 'role', 'presentation')
      .and('have.attr', 'data-press-count', '0')

    cy.get('.sapMNwC').click().should('have.attr', 'data-press-count', '1')
    cy.get('.sapMNwC').focus().trigger('keydown', { key: 'Enter', bubbles: true, cancelable: true }).should('have.attr', 'data-press-count', '2')
  })
})
