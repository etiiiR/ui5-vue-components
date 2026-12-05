describe('sap.m.BusyDialog', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  it('renders the SAP modal, busy indicator and text', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-busydialog--with-message&viewMode=story`)
    cy.get('.sapMBtn', { timeout: 60000 }).contains('Open Busy Dialog').click()
    cy.get('.sapMBusyDialog', { timeout: 60000 }).should('be.visible')
    cy.get('.sapMBusyDialogLabel').should('contain.text', 'Please wait while the operation is in progress.')
    cy.get('.sapMBusyIndicator').should('exist')
  })

  it('supports Escape cancellation when the cancel button is enabled', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-busydialog--cancellable&viewMode=story`)
    cy.get('.sapMBtn', { timeout: 60000 }).contains('Open Busy Dialog').click()
    cy.get('.sapMBusyDialog').should('be.visible').type('{esc}')
    cy.get('.sapMBusyDialog').should('not.exist')
  })
})
