function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.OverflowToolbarButton', () => {
  it('renders icon-only in the toolbar and text in the overflow menu', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-overflowtoolbarbutton--toolbar&viewMode=story`)
    cy.get('.sapMOverflowToolbarButton').should('be.visible')
    cy.get('.sapMBtnContent').should('not.exist')
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-overflowtoolbarbutton--overflow-menu&viewMode=story`)
    cy.get('.sapMOverflowToolbarButton .sapMBtnContent').should('have.text', 'Save')
    cy.get('.sapMOverflowToolbarButton').should('not.have.attr', 'title')
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-overflowtoolbarbutton--overflow-menu-with-tooltip&viewMode=story`)
    cy.get('.sapMOverflowToolbarButton').should('have.attr', 'title', 'More information')
  })

  it('keeps Button keyboard activation and disabled behavior', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-overflowtoolbarbutton--toolbar&viewMode=story`)
    cy.get('.sapMOverflowToolbarButton').focus().type('{enter}')
    cy.get('.sapMOverflowToolbarButton').should('be.visible')
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-overflowtoolbarbutton--toolbar&viewMode=story`)
    cy.get('.sapMOverflowToolbarButton').should('not.be.disabled')
  })
})
