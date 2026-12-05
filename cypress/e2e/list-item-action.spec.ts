describe('sap.m.ListItemAction', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  it('renders the same SAP transparent action button and forwards pointer activation', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-listitemaction--default&viewMode=story`)
    cy.get('button.sapMLIAction', { timeout: 15000 })
      .should('have.attr', 'title', 'Add item')
      .and('have.attr', 'aria-label', 'Add item')
      .and('have.css', 'display', 'inline-block')
      .click()
    cy.get('.list-item-action-press').should('have.text', 'press')
  })

  it('does not render an action button for the Navigation type', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-listitemaction--navigation&viewMode=story`)
    cy.get('button.sapMLIAction').should('not.exist')
  })
})
