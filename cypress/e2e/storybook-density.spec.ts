describe('storybook SAPUI5 density selector', () => {
  it('uses Cozy by default and applies Compact to the rendered control', () => {
    cy.visit('http://localhost:6006/iframe.html?id=sap-m-inputbase--default&viewMode=story')

    cy.get('html').should('not.have.class', 'sapUiSizeCompact')
    cy.get('body').should('not.have.class', 'sapUiSizeCompact')
    cy.get('.sapMInputBase').should('have.css', 'height', '36px')

    cy.visit('http://localhost:6006/iframe.html?id=sap-m-inputbase--default&viewMode=story&globals=ui5Density:compact')

    cy.get('html').should('have.class', 'sapUiSizeCompact')
    cy.get('body').should('have.class', 'sapUiSizeCompact')
    cy.get('.sapMInputBase').should('have.css', 'height', '26px')
  })
})
