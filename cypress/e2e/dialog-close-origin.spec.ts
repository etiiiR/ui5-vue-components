describe('sap.m.Dialog close origin', () => {
  it('reports the begin button for click and Enter, and null for programmatic close', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-dialog--close-origin-probe&viewMode=story`)

    cy.get('#dialog-origin-button').click()
    cy.get('#dialog-origin-output').should('have.attr', 'data-origin', 'dialog-origin-button')

    cy.get('#dialog-origin-open').click()
    cy.get('#dialog-origin-button').focus().type('{enter}')
    cy.get('#dialog-origin-output').should('have.attr', 'data-origin', 'dialog-origin-button')

    cy.get('#dialog-origin-open').click()
    cy.get('#dialog-origin-programmatic-close').click()
    cy.get('#dialog-origin-output').should('have.attr', 'data-origin', 'null')
  })
})
