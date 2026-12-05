describe('sap.ui.table cell filter context menu', () => {
  it('renders the Horizon menu at the cell and filters by its value', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--cell-filter-context-menu&viewMode=story`)

    cy.get('.sapUiTableDataCell[data-ui5-column-index="1"]', { timeout: 30000 }).first().then(($cell) => {
      const MouseEventCtor = $cell[0].ownerDocument.defaultView!.MouseEvent
      const event = new MouseEventCtor('contextmenu', {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: 220,
        clientY: 140,
      })
      $cell[0].dispatchEvent(event)
      expect(event.defaultPrevented).to.equal(true)
    })

    cy.get('.ui5-grid-table-cell-filter-menu')
      .should('be.visible')
      .and('have.attr', 'role', 'menu')
      .then(($menu) => {
        const style = getComputedStyle($menu[0])
        expect(style.position).to.equal('fixed')
        expect(style.minWidth).to.equal('176px')
        expect(style.backgroundColor).not.to.equal('rgba(0, 0, 0, 0)')
      })
    cy.get('.ui5-grid-table-cell-filter-menu [role="menuitem"]')
      .should('have.css', 'height', '32px')
      .click()

    cy.get('.sapUiTableContentRow[data-ui5-row-index]').should('have.length', 2)
    cy.get('.sapUiTableContentRow[data-ui5-row-index]').each(($row) => {
      cy.wrap($row).should('contain.text', 'Notebook Basic 15')
    })
    cy.get('.ui5-grid-table-cell-filter-menu').should('not.exist')
  })
})
