describe('data table filter layout', () => {
  it('keeps the shared filter columns aligned with expanded virtual grids when scrolled', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(520, 840)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-datatable--nested-sections&viewMode=story`)

    cy.get('.ui5-data-table .ui5-grid-table-scroll', { timeout: 20000 }).scrollTo('right')
    cy.contains('.ui5-data-table-section-header', 'Upcoming assortment').click()
    cy.get('.ui5-data-table-section-grid').should('have.length', 2)
    cy.get('.ui5-data-table-section-layout').should(($layout) => {
      const layout = $layout[0]!
      const header = layout.querySelector('.ui5-data-table .ui5-grid-table-scroll')!
      const headerColumns = header.querySelectorAll('.sapUiTableHeaderDataCell')
      expect(header.scrollLeft).to.be.greaterThan(0)
      for (const grid of layout.querySelectorAll('.ui5-data-table-section-grid .ui5-grid-table-scroll')) {
        const dataColumns = grid.querySelectorAll('.sapUiTableContentRow:first-child > .sapUiTableDataCell')
        expect(grid.scrollLeft).to.be.closeTo(header.scrollLeft, 1)
        expect(dataColumns.length).to.equal(headerColumns.length)
        dataColumns.forEach((cell, index) => {
          expect(cell.getBoundingClientRect().left).to.be.closeTo(headerColumns[index]!.getBoundingClientRect().left, 1)
        })
      }
    })
  })

  it('uses compact disclosure headers and a borderless Select All row in each child grid', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(1280, 820)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-datatable--nested-sections&viewMode=story&globals=ui5Density:compact`)

    cy.contains('.ui5-data-table-section-header', 'Promotions', { timeout: 20000 }).should(($header) => {
      expect($header[0]!.getBoundingClientRect().height).to.equal(32)
    })
    cy.contains('.ui5-data-table-section-header', 'Upcoming assortment').click()
    cy.get('.ui5-data-table-section-grid').should('have.length', 2)
    cy.get('.ui5-data-table-section-grid').first().should(($grid) => {
      const selector = $grid[0]!.querySelector('.ui5-grid-table-row-header-cell')!
      const view = selector.ownerDocument.defaultView!
      expect(view.getComputedStyle(selector, '::after').content).to.equal('none')
      expect(view.getComputedStyle(selector).borderBottomWidth).to.equal('0px')
      const firstSelector = $grid[0]!.querySelector('.sapUiTableRowSelectionCell')!
      const firstCell = $grid[0]!.querySelector('.sapUiTableDataCell')!
      expect(firstSelector.getBoundingClientRect().top).to.be.closeTo(firstCell.getBoundingClientRect().top, 1)
    })
    cy.get('.ui5-data-table-section-grid .ui5-grid-table-select-all').first().click().should('have.attr', 'aria-checked', 'true')
    cy.get('.ui5-data-table-section-grid .ui5-grid-table-select-all').last().should('have.attr', 'aria-checked', 'false')
    cy.get('.ui5-data-table-section-grid').first().find('.sapUiTableHeaderDataCell').first().rightclick()
    cy.contains('[role="menuitem"]', 'Sort Descending').click()
    cy.get('.ui5-data-table-section-grid').first().find('.sapUiTableDataCell').first().should('have.text', '24')
    cy.get('.ui5-data-table-section-grid').last().find('.sapUiTableDataCell').first().should('have.text', '25')
    cy.contains('.ui5-data-table-section-header', 'Current assortment').click()
    cy.get('.ui5-data-table-section-grid').should('have.length', 1)
    cy.contains('.ui5-data-table-section-header', 'Current assortment').click()
    cy.get('.ui5-data-table-section-grid').first().find('.sapUiTableDataCell').first().should('have.text', '24')
  })

  it('finds an unopened OData section through the shared filter', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(1280, 820)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-datatable--o-data-nested-sections&viewMode=story`)

    cy.get('input[aria-label="Filter Product ID"]', { timeout: 20000 }).type('=49{enter}')
    cy.contains('.ui5-data-table-section-header', 'Promotions').should('not.exist')
    cy.get('.ui5-data-table-section-grid').should('not.exist')
    cy.contains('.ui5-data-table-section-header', 'Seasonal planning').click()
    cy.contains('.ui5-data-table-section-header', 'Summer assortment').click()
    cy.get('.ui5-data-table-section-grid .sapUiTableDataCell').first().should('have.text', '49')
  })

  it('restores a default view’s child sort after a reload without expanding the child', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(1280, 820)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-datatable--o-data-nested-sections&viewMode=story`)

    cy.contains('.ui5-data-table-section-header', 'Seasonal planning', { timeout: 20000 }).click()
    cy.contains('.ui5-data-table-section-header', 'Summer assortment').click()
    cy.get('.ui5-data-table-section-grid .sapUiTableHeaderDataCell').first().rightclick()
    cy.contains('[role="menuitem"]', 'Sort Descending').click()
    cy.get('.ui5-data-table-section-grid .sapUiTableDataCell').first().should('have.text', '72')

    cy.get('.sapMVarMngmtTitle').click()
    cy.contains('.sapMVarMngmtFooter button', 'Save As').click()
    cy.get('.sapMVarMngmtSaveDialog.sapMDialogOpen').within(() => {
      cy.get('input[id$="-save-as-name-inner"]').clear().type('Summer planning')
      cy.contains('.sapMCbLabel', 'Set as Default').click()
      cy.contains('.sapMDialogFooter button', /^Save$/).click()
    })
    cy.get('.sapMVarMngmtTitle').should('contain.text', 'Summer planning')
    cy.reload()
    cy.get('.sapMVarMngmtTitle').should('contain.text', 'Summer planning')
    cy.get('.ui5-data-table-section-grid').should('not.exist')
    cy.contains('.ui5-data-table-section-header', 'Seasonal planning').click()
    cy.contains('.ui5-data-table-section-header', 'Summer assortment').click()
    cy.get('.ui5-data-table-section-grid .sapUiTableDataCell').first().should('have.text', '72')
  })

  for (const theme of ['sap_modern_horizon_light', 'sap_modern_horizon']) {
    it(`renders discovered sections on one glass surface in ${theme}`, () => {
      const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
      cy.viewport(960, 800)
      cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-datatable--o-data-discovered-sections&viewMode=story&globals=ui5Theme:${theme};ui5Density:compact`)
      cy.get('html').should('have.attr', 'data-sap-ui-theme', theme)
      cy.get('input[aria-label="Filter Product ID"]', { timeout: 20000 }).type('=49{enter}')
      cy.contains('.ui5-data-table-section-header', 'Spring campaign').should('not.exist')
      cy.get('.ui5-data-table-section-grid').should('not.exist')
      cy.contains('.ui5-data-table-section-header', 'Summer campaign').click()
      cy.contains('.ui5-data-table-section-header', 'Alternatives').click()
      cy.get('.ui5-data-table-section-grid .sapUiTableDataCell').first().should('have.text', '49')
      cy.get('.ui5-data-table-section-layout').should(($table) => {
        const layout = $table[0]!
        const view = layout.ownerDocument.defaultView!
        const surface = view.getComputedStyle(layout)
        expect(surface.backdropFilter).to.contain('blur')
        expect(surface.borderRadius).to.equal('16px')
        for (const grid of layout.querySelectorAll('.sapUiTable')) {
          const style = view.getComputedStyle(grid)
          expect(style.backdropFilter).to.equal('none')
          expect(style.borderRadius).to.equal('0px')
          expect(style.boxShadow).to.equal('none')
        }
        const collectionHeader = layout.querySelector('.ui5-data-table-section-header:not(.ui5-data-table-section-header-root)')!
        const header = view.getComputedStyle(collectionHeader)
        expect(header.backgroundColor).to.contain('rgba(')
        expect(header.borderBottomColor).to.equal(surface.getPropertyValue('--ui5mh-hairline').trim())
      })
    })
  }

  it('fits the inline token and value-help icon inside a condensed filter field', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(420, 820)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-datatable--paginated&viewMode=story&globals=ui5Density:condensed`)
    cy.get('body').should('have.class', 'sapUiSizeCondensed')
    cy.get('input[aria-label="Filter Product ID"]', { timeout: 20000 }).type('=01{enter}')
    cy.get('.sapMMultiInputHasTokens .sapMInputBaseContentWrapper').should(($frame) => {
      const frame = $frame[0]
      const bounds = frame.getBoundingClientRect()
      const cell = frame.closest('.ui5-grid-table-header-extra-cell')!.getBoundingClientRect()
      expect(bounds.right).to.be.lessThan(cell.right)
      for (const selector of ['.sapMToken', '.sapMTokenIcon', '.sapMInputBaseIcon']) {
        const control = frame.querySelector(selector)!.getBoundingClientRect()
        expect(control.right).to.be.at.most(bounds.right + 0.5)
        expect(control.bottom).to.be.at.most(bounds.bottom + 0.5)
      }
    })
  })

  it('keeps long tokens inline without widening the page or growing the filter row', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    const condition = '=UninterruptedProductConditionTextThatIsMuchLongerThanTheAvailableWidth123456789'

    cy.viewport(420, 820)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-datatable--compact&viewMode=story`)
    cy.get('input[aria-label="Filter Product"]', { timeout: 20000 }).type(`${condition}{enter}`)

    cy.get('.ui5-data-table').should(($table) => {
      const table = $table[0]
      const document = table.ownerDocument
      const view = document.defaultView!
      const content = table.querySelector('.sapUiTableCnt')!
      const scroll = table.querySelector('.ui5-grid-table-scroll')!
      const fields = [...table.querySelectorAll('.ui5-data-table-filter-field')]
      const input = table.querySelector('input[aria-label="Filter Product"]')!
      const inputFrame = input.closest('.sapMInputBaseContentWrapper')!
      const token = inputFrame.querySelector('.sapMToken')!

      expect(document.documentElement.scrollWidth).to.equal(document.documentElement.clientWidth)
      expect(scroll.scrollWidth).to.be.greaterThan(scroll.clientWidth)
      expect(view.getComputedStyle(scroll).overflowX).to.be.oneOf(['auto', 'scroll'])
      expect(view.getComputedStyle(content).borderInlineEndWidth).to.equal('1px')
      expect(view.getComputedStyle(content, '::after').width).to.equal(`${content.clientWidth}px`)
      const selectorHeader = table.querySelector('.ui5-grid-table-row-header-cell')!
      const filterRow = table.querySelector('.ui5-grid-table-header-extra-row')!
      const divider = view.getComputedStyle(content, '::after')
      expect(view.getComputedStyle(selectorHeader, '::after').content).to.equal('none')
      expect(divider.height).to.equal('1px')
      expect(content.getBoundingClientRect().top + Number.parseFloat(divider.top)).to.be.closeTo(filterRow.getBoundingClientRect().bottom, 0.5)

      const top = fields[0].getBoundingClientRect().top
      for (const field of fields)
        expect(field.getBoundingClientRect().top).to.be.closeTo(top, 0.5)

      const emptyInputFrame = fields[0].querySelector('.sapMInputBaseContentWrapper')!
      expect(token.textContent).to.equal(condition)
      expect(input.getBoundingClientRect().width).to.be.greaterThan(0)
      expect(inputFrame.getBoundingClientRect().height).to.equal(emptyInputFrame.getBoundingClientRect().height)
    })

    cy.get('.sapMMultiInputHasTokens .sapMTokenIcon').click()
    cy.get('.ui5-data-table .sapMMultiInputHasTokens').should('not.exist')
    cy.get('.ui5-data-table').should(($table) => {
      const selectorCells = $table[0].querySelectorAll('.sapUiTableRowSelectionCell')
      const dataCells = $table[0].querySelectorAll('tbody .sapUiTableContentRow > .sapUiTableDataCell:first-child')
      expect(selectorCells.length).to.be.greaterThan(0)
      expect(selectorCells.length).to.equal(dataCells.length)
      selectorCells.forEach((cell, index) => {
        expect(cell.getBoundingClientRect().bottom).to.be.closeTo(dataCells[index].getBoundingClientRect().bottom, 0.5)
      })
    })
    cy.get('.ui5-grid-table-scroll').scrollTo('right')
    cy.get('input[aria-label="Filter Release Date"]').should('be.visible')
  })
})
