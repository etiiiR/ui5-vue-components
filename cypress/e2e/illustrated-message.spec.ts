describe('sap.m.IllustratedMessage', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  it('renders the Spot composition and slotted action', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-illustratedmessage--default&viewMode=story`)
    cy.get('#illustrated-message', { timeout: 15000 })
      .should('have.class', 'sapMIllustratedMessage-Spot')
      .find('.sapMIllustration')
      .should('be.visible')
      .and('have.css', 'width', '128px')
    cy.get('#illustrated-message .sapMTitle').should(($title) => {
      expect($title.text().replace(/\u00A0/g, ' ')).to.equal('No results found')
    })
    cy.get('#illustrated-message .sapMIllustratedMessageAdditionalContent .sapMBtn').should('be.visible')
  })

  it('hides illustration and additional actions in Base breakpoint', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-illustratedmessage--base&viewMode=story`)
    cy.get('#illustrated-message', { timeout: 15000 }).should('have.class', 'sapMIllustratedMessage-Base')
    cy.get('#illustrated-message .sapMIllustration').should('not.be.visible')
    cy.get('#illustrated-message .sapMIllustratedMessageAdditionalContent').should('not.be.visible')
  })
})
