describe('sap.m.NumericContent browser rendering', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  it('renders semantic value, scale and SAP icon in the browser', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-numericcontent--critical-with-trend&viewMode=story`)
    cy.get('.sapMNC[role="img"]').should(($content) => {
      expect($content.is(':visible')).to.equal(true)
      const roleDescription = $content.attr('aria-roledescription')
      expect(typeof roleDescription === 'string' && roleDescription.length > 0).to.equal(true)
    })
    cy.get('.sapMNCValue').should('contain.text', '12').and('have.class', 'Critical')
    cy.get('.sapMNCScale').should('contain.text', 'M').and('have.class', 'Critical')
    cy.get('.sapMNCIndIcon.sapUiIcon').should('exist')
  })

  it('announces loading state and renders the placeholder instead of a value', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-numericcontent--loading&viewMode=story`)
    cy.get('.sapMNC[aria-disabled="true"]', { timeout: 15000 }).should('be.visible')
    cy.get('.sapMNCContentShimmerPlaceholderItem').should('exist')
    cy.get('[id$="-value-inner"]').should('not.exist')
  })
})
