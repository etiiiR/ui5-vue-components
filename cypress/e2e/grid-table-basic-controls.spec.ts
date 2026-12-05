describe('sap.ui.table Basic Storybook sample controls', () => {
  beforeEach(() => {
    cy.visit('http://localhost:6006/iframe.html?id=sap-ui-table-table--basic&viewMode=story')
    cy.get('.sapUiTableContentRow:not(.sapUiTableEmptyRow)', { timeout: 60000 }).should('have.length.greaterThan', 0)
  })

  it('keeps the SAP scrollbar corner border aligned with the table edge', () => {
    cy.get('.ui5-grid-table-scroll').then(($scroll) => {
      const scroll = $scroll[0]
      const scrollbar = scroll.ownerDocument.querySelector<HTMLElement>('.sapUiTableVSbContainer')!
      const scrollStyle = getComputedStyle(scroll)
      expect(scrollStyle.boxShadow).to.contain('inset')
      expect(scroll.clientWidth).to.equal(scroll.getBoundingClientRect().width)
      expect(scroll.getBoundingClientRect().right).to.equal(scrollbar.getBoundingClientRect().left)
    })
  })

  it('uses Tab to leave the table and ArrowDown to move between row selectors', () => {
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]').focus()
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.document().its('activeElement').should(($activeElement) => {
      expect($activeElement.closest('.sapUiTable'), 'Tab moves focus beyond the table').to.equal(null)
    })

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]').focus()
    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.document().its('activeElement').should('have.attr', 'data-ui5-row-index', '1')
    cy.document().its('activeElement').should('have.class', 'sapUiTableRowSelectionCell')
  })

  it('returns focus to the last action-mode cell before Tab leaves the table', () => {
    cy.get('.sapUiTable[role="grid"]').then(($table) => {
      const table = $table[0] as HTMLElement & { __vueParentComponent?: { exposed?: Record<string, any> } }
      const api = table.__vueParentComponent?.exposed
      const rowCount = Number(api?.getBinding?.()?.getLength?.())
      const visibleRowCount = Number(api?.getVisibleRowCount?.())
      expect(rowCount).to.be.greaterThan(0)
      api?.setFirstVisibleRow?.(Math.max(0, rowCount - visibleRowCount))
    })

    cy.get('.sapUiTableDataCell[data-ui5-row-index]').last().then(($cell) => {
      const cell = $cell[0]
      const interactiveElements = cell.querySelectorAll<HTMLElement>('input, select, textarea, button, a[href], [tabindex="0"]')
      const lastInteractiveElement = interactiveElements.item(interactiveElements.length - 1)
      expect(lastInteractiveElement, 'last visible cell has an interactive control').not.to.equal(null)
      lastInteractiveElement!.focus()

      cy.press(Cypress.Keyboard.Keys.TAB)
      cy.document().its('activeElement').should(($activeElement) => {
        expect($activeElement.closest('.sapUiTableDataCell'), 'action mode returns focus to the owning cell').to.equal(cell)
      })

      cy.press(Cypress.Keyboard.Keys.TAB)
      cy.document().its('activeElement').should(($activeElement) => {
        expect($activeElement.closest('.sapUiTable'), 'the following Tab leaves the table').to.equal(null)
      })
    })
  })

  function columnIndex(label: string, occurrence = 0) {
    return cy.get('thead .sapUiTableHeaderDataCell').then(($headers) => {
      const matchingHeaders = [...$headers].filter(header => header.textContent?.trim() === label)
      const index = matchingHeaders[occurrence]?.getAttribute('data-ui5-column-index')
      expect(index, `${label} header column index`).to.be.a('string')
      return index
    })
  }

  it('keeps the Heavy Weight checkbox inside its grid cell', () => {
    columnIndex('Heavy Weight').then((index) => {
      cy.get(`.sapUiTableContentRow:not(.sapUiTableEmptyRow) td[data-ui5-column-index="${index}"]`).first().as('heavyCell')
      cy.get('@heavyCell').find('.sapMCbBg').should('be.visible').then(($checkbox) => {
        cy.get('@heavyCell').then(($cell) => {
          const checkbox = $checkbox[0].getBoundingClientRect()
          const cell = $cell[0].getBoundingClientRect()
          expect(checkbox.left).to.be.at.least(cell.left - 1)
          expect(checkbox.right).to.be.at.most(cell.right + 1)
          expect(checkbox.top).to.be.at.least(cell.top - 1)
          expect(checkbox.bottom).to.be.at.most(cell.bottom + 1)
        })
      })
    })
  })

  it('keeps the Heavy Weight checkbox left aligned and uses SAP styling for select all', () => {
    columnIndex('Heavy Weight').then((index) => {
      cy.get(`.sapUiTableContentRow:not(.sapUiTableEmptyRow) td[data-ui5-column-index="${index}"]`).first().then(($cell) => {
        const cell = $cell[0]
        const checkbox = cell.querySelector<HTMLElement>('.sapMCbBg')!
        const cellRect = cell.getBoundingClientRect()
        const checkboxRect = checkbox.getBoundingClientRect()
        expect(checkboxRect.left).to.be.lessThan(cellRect.left + cellRect.width / 2)
      })
    })

    cy.get('.ui5-grid-table-scroll').then(($scroll) => {
      const document = $scroll[0].ownerDocument
      const headerCheckbox = document.querySelector<HTMLElement>('.sapUiTableHeaderSelector > .sapUiTableCheckBox')!
      const rowCheckbox = document.querySelector<HTMLElement>('.sapUiTableRowSelectionCell')!
      const headerRadius = getComputedStyle(headerCheckbox, '::after').borderRadius
      const rowRadius = getComputedStyle(rowCheckbox, '::after').borderRadius
      expect(headerRadius).to.equal(rowRadius)
      expect(headerRadius).not.to.equal('0px')
    })
  })

  it('renders Details with SAP transparent button classes', () => {
    columnIndex('Details').then((index) => {
      cy.get(`td[data-ui5-column-index="${index}"] > .sapUiTableCellInner > .sapMBtn`).first().then(($button) => {
        expect($button[0].tagName).to.equal('BUTTON')
        expect($button.find('.sapMBtnInner').hasClass('sapMBtnTransparent')).to.equal(true)
        expect(getComputedStyle($button.find('.sapMBtnInner')[0]).backgroundColor).to.equal('rgba(0, 0, 0, 0)')
      })
    })
  })

  it('focuses a header cell on click and shows the SAP focus frame', () => {
    columnIndex('Product Name').then((index) => {
      cy.get(`th.sapUiTableHeaderDataCell[data-ui5-column-index="${index}"]`).click().then(($header) => {
        const header = $header[0]
        expect(header.ownerDocument.activeElement).to.equal(header)
        const focusFrame = getComputedStyle(header, '::before')
        expect(focusFrame.outlineStyle).to.equal('solid')
        expect(focusFrame.outlineWidth).to.equal('2px')
      })
    })
  })

  it('saves and restores focus with the OpenUI5 table focus-info shape', () => {
    cy.get('#basic-products-table').then(($table) => {
      const table = $table[0] as HTMLElement & { __vueParentComponent?: { exposed?: Record<string, any> } }
      const api = table.__vueParentComponent?.exposed
      expect(api?.getId?.()).to.equal(table.id)

      const header = table.querySelector<HTMLElement>('.sapUiTableHeaderDataCell')!
      header.focus()
      const tableFocusInfo = api?.getFocusInfo?.()
      expect(tableFocusInfo).to.deep.equal({ id: table.id })
      api?.applyFocusInfo?.(tableFocusInfo)
      expect(table.ownerDocument.activeElement).to.equal(header)

      const input = table.querySelector<HTMLInputElement>('.sapUiTableDataCell input')!
      input.focus()
      const inputFocusInfo = api?.getFocusInfo?.()
      expect(inputFocusInfo).to.deep.equal({ customId: input.id })
      header.focus()
      api?.applyFocusInfo?.(inputFocusInfo)
      expect(table.ownerDocument.activeElement).to.equal(input)
    })
  })

  it('fits the Basic sample controls in both Cozy and Compact rows', () => {
    columnIndex('Product Id').then((index) => {
      cy.document().then((document) => {
        document.documentElement.classList.remove('sapUiSizeCompact')
        document.body.classList.remove('sapUiSizeCompact')
      })

      cy.get('.sapUiTableContentRow:not(.sapUiTableEmptyRow)').first().should(($row) => {
        expect(Math.round($row[0].getBoundingClientRect().height)).to.equal(49)
      })

      cy.document().then((document) => {
        document.documentElement.classList.add('sapUiSizeCompact')
        document.body.classList.add('sapUiSizeCompact')
      })

      cy.get(`.sapUiTableContentRow:not(.sapUiTableEmptyRow) td[data-ui5-column-index="${index}"] .sapMInputBase`).first().should(($input) => {
        const inputElement = $input[0]
        const rowElement = inputElement.closest<HTMLElement>('.sapUiTableContentRow')!
        const row = rowElement.getBoundingClientRect()
        const input = inputElement.getBoundingClientRect()
        expect(Math.round(row.height)).to.equal(33)
        expect(input.top).to.be.at.least(row.top)
        expect(input.bottom).to.be.at.most(row.bottom)
      })
    })
  })

  it('centers the Supplier ComboBox arrow in its control', () => {
    columnIndex('Supplier').then((index) => {
      cy.get(`.sapUiTableContentRow:not(.sapUiTableEmptyRow) td[data-ui5-column-index="${index}"] .sapMComboBox`).first().then(($comboBox) => {
        const comboBox = $comboBox[0]
        const arrow = comboBox.querySelector<HTMLElement>('.sapMComboBoxBaseArrow')
        expect(arrow, 'ComboBox arrow').to.not.equal(null)
        const selectRect = comboBox.getBoundingClientRect()
        const arrowRect = arrow!.getBoundingClientRect()
        expect(Math.abs((arrowRect.top + arrowRect.height / 2) - (selectRect.top + selectRect.height / 2))).to.be.lessThan(1)
        expect(getComputedStyle(arrow!).display).to.equal('inline-block')
      })
    })
  })

  it('reports SAP row count from the larger data total and RowMode capacity', () => {
    cy.get('.sapUiTable[role="grid"]').should(($table) => {
      const table = $table[0] as HTMLElement & { __vueParentComponent?: { exposed?: Record<string, any> } }
      const api = table.__vueParentComponent?.exposed
      const bindingLength = api?.getBinding?.()?.getLength?.()
      const visibleRowCount = api?.getVisibleRowCount?.()
      const headerRowCount = table.querySelectorAll('.sapUiTableColHdrTr').length
      const expected = headerRowCount + Math.max(Number(bindingLength) || 0, Number(visibleRowCount) || 0)
      expect(table.getAttribute('aria-rowcount')).to.equal(String(expected))
    })
  })

  it('announces the selection mode and removes the description when selection is disabled', () => {
    const descriptionId = 'basic-products-table-ariaselection'
    cy.get('.sapUiTable[role="grid"]').should(($table) => {
      expect($table[0].getAttribute('aria-describedby')).to.equal(descriptionId)
      const description = $table[0].ownerDocument.getElementById(descriptionId)
      expect(description?.textContent).to.equal('Multi Selection Table')
      expect(description?.getAttribute('aria-hidden')).to.equal('true')
      expect(description?.classList.contains('sapUiInvisibleText')).to.equal(true)
    })

    cy.get('.sapUiTable').then(($table) => {
      const api = ($table[0] as HTMLElement & { __vueParentComponent?: { exposed?: Record<string, any> } }).__vueParentComponent?.exposed
      api?.setSelectionMode?.('Single')
    })
    cy.get(`#${descriptionId}`).should('have.text', 'Single Selection Table')

    cy.get('.sapUiTable').then(($table) => {
      const api = ($table[0] as HTMLElement & { __vueParentComponent?: { exposed?: Record<string, any> } }).__vueParentComponent?.exposed
      api?.setSelectionMode?.('None')
    })
    cy.get('.sapUiTable[role="grid"]').should('not.have.attr', 'aria-describedby')
    cy.get(`#${descriptionId}`).should('not.exist')
  })

  it('exposes the overlay as a labelled region and hides the covered Basic table', () => {
    const tableId = 'basic-products-table'
    cy.get(`#${tableId}`).then(($table) => {
      const table = $table[0] as HTMLElement & { __vueParentComponent?: { exposed?: Record<string, any> } }
      table.__vueParentComponent?.exposed?.setShowOverlay?.(true)
    })

    cy.get(`#${tableId}-overlay`).should(($overlay) => {
      expect($overlay).to.have.attr('role', 'region')
      expect($overlay).to.have.attr('tabindex', '0')
      expect($overlay.attr('aria-labelledby')).to.equal(`${tableId}-ariainvalid`)
      expect($overlay[0].ownerDocument.getElementById(`${tableId}-ariainvalid`)?.textContent).to.equal('Invalid Table')
    })
    cy.get(`#${tableId} .sapUiTableBefore, #${tableId} .ui5-grid-table-scroll`).should('have.attr', 'aria-hidden', 'true')
    cy.get(`#${tableId} .sapUiTableBefore, #${tableId} .ui5-grid-table-scroll`).should('have.attr', 'data-sap-ui-table-acc-covered', 'overlay')

    cy.get(`#${tableId}`).should(($table) => {
      const table = $table[0]
      for (const selector of ['.sapUiTableBefore', '.sapUiTableCnt', '.sapUiTableFtr', '.sapUiTableOuterBefore', '.sapUiTableOuterAfter']) {
        const child = table.querySelector<HTMLElement>(selector)
        if (!child)
          continue
        const overlay = getComputedStyle(child, '::after')
        expect(overlay.position, `${selector} overlay position`).to.equal('absolute')
        expect(overlay.zIndex, `${selector} overlay z-index`).to.equal('11')
        expect(overlay.top, `${selector} overlay top`).to.equal('-2px')
        expect(overlay.bottom, `${selector} overlay bottom`).to.equal('-2px')
        expect(overlay.backgroundColor, `${selector} overlay background`).to.not.equal('rgba(0, 0, 0, 0)')
        expect(overlay.content, `${selector} overlay pseudo element`).to.equal('""')
      }
      expect(getComputedStyle(table.querySelector('.ui5-grid-table-scroll')!).pointerEvents).to.equal('none')
      const overlayArea = table.querySelector<HTMLElement>('.sapUiTableOverlayArea')!
      expect(getComputedStyle(overlayArea).display).to.equal('block')
      expect(getComputedStyle(overlayArea).zIndex).to.equal('12')
    })

    cy.get(`#${tableId}-overlay`).focus().trigger('keydown', { key: 'Tab' })
    cy.get(`#${tableId} .sapUiTableOuterAfter`).should(($sentinel) => {
      expect($sentinel[0].ownerDocument.activeElement).to.equal($sentinel[0])
    })
    cy.get(`#${tableId}-overlay`).focus().trigger('keydown', { key: 'Tab', shiftKey: true })
    cy.get(`#${tableId} .sapUiTableOuterBefore`).should(($sentinel) => {
      expect($sentinel[0].ownerDocument.activeElement).to.equal($sentinel[0])
    })

    cy.get(`#${tableId}`).then(($table) => {
      const table = $table[0] as HTMLElement & { __vueParentComponent?: { exposed?: Record<string, any> } }
      table.__vueParentComponent?.exposed?.setShowOverlay?.(false)
    })
    cy.get(`#${tableId} .sapUiTableBefore, #${tableId} .ui5-grid-table-scroll`).should('not.have.attr', 'aria-hidden')
  })

  it('renders the Status icon with the official SAP Icon font and glyph', () => {
    columnIndex('Status', 1).then((index) => {
      cy.get(`.sapUiTableContentRow:not(.sapUiTableEmptyRow) td[data-ui5-column-index="${index}"] .sapUiIcon`).first().should('exist').then(($icon) => {
        const icon = $icon[0]
        expect(icon.getAttribute('data-sap-ui-icon-content')).to.be.oneOf(['\uE05B', '\uE03E'])
        expect(getComputedStyle(icon).fontFamily).to.contain('SAP-icons')
        expect(Number.parseFloat(getComputedStyle(icon).fontSize)).to.be.at.least(14)
      })
    })
  })

  it('loads the pinned Horizon fonts for extended glyphs', () => {
    cy.document().then(async (document) => {
      const requests = [
        ['400 14px "72full"', '漢字'],
        ['700 14px "72-Boldfull"', '漢字'],
        ['400 14px "72-SemiboldDuplexfull"', '漢字'],
      ] as const

      for (const [font, text] of requests) {
        const loadedFaces = await document.fonts.load(font, text)
        expect(loadedFaces, font).to.have.length.greaterThan(0)
        expect(loadedFaces.every(face => face.status === 'loaded'), font).to.equal(true)
      }
    })
  })
})
