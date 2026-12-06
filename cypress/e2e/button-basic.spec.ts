function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

describe('sap.m.Button Modern Horizon theme', () => {
  for (const theme of ['sap_modern_horizon_light', 'sap_modern_horizon']) {
    it(`keeps the emphasized label white while pressed in ${theme}`, () => {
      cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-button--emphasized&viewMode=story&globals=ui5Theme:${theme}`)
      cy.get('html', { timeout: 20000 }).should('have.attr', 'data-sap-ui-theme', theme)

      cy.contains('button.sapMBtn', 'Save').trigger('pointerdown', { eventConstructor: 'PointerEvent' })
      cy.get('.sapMBtnEmphasized.sapMBtnActive .sapMBtnContent bdi')
        .should('have.text', 'Save')
        .and('have.css', 'color', 'rgb(255, 255, 255)')
      cy.contains('button.sapMBtn', 'Save').trigger('pointerup', { eventConstructor: 'PointerEvent' })
      cy.get('.sapMBtnEmphasized').should('not.have.class', 'sapMBtnActive')
    })
  }
})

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
