function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

describe('sap.m.Button keyboard and access-key behavior', () => {
  beforeEach(() => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-button--keyboard-and-access-key-regression&viewMode=story`)
    cy.get('#button-keyboard-regression-active', { timeout: 60000 }).should('be.visible')
  })

  it('uses Enter and Space for press without firing the pointer tap event', () => {
    cy.get('#button-keyboard-regression-active').focus().type('{enter}')
    cy.get('#button-keyboard-regression').should('have.attr', 'data-press-count', '1').and('have.attr', 'data-tap-count', '0')

    cy.get('#button-keyboard-regression-active').focus().type(' ')
    cy.get('#button-keyboard-regression').should('have.attr', 'data-press-count', '2').and('have.attr', 'data-tap-count', '0')
  })

  it('fires both tap and press on pointer activation, and ignores disabled activation', () => {
    cy.get('#button-keyboard-regression-active').click()
    cy.get('#button-keyboard-regression').should('have.attr', 'data-press-count', '1').and('have.attr', 'data-tap-count', '1')

    cy.get('#button-keyboard-regression-disabled').should('be.disabled')
    cy.get('#button-keyboard-regression-disabled').should('have.attr', 'data-ui5-accesskey', 'd')
    cy.get('#button-keyboard-regression').should('have.attr', 'data-press-count', '1').and('have.attr', 'data-tap-count', '1')
  })

  it('renders SAP access-key metadata and highlight class', () => {
    cy.get('#button-keyboard-regression-active')
      .should('have.attr', 'data-ui5-accesskey', 's')
      .find('.sapMBtnContent')
      .should('have.class', 'sapUiAccKeysHighlighDom')
  })
})
