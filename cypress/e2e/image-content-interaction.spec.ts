describe('sap.m.ImageContent interaction', () => {
  it('exposes the image as a button and emits press for pointer and keyboard input', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-imagecontent--interactive&viewMode=story`)

    cy.get('.sapMImageContent')
      .should('have.attr', 'role', 'button')
      .and('have.attr', 'aria-label', 'Open details')
      .and('have.attr', 'tabindex', '0')

    cy.get('.sapMImageContent').click()
    cy.get('[data-testid="press-count"]').should('have.text', '1')

    cy.get('.sapMImageContent').focus().trigger('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    cy.get('[data-testid="press-count"]').should('have.text', '2')
  })
})
