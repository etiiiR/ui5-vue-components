describe('sap.m.CheckBox keyboard interaction', () => {
  it('toggles with Space on keyup and Enter', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-checkbox--visual-parity-matrix&viewMode=story`)

    cy.get('#parity-cozy-unchecked')
      .should('have.attr', 'aria-checked', 'false')
      .and('have.attr', 'data-ui5-accesskey', 'h')
      .focus()
      .type(' ')
    cy.focused().should('have.attr', 'aria-checked', 'true')

    cy.focused().type('{enter}')
    cy.focused().should('have.attr', 'aria-checked', 'false')

    cy.get('#parity-cozy-disabled').should('have.attr', 'aria-disabled', 'true').and('not.have.attr', 'tabindex')
  })

  it('promotes a mixed checkbox to selected on first Space activation', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-checkbox--visual-parity-matrix&viewMode=story`)

    cy.get('#parity-cozy-partial').should('have.attr', 'aria-checked', 'mixed').focus().type(' ')
    cy.focused().should('have.attr', 'aria-checked', 'true')
  })
})
