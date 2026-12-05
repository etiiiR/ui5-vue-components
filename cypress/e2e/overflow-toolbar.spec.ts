function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.OverflowToolbar', () => {
  it('moves actions into the More menu on narrow screens and restores them when widened', () => {
    cy.viewport(1280, 600)
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-overflowtoolbar--default&viewMode=story`)
    cy.get('.sapMTB.sapMOTB').should('be.visible')
    cy.get('.sapMOTBOverflowButton').should('not.exist')

    cy.viewport(240, 600)
    cy.get('.sapMOTBOverflowButton').should('be.visible').click()
    cy.get('[role="menu"]').should('be.visible').within(() => {
      cy.contains('.sapMMenuItem', 'Share').should('be.visible')
      cy.contains('.sapMMenuItem', 'Export').should('be.visible')
    })

    cy.contains('.sapMMenuItem', 'Share').click()
    cy.get('[role="menu"]').should('not.exist')
    cy.viewport(1280, 600)
    cy.get('.sapMOTBOverflowButton').should('not.exist')
  })
})
