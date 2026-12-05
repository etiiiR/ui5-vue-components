describe('sap.ui.table SelectionPlugin header selector', () => {
  it('uses the plugin hook to select and clear all visible rows', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--selection-plugin-header-selector&viewMode=story`)
    cy.get('.ui5-grid-table-select-all', { timeout: 20000 }).should('be.visible')

    cy.get('.ui5-grid-table-select-all').click()
    cy.get('[data-header-hook-calls="1"]', { timeout: 5000 }).should('exist')
    cy.get('.sapUiTableRow[data-ui5-row-index]').should('have.length', 3).each(($row) => {
      cy.wrap($row).should('have.attr', 'aria-selected', 'true')
    })
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index]').each(($cell) => {
      const checkMark = getComputedStyle($cell[0], '::after')
      expect(checkMark.content, 'plugin-selected row selector check mark').not.to.equal('none')
      expect(checkMark.content.slice(1, -1).codePointAt(0)).to.equal(0xE05B)
    })

    cy.get('.ui5-grid-table-select-all').click()
    cy.get('[data-header-hook-calls="2"]', { timeout: 5000 }).should('exist')
    cy.get('.sapUiTableRow[data-ui5-row-index]').each(($row) => {
      cy.wrap($row).should('have.attr', 'aria-selected', 'false')
    })
  })
})
