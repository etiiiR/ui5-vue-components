describe('sap.m.ColorPalette', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  it('renders the SAP color grid and accessible swatch labels', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-colorpalette--default&viewMode=story`)
    cy.get('.sapMColorPalette', { timeout: 60000 }).should('be.visible')
    cy.get('.sapMColorPaletteSquare').should('have.length', 15)
    cy.get('.sapMColorPaletteContent').should('have.attr', 'role', 'region')
    cy.get('.sapMColorPaletteSquare').first().should('have.attr', 'aria-label', 'Color 1: Gold')
    cy.get('.sapMColorPaletteSquare').first().should(($swatch) => {
      expect($swatch[0]!.getBoundingClientRect().width).to.equal(28)
      expect($swatch[0]!.getBoundingClientRect().height).to.equal(28)
    })
  })

  it('selects a swatch on click and keeps one selected swatch', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-colorpalette--default&viewMode=story`)
    cy.get('.sapMColorPaletteSquare').eq(1).click()
    cy.get('.sapMColorPaletteSquareSelected').should('have.attr', 'data-sap-ui-color', 'darkorange')
    cy.get('.sapMColorPaletteSquareSelected').should(($swatch) => {
      expect($swatch[0]!.getBoundingClientRect().width).to.equal(36)
      expect($swatch[0]!.getBoundingClientRect().height).to.equal(36)
    })
    cy.get('.sapMColorPaletteSquare[aria-pressed="true"]').should('have.length', 1)
  })

  it('moves keyboard focus through the five column color grid and selects with Enter', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-colorpalette--default&viewMode=story`)
    cy.get('.sapMColorPaletteSquare').eq(0).focus().type('{rightarrow}{downarrow}{enter}')
    cy.focused().should('have.attr', 'data-sap-ui-color', 'darkcyan')
    cy.get('.sapMColorPaletteSquareSelected').should('have.attr', 'data-sap-ui-color', 'darkcyan')
  })
})
