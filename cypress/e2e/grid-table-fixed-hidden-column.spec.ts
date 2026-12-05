describe('sap.ui.table fixed columns with hidden aggregations', () => {
  it('scrolls the first visible column when the hidden first aggregation is fixed', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(900, 600)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--fixed-column-after-hidden-column&viewMode=story`)

    cy.get('.sapUiTable', { timeout: 60000 }).should('have.length', 1)
    cy.get('.sapUiTableDataCell[data-ui5-column-index="1"]').then(($cells) => {
      const cell = $cells[0] as HTMLElement
      const initialX = cell.getBoundingClientRect().x
      expect(getComputedStyle(cell).position).not.to.equal('sticky')

      cy.get('.ui5-grid-table-scroll').should(($scrollers) => {
        const scroller = $scrollers[0]
        expect(scroller.scrollWidth).to.be.greaterThan(scroller.clientWidth)
      }).scrollTo(160, 0)
      cy.get('.ui5-grid-table-bottom-right-border').should('not.exist')

      cy.get('.sapUiTableDataCell[data-ui5-column-index="1"]').should(($updatedCells) => {
        const updatedCell = $updatedCells[0] as HTMLElement
        expect(updatedCell.getBoundingClientRect().x).to.be.lessThan(initialX - 100)
      })
    })
  })
})
