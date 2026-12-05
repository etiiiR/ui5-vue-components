describe('sap.m.OverflowToolbarMenuButton browser interactions', () => {
  it('renders icon-only in the toolbar and exposes its icon tooltip', () => {
    cy.visit('http://127.0.0.1:6018/iframe.html?id=sap-m-overflowtoolbarmenubutton--in-toolbar&viewMode=story')
    cy.get('#overflow-menu-button-internalBtn').should('be.visible').and('have.attr', 'title', 'action settings')
    cy.get('#overflow-menu-button-internalBtn').should('not.contain.text', 'Actions')
  })

  it('shows its label in overflow and opens the menu from there', () => {
    cy.visit('http://127.0.0.1:6018/iframe.html?id=sap-m-overflowtoolbarmenubutton--in-overflow&viewMode=story')
    cy.get('#overflow-menu-button-internalBtn').should('contain.text', 'Actions').click()
    cy.get('#overflow-menu-button-menu-rp[role="menu"]').should('be.visible').and('contain.text', 'Open')
  })
})
