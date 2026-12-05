describe('sap.m.ColorPalettePopover', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  it('opens below the trigger, renders the SAP palette, and closes on selection', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-colorpalettepopover--default&viewMode=story`)
    cy.get('.sapMBtn', { timeout: 15000 }).first().click()
    cy.get('#color-palette-popover-colorPalettePopover', { timeout: 15000 })
      .should('have.attr', 'role', 'dialog')
      .and('have.attr', 'aria-modal', 'true')
    cy.get('#color-palette-popover-palette .sapMColorPaletteSquare').first().should('be.visible').click()
    cy.get('#color-palette-popover-colorPalettePopover').should('not.exist')
    cy.focused().should('have.class', 'sapMBtn')
  })

  it('uses the fullscreen phone dialog with a Cancel action', () => {
    cy.viewport(375, 812)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-colorpalettepopover--default&viewMode=story`)
    cy.get('.sapMBtn', { timeout: 15000 }).first().click()
    cy.get('#color-palette-popover-colorPalettePopover', { timeout: 15000 })
      .should('have.class', 'sapMDialog')
      .and('have.css', 'width', '375px')
    cy.get('#color-palette-popover-colorPalettePopover .sapMDialogFooter').should('contain.text', 'Cancel').find('button').click()
    cy.get('#color-palette-popover-colorPalettePopover').should('not.exist')
  })
})
