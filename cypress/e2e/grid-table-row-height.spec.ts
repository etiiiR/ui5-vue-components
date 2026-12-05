describe('sap.ui.table fixed row height', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
  const computedStyle = (element: Element) => element.ownerDocument.defaultView!.getComputedStyle(element)

  it('matches SAP header typography, fill width, and fixed-row separators', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--fixed-rows&viewMode=story`)

    cy.get('.sapUiTableCtrl .sapUiTableHeaderRow', { timeout: 60000 }).should('be.visible').then(($header) => {
      const header = $header[0]
      const headerCell = header.querySelector<HTMLElement>('.sapUiTableHeaderDataCell')!
      const dummyCell = header.querySelector<HTMLElement>('.sapUiTableCellDummy')!

      expect(computedStyle(headerCell).fontWeight).to.equal('400')
      expect(dummyCell.getBoundingClientRect().width).to.be.greaterThan(0)
      expect(computedStyle(dummyCell).borderBottomColor).to.equal(computedStyle(headerCell).borderBottomColor)
    })

    cy.get('.sapUiTableRowLastFixedTop').should('be.visible').then(($row) => {
      const cells = [...$row[0].querySelectorAll<HTMLElement>('.sapUiTableCell')]
      const cellInner = $row[0].querySelector<HTMLElement>('.sapUiTableDataCell > .sapUiTableCellInner')!
      expect(cells.length).to.be.greaterThan(0)
      expect(cells.every(cell => computedStyle(cell).borderBottomColor === 'rgb(152, 152, 152)')).to.equal(true)
      expect($row[0].getBoundingClientRect().height).to.be.closeTo(33, 1)
      expect(computedStyle(cellInner).top).to.equal('0.5px')
    })

    cy.get('.sapUiTableRowLastScrollable').should('be.visible').then(($row) => {
      const cells = [...$row[0].querySelectorAll<HTMLElement>('.sapUiTableCell')]
      expect(cells.every(cell => computedStyle(cell).borderBottomColor === 'rgb(152, 152, 152)')).to.equal(true)
    })

    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic-cozy&viewMode=story`)
    cy.get('.sapUiTable.sapUiTableEditable .sapUiTableDataCell > .sapUiTableCellInner')
      .first()
      .should('have.css', 'top', '2px')
  })

  it('keeps long product names within the configured row height', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)

    cy.get('.sapUiTableCtrl .sapUiTableContentRow').should('have.length.at.least', 2)
    cy.get('.sapUiTableDataCell > .sapUiTableCellInner').first().should('have.css', 'display', 'flex').and('have.css', 'position', 'absolute').and('have.css', 'height', '31px').and('have.css', 'overflow', 'hidden').and('have.css', 'contain', 'size')
    cy.get('.sapUiTableCtrl .sapUiTableContentRow').then(($rows) => {
      const heights = [...$rows].map(row => row.getBoundingClientRect().height)
      expect(new Set(heights).size).to.equal(1)
      expect(heights[0]).to.be.closeTo(33, 1)
      for (const row of $rows) {
        const cellInner = row.querySelector('.sapUiTableDataCell > .sapUiTableCellInner')!
        expect(computedStyle(cellInner).height).to.equal('31px')
        expect(computedStyle(cellInner).contain).to.equal('size')
      }
    })

    cy.contains('.sapMText', 'Notebook Professional 17')
      .should('have.css', 'white-space', 'nowrap')
  })

  it('adds the SAP row frame to RowMode rowContentHeight', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--row-content-height&viewMode=story`)

    cy.get('.sapUiTable').should('have.css', '--ui5-vue-table-row-height', '31px')
    cy.get('.sapUiTableContentRow').should('have.length', 4).each(($row) => {
      expect($row[0].getBoundingClientRect().height).to.be.closeTo(31, 1)
      const cellContent = $row[0].querySelector('.sapUiTableDataCell > .sapUiTableCellInner')!
      expect(computedStyle(cellContent).height).to.equal('29px')
      expect(computedStyle(cellContent).maxHeight).to.equal('29px')
    })
  })

  it('fits Auto row mode after measuring extension and footer heights', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--auto-rows-fit-container&viewMode=story`)

    cy.get('.sapUiTable').should('have.length', 1).should(($table) => {
      const table = $table[0] as HTMLElement
      const rowViewport = table.querySelector<HTMLElement>('.ui5-grid-table-scroll')!
      const style = computedStyle(table)
      const borderHeight = Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderBottomWidth)
      const paddingHeight = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom)
      const availableHeight = table.getBoundingClientRect().height - borderHeight - paddingHeight
      const chromeHeight = [...table.children]
        .filter(child => !child.classList.contains('sapUiTableCnt'))
        .reduce((height, child) => height + (child as HTMLElement).offsetHeight, 0)
      const headerHeight = table.querySelector<HTMLElement>('.sapUiTableHeaderRow')?.getBoundingClientRect().height ?? 0
      const scrollbarHeight = rowViewport.scrollWidth > rowViewport.clientWidth
        ? rowViewport.offsetHeight - rowViewport.clientHeight
        : 16
      const expectedRows = Math.max(1, Math.floor((availableHeight - chromeHeight - headerHeight - scrollbarHeight) / 33))
      const actualRows = Number.parseInt(style.getPropertyValue('--ui5-vue-table-visible-rows'), 10)

      expect(table.getBoundingClientRect().height).to.be.closeTo(480, 1)
      expect(expectedRows).to.be.greaterThan(1)
      expect(actualRows).to.equal(expectedRows)
      expect(table.querySelectorAll('.sapUiTableContentRow:not(.sapUiTableRowHidden)')).to.have.length(expectedRows)
    })
  })

  it('recalculates Auto row count when the table height changes', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--auto-rows-fit-container&viewMode=story`)

    let initialRows = 0
    cy.get('.sapUiTable', { timeout: 60000 }).should(($table) => {
      initialRows = Number.parseInt(computedStyle($table[0]).getPropertyValue('--ui5-vue-table-visible-rows'), 10)
      expect(initialRows).to.be.greaterThan(1)
    })

    cy.get('.ui5-grid-table-auto-rows-host').invoke('css', 'height', '360px')
    cy.get('.sapUiTable').should(($table) => {
      const table = $table[0]
      const visibleRows = Number.parseInt(computedStyle(table).getPropertyValue('--ui5-vue-table-visible-rows'), 10)
      expect(visibleRows).to.be.greaterThan(0)
      expect(visibleRows).to.be.lessThan(initialRows)
      expect(table.querySelectorAll('.sapUiTableContentRow:not(.sapUiTableRowHidden)')).to.have.length(visibleRows)
      expect(table.getBoundingClientRect().height).to.be.closeTo(360, 1)
    })
  })

  it('announces Interactive row count changes through a persistent status region', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--interactive-rows&viewMode=story`)

    cy.get('.sapUiTableHeightResizerAnnouncement')
      .should('have.attr', 'role', 'status')
      .and('have.attr', 'aria-live', 'polite')
      .and('have.text', '')
    cy.get('.sapUiTableHeightResizer').trigger('keydown', { key: 'ArrowDown' })
    cy.get('.sapUiTableHeightResizerAnnouncement').should('have.text', '11 rows shown')
  })

  it('derives the unbounded Interactive maximum from the viewport and row container', () => {
    cy.viewport(756, 600)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--interactive-rows&viewMode=story`)

    cy.get('.sapUiTableHeightResizer', { timeout: 60000 }).should('be.visible')
    cy.get('.sapUiTable').then(($table) => {
      const table = $table[0] as HTMLElement & { __vueParentComponent?: { exposed?: { setRowMode?: (mode: object) => unknown } } }
      table.__vueParentComponent?.exposed?.setRowMode?.({ type: 'Interactive', rowCount: 10, minRowCount: 5, maxRowCount: -1 })
    })

    const expectedMaximum = () => cy.get('.sapUiTable').then(($table) => {
      const table = $table[0] as HTMLElement
      const rowContainer = table.querySelector<HTMLElement>('.ui5-grid-table-scroll')!
      const rowHeight = Number.parseFloat(computedStyle(table).getPropertyValue('--ui5-vue-table-row-height'))
      const headerHeight = Number.parseFloat(computedStyle(table).getPropertyValue('--ui5-vue-table-header-area-height'))
      const rowContainerHeight = rowContainer.getBoundingClientRect().height - headerHeight - 17
      return Math.max(5, Math.floor((table.ownerDocument.defaultView!.innerHeight - table.getBoundingClientRect().height + rowContainerHeight) / rowHeight))
    })

    expectedMaximum().then((expected) => {
      cy.get('.sapUiTableHeightResizer').should('have.attr', 'aria-valuemax', String(expected))
    })

    cy.viewport(756, 800)
    cy.window().its('innerHeight').should('equal', 800)
    expectedMaximum().then((expected) => {
      cy.get('.sapUiTableHeightResizer').should('have.attr', 'aria-valuemax', String(expected))
    })
  })

  it('keeps the deprecated Interactive mode resizer and visibleRowCount in sync', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--legacy-interactive-rows&viewMode=story`)

    cy.get('.sapUiTableHeightResizer')
      .should('be.visible')
      .and('have.attr', 'aria-valuemin', '5')
      .and('have.attr', 'aria-valuenow', '7')
      .trigger('keydown', { key: 'ArrowDown' })
      .should('have.attr', 'aria-valuenow', '8')
    cy.get('.sapUiTable').should('have.css', '--ui5-vue-table-visible-rows', '8')
  })

  it('localizes the Interactive row resizer from the document language', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--interactive-rows&viewMode=story`)
    cy.get('.sapUiTableHeightResizer').should('have.attr', 'title', 'Resize Table Height')
    cy.document().then((document) => {
      document.documentElement.lang = 'de'
    })
    cy.get('.sapUiTableHeightResizer').should('have.attr', 'title', 'Höhe der Tabelle ändern')
    cy.get('.sapUiTableHeightResizer').trigger('contextmenu')
    cy.get('[role="menu"]').should('contain.text', 'Eine Zeile nach oben verschieben').and('contain.text', 'Pfeil nach oben')
    cy.get('.sapUiTableHeightResizer').trigger('keydown', { key: 'ArrowDown' })
    cy.get('.sapUiTableHeightResizerAnnouncement').should('have.text', 'Es werden 11 Zeilen angezeigt.')
  })

  it('matches SAP decoration directions while the Interactive resizer is active', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--interactive-rows&viewMode=story`)

    cy.get('.sapUiTableHeightResizer', { timeout: 60000 }).should('be.visible').then(($resizer) => {
      const resizer = $resizer[0]
      const before = resizer.querySelector<HTMLElement>('.sapUiTableHeightResizerDecorationBefore')!
      const after = resizer.querySelector<HTMLElement>('.sapUiTableHeightResizerDecorationAfter')!

      expect(computedStyle(before).backgroundImage).to.contain('linear-gradient(to left')
      expect(computedStyle(after).backgroundImage).to.contain('linear-gradient(to right')
    })

    cy.get('.sapUiTableHeightResizer').trigger('pointerdown', { button: 0, pointerId: 1, clientY: 10 })
    cy.get('.sapUiTableHeightResizer').should('have.class', 'sapUiTableHeightResizerActive').then(($resizer) => {
      const before = $resizer[0].querySelector<HTMLElement>('.sapUiTableHeightResizerDecorationBefore')!
      const after = $resizer[0].querySelector<HTMLElement>('.sapUiTableHeightResizerDecorationAfter')!

      expect(computedStyle(before).backgroundImage).to.contain('linear-gradient(to left')
      expect(computedStyle(after).backgroundImage).to.contain('linear-gradient(to right')
    })
  })

  it('keeps wrapped-length names on one line after scrolling to those rows', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)

    cy.get('.sapUiTableVSb', { timeout: 60000 }).should('have.length', 1).then(($scrollbar) => {
      const scrollbar = $scrollbar[0] as HTMLElement
      scrollbar.scrollTop = 60 * 33
      scrollbar.dispatchEvent(new Event('scroll', { bubbles: true }))
    })

    cy.contains('.sapUiTableCtrl .sapMText', 'Wireless DSL Router / Repeater and Print Server')
      .should('have.css', 'white-space', 'nowrap')
    cy.contains('.sapUiTableCtrl .sapMText', 'Cordless Bluetooth Keyboard, english international')
      .should('have.css', 'white-space', 'nowrap')
    cy.get('.sapUiTableCtrl .sapUiTableContentRow').each(($row) => {
      expect($row[0].getBoundingClientRect().height).to.be.closeTo(33, 1)
      const cellInner = computedStyle($row[0].querySelector('.sapUiTableDataCell > .sapUiTableCellInner')!)
      expect(cellInner.display).to.equal('flex')
      expect(cellInner.height).to.equal('31px')
      expect(cellInner.maxHeight).to.equal('31px')
      expect(cellInner.contain).to.equal('size')
    })
  })

  it('keeps SAP Basic sample text on one line in the local Vue page', () => {
    cy.viewport(1280, 720)
    cy.visit('http://127.0.0.1:3333/table-basic')

    cy.get('#app', { timeout: 60000 }).should('have.attr', 'data-v-app')
    cy.get('.sapUiTableVSb', { timeout: 60000 }).should('have.length', 1).then(($scrollbar) => {
      const scrollbar = $scrollbar[0] as HTMLElement
      scrollbar.scrollTop = 60 * 33
      scrollbar.dispatchEvent(new Event('scroll', { bubbles: true }))
    })

    cy.contains('.sapUiTableCtrl .sapMText', 'Wireless DSL Router / Repeater and Print Server')
      .should('be.visible')
      .then(($text) => {
        const text = $text[0] as HTMLElement
        const style = computedStyle(text)
        const lineHeight = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.2
        const row = text.closest('.sapUiTableContentRow')!

        expect(style.whiteSpace).to.equal('nowrap')
        expect(style.textOverflow).to.equal('ellipsis')
        expect(text.getBoundingClientRect().height).to.be.at.most(lineHeight + 1)
        expect(row.getBoundingClientRect().height).to.be.closeTo(33, 1)
      })

    cy.get('.sapUiTableCtrl .sapUiTableContentRow').each(($row) => {
      expect($row[0].getBoundingClientRect().height).to.be.closeTo(33, 1)
    })
  })

  it('keeps slotted text on one line inside the fixed SAP row height', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--wrapped-cell-content&viewMode=story`)

    cy.contains('.sapUiTableDataCell span', 'Wireless DSL Router / Repeater and Print Server').then(($text) => {
      const text = $text[0]
      const row = text.closest('.sapUiTableContentRow')!
      const rowHeight = row.getBoundingClientRect().height
      const content = text.closest('.sapUiTableDataCell')!.querySelector('.sapUiTableCellInner')!
      const slottedContent = content.firstElementChild as HTMLElement
      expect(computedStyle(text).whiteSpace).to.equal('nowrap')
      expect(rowHeight).to.be.closeTo(33, 1)
      expect(text.getBoundingClientRect().height).to.be.at.most(rowHeight - 1)
      expect(slottedContent.scrollWidth).to.be.greaterThan(slottedContent.clientWidth)
      expect(computedStyle(content).height).to.equal(`${rowHeight - 2}px`)
      expect(computedStyle(content).overflow).to.equal('hidden')
    })

    cy.get('.sapUiTableContentRow').each(($row) => {
      expect($row[0].getBoundingClientRect().height).to.be.closeTo(33, 1)
    })
  })
})
