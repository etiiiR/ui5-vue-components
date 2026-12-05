describe('sap.ui.table fixed rows', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
  const expectRenderedDataRowIndexes = (expected: number[]) => cy.get('.sapUiTableCtrl .sapUiTableContentRow[data-ui5-row-index]')
    .should(($rows) => {
      const indexes = [...$rows].map(row => Number((row as HTMLElement).dataset.ui5RowIndex))
      expect(indexes).to.deep.equal(expected)
    })

  it('keeps fixed top and bottom rows pinned while scrolling the virtual rows', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--fixed-rows&viewMode=story`)

    expectRenderedDataRowIndexes([0, 1, 2, 3, 11])
    cy.get('.sapUiTableRowLastFixedTop[data-ui5-row-index="0"]').should('be.visible')
    cy.get('.sapUiTableRowFirstFixedBottom[data-ui5-row-index="11"]').should('be.visible')

    cy.get('.sapUiTable').then(($table) => {
      const table = $table[0] as HTMLElement & {
        __vueParentComponent?: { exposed?: {
          getFirstVisibleRow?: () => number
          setFirstVisibleRow?: (index: number) => unknown
        } }
      }
      const api = table.__vueParentComponent?.exposed
      expect(api?.setFirstVisibleRow).to.be.a('function')
      api?.setFirstVisibleRow?.(7)
      expect(api?.getFirstVisibleRow?.()).to.equal(7)
    })

    expectRenderedDataRowIndexes([0, 8, 9, 10, 11])
    cy.get('.sapUiTableRowLastFixedTop[data-ui5-row-index="0"]').should('be.visible')
    cy.get('.sapUiTableRowFirstFixedBottom[data-ui5-row-index="11"]').should('be.visible')
    cy.get('.sapUiTableRowFirstScrollable[data-ui5-row-index="8"]').should('be.visible')
    cy.get('.sapUiTableRowLastScrollable[data-ui5-row-index="10"]').should('be.visible')
  })
})
