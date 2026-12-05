function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

describe('sap.m.DatePicker popup browser behavior', () => {
  beforeEach(() => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-datepicker--standard&viewMode=story`)
    cy.get('.sapMDatePicker', { timeout: 60000 }).should('be.visible')
  })

  it('repositions the open popup after viewport resize and closes on outside pointer or page scroll', () => {
    const trigger = '.ui5-datepicker-trigger'
    const popup = '.ui5-vue-datepicker-popup'

    cy.get(trigger).click()
    cy.get(popup).should('be.visible')
    cy.viewport(360, 640)
    cy.get(popup).should('be.visible').should(($popup) => {
      const rect = $popup[0].getBoundingClientRect()
      expect(rect.left).to.be.at.least(0)
      expect(rect.right).to.be.at.most(360)
      expect(rect.top).to.be.at.least(0)
      expect(rect.bottom).to.be.at.most(640)
    })

    cy.get('html').click(350, 600, { force: true })
    cy.get(popup).should('not.exist')

    cy.get(trigger).click()
    cy.get(popup).should('be.visible')
    cy.window().then(window => window.dispatchEvent(new Event('scroll')))
    cy.get(popup).should('not.exist')
  })
})
