const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

describe('sap.m.Text empty indicator', () => {
  it('updates the screen reader text when the document language changes', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-text--empty-indicator&viewMode=story`)
    cy.get('.sapMEmptyIndicator .sapUiPseudoInvisibleText').should('have.text', 'Empty Value')

    cy.document().then((document) => {
      document.documentElement.lang = 'de-DE'
    })
    cy.get('.sapMEmptyIndicator .sapUiPseudoInvisibleText').should('have.text', 'Leerer Wert')
  })
})
