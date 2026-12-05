function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.OverflowToolbarToggleButton', () => {
  it('hides text in the toolbar and shows it in the overflow menu', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-overflowtoolbartogglebutton--toolbar&viewMode=story`)
    cy.get('.sapMOverflowToolbarToggleButton').should('be.visible').and('have.attr', 'aria-pressed', 'false')
    cy.get('.sapMBtnContent').should('not.exist')

    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-overflowtoolbartogglebutton--overflow-menu&viewMode=story`)
    cy.get('.sapMOverflowToolbarToggleButton .sapMBtnContent').should('have.text', 'Follow')
  })

  it('keeps ToggleButton keyboard behavior and selected styling', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-overflowtoolbartogglebutton--toolbar&viewMode=story`)
    cy.get('.sapMOverflowToolbarToggleButton').focus().type('{enter}')
    cy.get('.sapMOverflowToolbarToggleButton').should('have.attr', 'aria-pressed', 'true')
    cy.get('.sapMOverflowToolbarToggleButton .sapMBtnInner').should('have.class', 'sapMToggleBtnPressed')
    cy.get('.sapMOverflowToolbarToggleButton').focus().type(' ')
    cy.get('.sapMOverflowToolbarToggleButton').should('have.attr', 'aria-pressed', 'false')
  })
})
