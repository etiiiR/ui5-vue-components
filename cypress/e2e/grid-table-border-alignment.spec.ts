describe('sap.ui.table cell border alignment', () => {
  it('keeps SAP’s transparent 1px edge border on header and data cells', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 20000 }).should('exist')

    cy.get('.sapUiTableHeaderDataCell.sapUiTableCellLast').first().then(($header) => {
      const headerStyle = getComputedStyle($header[0])
      expect(headerStyle.borderRightWidth).to.equal('1px')
      expect(headerStyle.borderRightStyle).to.equal('solid')
      expect(headerStyle.borderRightColor).to.equal('rgba(0, 0, 0, 0)')

      cy.get('.sapUiTableDataCell.sapUiTableCellLast').first().then(($cell) => {
        const cellStyle = getComputedStyle($cell[0])
        expect(cellStyle.borderRightWidth).to.equal(headerStyle.borderRightWidth)
        expect(cellStyle.borderRightStyle).to.equal(headerStyle.borderRightStyle)
        expect(cellStyle.borderRightColor).to.equal(headerStyle.borderRightColor)
      })
    })
  })

  it('moves RTL cell separators to the left edge like OpenUI5', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.document().then((document) => {
      document.documentElement.dir = 'rtl'
      document.documentElement.classList.add('sapUiRtl')
      document.body.dir = 'rtl'
      document.body.classList.add('sapUiRtl')
    })

    cy.get('.sapUiTableDataCell').first().then(($cell) => {
      const cell = $cell[0]
      const style = getComputedStyle(cell)
      const inner = cell.querySelector<HTMLElement>('.sapUiTableCellInner')!
      expect(style.borderLeftWidth).to.equal('1px')
      expect(style.borderRightWidth).to.equal('0px')
      expect(inner.getBoundingClientRect().left).to.be.closeTo(cell.getBoundingClientRect().left + 1, 0.25)
    })
    cy.get('.sapUiTableVSb').then(($scrollbar) => {
      const scrollbar = $scrollbar[0].getBoundingClientRect()
      const container = $scrollbar[0].ownerDocument.querySelector('.sapUiTableVSbContainer')!.getBoundingClientRect()
      expect(scrollbar.left).to.equal(container.left)
    })
  })

  it('keeps the final row selector border aligned with the final data row', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)

    cy.get('.ui5-grid-table-row-header > .sapUiTableLastRow > .sapUiTableRowSelectionCell').then(($selector) => {
      const selectorStyle = getComputedStyle($selector[0])
      cy.get('tr.sapUiTableLastRow > td.sapUiTableDataCell').first().then(($cell) => {
        const cellStyle = getComputedStyle($cell[0])
        expect(selectorStyle.borderBottomWidth).to.equal(cellStyle.borderBottomWidth)
        expect(selectorStyle.borderBottomStyle).to.equal(cellStyle.borderBottomStyle)
        expect(selectorStyle.borderBottomColor).to.equal(cellStyle.borderBottomColor)
      })
    })
  })

  it('aligns the last header and data cell with the vertical scrollbar seam', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 20000 }).should('exist')
    cy.get('.ui5-grid-table-scroll').scrollTo('right')

    cy.get('.ui5-grid-table-scroll').then(($scroll) => {
      const scroll = $scroll[0]
      const scrollBounds = scroll.getBoundingClientRect()
      expect(getComputedStyle(scroll).overflowX).to.equal('scroll')
      expect(scroll.clientWidth).to.be.closeTo(scrollBounds.width, 0.5)
      const contentRight = scrollBounds.right
      const scrollbarBounds = scroll.ownerDocument.querySelector('.sapUiTableVSbContainer')!.getBoundingClientRect()
      const dummyHeaderBounds = scroll.ownerDocument.querySelector('thead .sapUiTableCellDummy')!.getBoundingClientRect()
      const dummyCellBounds = scroll.ownerDocument.querySelector('tbody tr.sapUiTableContentRow .sapUiTableCellDummy')!.getBoundingClientRect()
      // OpenUI5's dummy column carries the outer table edge while HSb reserves its 1px transparent border.

      expect(scrollbarBounds.left).to.be.closeTo(scrollBounds.right, 0.5)
      cy.get('.sapUiTableHeaderDataCell.sapUiTableCellLast').then(($header) => {
        expect($header[0].getBoundingClientRect().right).to.be.closeTo(dummyHeaderBounds.left, 0.5)
      })
      cy.get('.sapUiTableDataCell.sapUiTableCellLast').first().then(($cell) => {
        expect($cell[0].getBoundingClientRect().right).to.be.closeTo(dummyCellBounds.left, 0.5)
      })
      expect(dummyHeaderBounds.right).to.be.closeTo(contentRight, 0.5)
      expect(dummyCellBounds.right).to.be.closeTo(contentRight, 0.5)
    })
  })
})
