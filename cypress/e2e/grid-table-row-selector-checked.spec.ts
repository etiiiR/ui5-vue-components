describe('sap.ui.table row selector checked state', () => {
  it('shows the row check mark when a row is selected, just like select all', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]', { timeout: 20000 }).should('exist').click()

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]').should(($cell) => {
      expect($cell.closest('.sapUiTableRow').attr('aria-selected')).to.equal('true')
      const checkMark = getComputedStyle($cell[0], '::after')
      expect(checkMark.content, 'selected row selector pseudo content').not.to.equal('""')
      expect(checkMark.content).not.to.equal('none')
      expect(checkMark.content.slice(1, -1).codePointAt(0), 'SAP table checkbox glyph').to.equal(0xE05B)
      expect(checkMark.fontFamily).to.contain('SAP-icons')
      expect(Number.parseFloat(checkMark.width)).to.be.greaterThan(0)
    })

    cy.get('.ui5-grid-table-select-all').click()
    cy.get('.ui5-grid-table-select-all').should(($button) => {
      const checkMark = getComputedStyle($button[0], '::after')
      expect(checkMark.content, 'select-all pseudo content').not.to.equal('""')
      expect(checkMark.content).not.to.equal('none')
      expect(checkMark.content.slice(1, -1).codePointAt(0), 'SAP table checkbox glyph').to.equal(0xE05B)
      expect(checkMark.fontFamily).to.contain('SAP-icons')
      expect(Number.parseFloat(checkMark.width)).to.be.greaterThan(0)
    })
  })
})
