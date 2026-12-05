describe('sap.m.ObjectNumber', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  it('exposes semantic number content and value state', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-objectnumber--warning&viewMode=story`)

    cy.get('.sapMObjectNumber')
      .should('have.class', 'sapMObjectNumberStatusWarning')
      .and('not.have.attr', 'role')
    cy.get('.sapMObjectNumberText').should('have.text', '1,234.56 ')
    cy.get('.sapMObjectNumberUnit').should('have.text', 'EUR')
  })

  it('activates with pointer, Enter and Space when active', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-objectnumber--interaction-probe&viewMode=story`)

    cy.get('#object-number-interaction')
      .should('have.attr', 'role', 'button')
      .and('have.attr', 'tabindex', '0')
      .click()
    cy.get('#object-number-press-count').should('have.text', '1')

    cy.get('#object-number-interaction').focus().trigger('keydown', { key: 'Enter', bubbles: true })
    cy.get('#object-number-press-count').should('have.text', '2')

    cy.get('#object-number-interaction').trigger('keydown', { key: ' ', bubbles: true, cancelable: true })
    cy.get('#object-number-interaction').trigger('keyup', { key: ' ', bubbles: true })
    cy.get('#object-number-press-count').should('have.text', '3')
  })

  it('keeps inactive numbers out of the keyboard tab order', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-objectnumber--default&viewMode=story`)

    cy.get('.sapMObjectNumber')
      .should(($number) => {
        expect($number.attr('role')).to.equal(undefined)
        expect($number.attr('tabindex')).to.equal(undefined)
      })
  })
})
