function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

describe('sap.m.Button Basic sample integration', () => {
  beforeEach(() => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTableContentRow:not(.sapUiTableEmptyRow)', { timeout: 60000 }).should('have.length.greaterThan', 0)
  })

  it('fires the Details action on click', () => {
    cy.contains('.sapMBtn', 'Show Details').filter(':visible').first().click()
    cy.contains('.sapMMessageToast', 'Details for product with id HT-1000', { timeout: 10000 }).should('be.visible')
  })

  it('fires the Details action with Enter and Space', () => {
    const button = () => cy.contains('.sapMBtn', 'Show Details').filter(':visible').first()

    button().focus().type('{enter}')
    cy.contains('.sapMMessageToast', 'Details for product with id HT-1000', { timeout: 10000 }).should('be.visible')

    button().focus().type(' ')
    cy.contains('.sapMMessageToast', 'Details for product with id HT-1000', { timeout: 10000 }).should('be.visible')
  })
})
