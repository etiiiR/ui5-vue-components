function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.InputListItem', () => {
  it('renders ListItemAction in the inherited actions aggregation', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-inputlistitem--with-actions&viewMode=story`)
    cy.get('.sapMLIBActions .sapMLIAction', { timeout: 15000 }).should('have.attr', 'aria-label', 'More actions')
    cy.get('.sapMILILabel').should('have.text', 'Product Name')
  })
})
