describe('sap.m.SearchField keyboard behavior', () => {
  it('commits a query with Enter and clears it with the reset action', () => {
    cy.visit('http://localhost:6006/iframe.html?id=sap-m-searchfield--default&viewMode=story')
    cy.get('.sapMSF input.sapMSFI', { timeout: 20000 }).should('be.visible').focus().type('Notebook{enter}')
    cy.get('.sapMSF input.sapMSFI').should('have.value', 'Notebook')
    cy.get('.sapMSF.sapMSFVal .sapMSFR').click({ force: true })
    cy.get('.sapMSF input.sapMSFI').should('have.value', '')
  })

  it('uses arrows and Enter to commit the highlighted suggestion', () => {
    cy.visit('http://localhost:6006/iframe.html?id=sap-m-searchfield--suggestions&viewMode=story')
    cy.contains('button', 'Show suggestions', { timeout: 20000 }).click()
    cy.get('.sapMSF input.sapMSFI', { timeout: 20000 }).focus().type('{downArrow}{enter}')
    cy.get('.sapMSF input.sapMSFI').should('have.value', 'Notebook Basic 15')
    cy.get('.sapMSearchFieldSuggestionList').should('not.exist')
  })
})
