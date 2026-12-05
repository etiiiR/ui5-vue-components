describe('sap.m.Select secondary values', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  it('renders secondary item text in SAP SelectList columns with the configured ratio', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-select--secondary-values&viewMode=story`)

    cy.get('.sapMSlt').click()
    cy.get('.ui5-vue-select-list.sapMSelectListTableLayout').should('be.visible')
    cy.get('.ui5-vue-select-list .sapMSelectListRow').first().within(() => {
      cy.get('.sapMSelectListFirstCell').should('contain.text', 'Market Hall Bern').and('have.attr', 'style').and('include', 'width: 60%')
      cy.get('.sapMSelectListLastCell').should('contain.text', '1000').and('have.attr', 'style').and('include', 'width: 40%')
    })
  })

  it('wraps long option text in the SAP picker layout', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-select--wrapping-items&viewMode=story`)

    cy.get('.sapMSlt').click()
    cy.get('.ui5-vue-select-picker.sapMPickerWrappedItems').should('be.visible')
    cy.get('.ui5-vue-select-list.sapMSelectListWrappedItems').should('be.visible')
    cy.get('.ui5-vue-select-list .sapMSelectListItem').first().should('contain.text', 'regional products').and('have.css', 'white-space', 'normal')
    cy.get('.ui5-vue-select-list .sapMSelectListItem').then(($rows) => {
      expect($rows[0].getBoundingClientRect().height).to.be.greaterThan($rows[1].getBoundingClientRect().height)
      expect($rows[0].getBoundingClientRect().width).to.be.greaterThan(220)
    })
  })
})
