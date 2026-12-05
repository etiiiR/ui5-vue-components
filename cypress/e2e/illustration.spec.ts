describe('sap.m.Illustration', () => {
  it('loads an official SAP illustration and exposes the UI5 accessibility state', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-illustration--default&viewMode=story`)
    cy.get('#illustration use', { timeout: 15000 }).should('have.attr', 'href', '#sapIllus-Spot-NoData')
    cy.get('#sap-ui-illustration-pool #sapIllus-Spot-NoData').should('exist')
    cy.get('#illustration')
      .should('have.attr', 'role', 'img')
      .and('have.attr', 'aria-label', 'NoData')
      .and('have.css', 'width', '128px')
      .and('have.css', 'height', '128px')
  })

  it('uses presentation semantics for decorative illustrations', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-illustration--decorative&viewMode=story`)
    cy.get('#illustration')
      .should('have.attr', 'role', 'presentation')
      .and('have.attr', 'aria-hidden', 'true')
      .and('not.have.attr', 'aria-label')
  })

  it('updates illustration colors when the active theme tokens change', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-illustration--default&viewMode=story`)
    cy.get('#sap-ui-illustration-pool #sapIllus-Spot-NoData rect', { timeout: 15000 }).should('exist')
    cy.get('#sap-ui-illustration-pool #sapIllus-Spot-NoData rect').should(($rect) => {
      expect(getComputedStyle($rect[0]!).fill).not.to.equal('rgb(1, 2, 3)')
    })
    cy.document().then((document) => {
      document.documentElement.style.setProperty('--sapContent_Illustrative_Color20', 'rgb(1, 2, 3)')
    })
    cy.get('#sap-ui-illustration-pool #sapIllus-Spot-NoData rect').should('have.css', 'fill', 'rgb(1, 2, 3)')
  })
})
