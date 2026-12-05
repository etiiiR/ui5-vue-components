describe('sap.m.ProgressIndicator', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  it('renders its progress value and accessible text', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-progressindicator--default&viewMode=story`)

    cy.get('.sapMPI')
      .should('have.attr', 'role', 'progressbar')
      .and('have.attr', 'aria-valuemin', '0')
      .and('have.attr', 'aria-valuemax', '100')
      .and('have.attr', 'aria-valuenow', '45')
      .and('have.attr', 'aria-valuetext', '45%')
    cy.get('.sapMPIBar').should('have.css', 'flex-basis', '45%')
  })

  it('applies the SAP semantic state class', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-progressindicator--warning&viewMode=story`)

    cy.get('.sapMPIBar').should('have.class', 'sapMPIBarCritical')
  })

  it('renders display-only and no-value states without displaying value text', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-progressindicator--display-only&viewMode=story`)
    cy.get('.sapMPI').should('have.class', 'sapMPIDisplayOnly')

    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-progressindicator--without-value&viewMode=story`)
    cy.get('.sapMPI').should('have.class', 'sapMPINoValue')
    cy.get('.sapMPIText').should('have.length', 2).and('have.text', '')
  })

  it('does not expose a focus target while disabled', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-progressindicator--disabled&viewMode=story`)

    cy.get('.sapMPI')
      .should('have.class', 'sapMPIBarDisabled')
      .and('not.have.attr', 'tabindex')
  })
})
