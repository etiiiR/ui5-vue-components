describe('sap.ui.table Basic visual parity', () => {
  it('matches the compact SAP title, AI header action, row geometry, and locale currency', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(756, 488)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('have.length', 1)

    cy.get('body').should('have.class', 'sapUiSizeCompact')
    cy.get('.sapUiTable').should('have.length', 1).then(($tables) => {
      const table = $tables[0]
      const bounds = (element: Element) => element.getBoundingClientRect()
      const extension = table.querySelector('.sapUiTableExt')!
      const headerRow = table.querySelector('.sapUiTableColHdrTr')!
      const selectorHeader = table.querySelector('.ui5-grid-table-row-header-cell')!
      const dataRow = table.querySelector('.sapUiTableCtrl .sapUiTableContentRow')!
      const productIdInput = table.querySelector<HTMLInputElement>('.sapUiTableCtrl .sapUiTableContentRow:not(.sapUiTableEmptyRow) td[data-ui5-column-index="1"] input')
      const action = table.querySelector('.sapMPluginsColumnAIAction')!

      expect(bounds(table).height).to.equal(420)
      expect(bounds(extension).height).to.equal(32)
      expect(bounds(headerRow).height).to.equal(41)
      expect(bounds(selectorHeader).height).to.equal(bounds(headerRow).height)
      expect(bounds(dataRow).height).to.equal(33)
      expect(productIdInput?.value).to.equal('HT-1000')
      expect(bounds(action).width).to.equal(26)
      expect(bounds(action).height).to.equal(26)
      expect((action as HTMLButtonElement).title.length).to.be.greaterThan(0)

      const priceHeader = [...table.querySelectorAll('.sapUiTableHeaderDataCell')]
        .find(header => header.textContent?.trim() === 'Price')!
      const priceIndex = priceHeader.getAttribute('data-ui5-column-index')
      const priceCell = table.querySelector<HTMLElement>(`.sapUiTableCtrl .sapUiTableContentRow .sapUiTableDataCell[data-ui5-column-index="${priceIndex}"]`)!
      const expectedPrice = new Intl.NumberFormat(window.navigator.language, { style: 'currency', currency: 'EUR' })
        .format(956)
        .replace(/\s+(?=\p{Sc}$)/u, '')
      expect(priceCell.textContent?.trim()).to.equal(expectedPrice)
    })
  })
})
