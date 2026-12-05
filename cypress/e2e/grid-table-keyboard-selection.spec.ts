function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

function visitTableStory(storyId: string, options?: Partial<Cypress.VisitOptions>) {
  cy.visit(`${storybookUrl()}/iframe.html?id=${storyId}&viewMode=story`, options)
  cy.get('.sapUiTable', { timeout: 60000 }).should('exist')
}

describe('sap.ui.table keyboard row selection', () => {
  it('uses browser Tab navigation between controls in action mode without focusing row selectors', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
      .filter(':visible')
      .first()
      .then(($cell) => {
        const cell = $cell[0] as HTMLElement
        cell.focus()
        cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }))
      })
    cy.focused().should('have.prop', 'tagName', 'INPUT')
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapMComboBox input[aria-label="Supplier"]')
      .filter(':visible')
      .first()
      .should(($input) => {
        expect($input[0].ownerDocument.activeElement).to.equal($input[0])
        expect($input[0].closest('.sapUiTableRowSelectionCell')).to.equal(null)
      })
  })

  it('includes the row selector before cell controls in the action-mode Tab order', () => {
    visitTableStory('sap-ui-table-table--basic')

    const cellSelector = '.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]'
    const productIdInput = `${cellSelector} input[aria-label="Product Id"]`
    const rowSelector = '.sapUiTableRowSelectionCell[data-ui5-row-index="0"]'

    cy.get(cellSelector).then(($cell) => {
      const cell = $cell[0] as HTMLElement
      cell.focus()
      cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }))
    })
    cy.get(productIdInput).should(($input) => {
      expect($input[0].ownerDocument.activeElement, 'F2 enters the cell control').to.equal($input[0])
    })

    cy.get(productIdInput).then(($input) => {
      $input[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    })
    cy.get(rowSelector).should(($selector) => {
      expect($selector[0].ownerDocument.activeElement, 'Shift+Tab reaches the row selector before the controls').to.equal($selector[0])
    })

    cy.get(rowSelector).then(($selector) => {
      $selector[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    })
    cy.get(productIdInput).should(($input) => {
      expect($input[0].ownerDocument.activeElement, 'Tab advances from the row selector to the first cell control').to.equal($input[0])
    })
  })

  it('leaves the row-selector navigation stop with Tab and moves between selectors with arrows', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      .focus()
      .should('have.attr', 'tabindex', '0')
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.document().then((document) => {
      const activeElement = document.activeElement
      expect(activeElement, 'Tab moves away from the row selector').not.to.equal(
        document.querySelector('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]'),
      )
      expect(activeElement, 'Tab does not move to the next row selector').not.to.equal(
        document.querySelector('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]'),
      )
    })

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      .focus()
      .should('have.attr', 'tabindex', '0')
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]')
      .should('have.attr', 'tabindex', '-1')

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      .focus()
      .then(($selector) => {
        $selector[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
      })

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]')
      .should('have.attr', 'tabindex', '0')
      .should(($selector) => {
        expect($selector[0].ownerDocument.activeElement).to.equal($selector[0])
      })
  })

  it('leaves the table with Tab after a row selector is clicked in navigation mode', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      .click()
      .should(($selector) => {
        expect($selector[0].ownerDocument.activeElement, 'the clicked row selector receives focus').to.equal($selector[0])
      })

    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTable').should(($table) => {
      expect($table[0].contains($table[0].ownerDocument.activeElement), 'Tab moves focus out of the table').to.equal(false)
    })
  })

  it('toggles the focused row selector with Enter and Space', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableContentRow[data-ui5-row-index="0"]')
      .should('have.attr', 'aria-selected', 'false')
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      .focus()
      .trigger('keydown', { key: 'Enter' })
      .trigger('keyup', { key: 'Enter' })
    cy.get('.sapUiTableContentRow[data-ui5-row-index="0"]')
      .should('have.attr', 'aria-selected', 'true')

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      .trigger('keydown', { key: ' ' })
      .trigger('keyup', { key: ' ' })
    cy.get('.sapUiTableContentRow[data-ui5-row-index="0"]')
      .should('have.attr', 'aria-selected', 'false')
  })

  it('enters action mode from a data cell with Enter without selecting its row', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
      .filter(':visible')
      .first()
      .then(($cell) => {
        const cell = $cell[0] as HTMLElement
        cell.focus()
        cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
        cell.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true }))
      })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"] input')
      .should(($input) => {
        expect($input[0].ownerDocument.activeElement).to.equal($input[0])
      })
    cy.get('.sapUiTableContentRow[data-ui5-row-index="0"]')
      .should('have.attr', 'aria-selected', 'false')
  })

  it('moves to the next cell control rather than a later row selector in action mode', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
      .filter(':visible')
      .first()
      .as('inputCell')
    cy.get('@inputCell').find('input').first().as('cellInput')

    cy.get('@inputCell').then(($cell) => {
      const cell = $cell[0] as HTMLElement
      cell.focus()
      cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }))
    })
    cy.get('@cellInput').should('be.focused')
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapMComboBox input[aria-label="Supplier"]')
      .filter(':visible')
      .first()
      .should(($input) => {
        expect($input[0].ownerDocument.activeElement).to.equal($input[0])
        expect($input[0].closest('.sapUiTableRowSelectionCell')).to.equal(null)
      })
  })

  it('tabs through interactive row controls instead of cycling only through row selectors', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"] input')
      .filter(':visible')
      .first()
      .focus()
    cy.press(Cypress.Keyboard.Keys.TAB)

    cy.get('.sapMComboBox input[aria-label="Supplier"]')
      .filter(':visible')
      .first()
      .should(($select) => {
        expect($select[0].ownerDocument.activeElement).to.equal($select[0])
      })
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="6"] a')
      .should(($link) => {
        expect($link[0].ownerDocument.activeElement).to.equal($link[0])
      })
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="7"] button')
      .should(($button) => {
        expect($button[0].ownerDocument.activeElement).to.equal($button[0])
      })
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="8"] [role="checkbox"][aria-label="Heavy Weight"]')
      .should(($checkbox) => {
        expect($checkbox[0].ownerDocument.activeElement).to.equal($checkbox[0])
      })
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="9"] [role="combobox"][aria-label="Main Category"]')
      .should(($select) => {
        expect($select[0].ownerDocument.activeElement).to.equal($select[0])
      })
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="10"] input[aria-label="Additional Categories"]')
      .should(($multiInput) => {
        expect($multiInput[0].ownerDocument.activeElement).to.equal($multiInput[0])
      })
  })

  it('tabs through row selectors and controls without scrolling before the row window ends', () => {
    visitTableStory('sap-ui-table-table--row-selector-action-mode-keyboard-navigation')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"] input').focus()
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="1"]').should(($selector) => {
      expect($selector[0].ownerDocument.activeElement).to.equal($selector[0])
    })
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTableDataCell[data-ui5-row-index="1"] input').should(($input) => {
      expect($input[0].ownerDocument.activeElement).to.equal($input[0])
    })
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="2"]').should(($selector) => {
      expect($selector[0].ownerDocument.activeElement).to.equal($selector[0])
    })
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTableDataCell[data-ui5-row-index="2"] input').should(($input) => {
      expect($input[0].ownerDocument.activeElement).to.equal($input[0])
    })
    cy.get('.sapUiTableContentRow:not(.sapUiTableEmptyRow)').first().should('have.attr', 'data-ui5-row-index', '0')
  })

  it('scrolls the row window and focuses its first row selector at the end of the Action Mode Tab sequence', () => {
    visitTableStory('sap-ui-table-table--row-selector-action-mode-keyboard-navigation')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="2"] input')
      .focus()
      .should(($input) => {
        expect($input[0].ownerDocument.activeElement, 'the last visible row control is focused').to.equal($input[0])
      })
    cy.get('.sapUiTableContentRow:not(.sapUiTableEmptyRow)').first().should('have.attr', 'data-ui5-row-index', '0')

    cy.press(Cypress.Keyboard.Keys.TAB)

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="3"]').should(($selector) => {
      expect($selector[0].ownerDocument.activeElement, 'focus advances to the selector in the newly visible last row').to.equal($selector[0])
    })
    cy.get('.sapUiTableContentRow:not(.sapUiTableEmptyRow)').first().should('have.attr', 'data-ui5-row-index', '1')
  })

  it('does not enter action mode when F2 targets a cell without controls', () => {
    visitTableStory('sap-ui-table-table--row-selector-action-mode-without-controls')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .then(($cell) => {
        const cell = $cell[0] as HTMLElement
        cell.focus()
        const event = new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true })
        cell.dispatchEvent(event)
        expect(event.defaultPrevented, 'F2 is handled by the table').to.equal(true)
        expect(cell.ownerDocument.activeElement, 'F2 keeps focus on the cell when it has no controls').to.equal(cell)
      })

    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTable').should(($table) => {
      expect($table[0].contains($table[0].ownerDocument.activeElement), 'Tab leaves the table because action mode was not entered').to.equal(false)
    })
  })

  it('extends a row selection with Shift+Space and ArrowDown', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      .focus()
      .trigger('keydown', { key: 'Shift', shiftKey: true })
      .trigger('keydown', { key: ' ', shiftKey: true })
      .trigger('keyup', { key: ' ', shiftKey: true })
      .trigger('keydown', { key: 'ArrowDown', shiftKey: true })

    cy.get('.sapUiTableContentRow[data-ui5-row-index="0"]')
      .should('have.attr', 'aria-selected', 'true')
    cy.get('.sapUiTableContentRow[data-ui5-row-index="1"]')
      .should('have.attr', 'aria-selected', 'true')
  })

  it('moves data-cell focus to the same column in the adjacent row', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should('have.attr', 'tabindex', '-1')
      .focus()
      .trigger('keydown', { key: 'ArrowDown' })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="1"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        const activeCell = active?.closest<HTMLElement>('.sapUiTableDataCell')
        expect(activeCell?.dataset.ui5RowIndex).to.equal('1')
        expect(activeCell?.dataset.ui5ColumnIndex).to.equal('0')
      })
  })

  it('reverses horizontal data-cell navigation when the document is RTL', () => {
    visitTableStory('sap-ui-table-table--multi-header', {
      onBeforeLoad(window) {
        window.document.documentElement.dir = 'rtl'
      },
    })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
      .filter(':visible')
      .first()
      .focus()
      .trigger('keydown', { key: 'ArrowRight' })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        const activeCell = active?.closest<HTMLElement>('.sapUiTableDataCell')
        expect(activeCell?.dataset.ui5RowIndex).to.equal('0')
        expect(activeCell?.dataset.ui5ColumnIndex).to.equal('0')
      })
  })

  it('matches SAP Home and End navigation across selectors, headers, and table bounds', () => {
    visitTableStory('sap-ui-table-table--multi-header')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
      .filter(':visible')
      .first()
      .focus()
      .trigger('keydown', { key: 'Home' })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableDataCell')?.dataset.ui5ColumnIndex).to.equal('0')
      })
      .trigger('keydown', { key: 'End' })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="2"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableDataCell')?.dataset.ui5ColumnIndex).to.equal('2')
      })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .focus()
      .trigger('keydown', { key: 'End', ctrlKey: true })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="2"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        const activeCell = active?.closest<HTMLElement>('.sapUiTableDataCell')
        expect(activeCell?.dataset.ui5RowIndex).to.equal('2')
        expect(activeCell?.dataset.ui5ColumnIndex).to.equal('0')
      })
      .trigger('keydown', { key: 'Home', ctrlKey: true })

    cy.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableHeaderDataCell')?.dataset.ui5ColumnIndex).to.equal('0')
      })

    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .focus()
      .trigger('keydown', { key: 'ArrowLeft' })
    cy.get('.ui5-grid-table-select-all')
      .should(($cell) => {
        expect($cell[0].ownerDocument.activeElement).to.equal($cell[0])
      })
      .trigger('keydown', { key: 'ArrowRight' })
    cy.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        expect($cell[0].ownerDocument.activeElement).to.equal($cell[0])
      })
      .trigger('keydown', { key: 'ArrowLeft' })
    cy.get('.ui5-grid-table-select-all')
      .trigger('keydown', { key: 'ArrowDown' })
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        expect($cell[0].ownerDocument.activeElement).to.equal($cell[0])
      })
      .trigger('keydown', { key: 'ArrowUp' })
    cy.get('.ui5-grid-table-select-all')
      .should(($cell) => {
        expect($cell[0].ownerDocument.activeElement).to.equal($cell[0])
      })
      .trigger('keydown', { key: 'ArrowDown' })
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        expect($cell[0].ownerDocument.activeElement).to.equal($cell[0])
      })

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      .filter(':visible')
      .first()
      .focus()
      .trigger('keydown', { key: 'ArrowRight' })
    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        expect($cell[0].ownerDocument.activeElement?.closest<HTMLElement>('.sapUiTableDataCell')?.dataset.ui5ColumnIndex).to.equal('0')
      })
      .trigger('keydown', { key: 'ArrowLeft' })

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableRowSelectionCell')?.dataset.ui5RowIndex).to.equal('0')
      })

    cy.get('.ui5-grid-table-select-all').focus().trigger('keydown', { key: 'End' })
    cy.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableHeaderDataCell')?.dataset.ui5ColumnIndex).to.equal('0')
      })
  })

  it('moves vertically through multi-level headers and into data cells', () => {
    visitTableStory('sap-ui-table-table--multi-header')

    cy.get('.sapUiTableHeaderDataCell[data-ui5-header-row-index="0"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .focus()
      .trigger('keydown', { key: 'ArrowDown' })

    cy.get('.sapUiTableHeaderDataCell[data-ui5-header-row-index="1"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableHeaderDataCell')?.dataset.ui5HeaderRowIndex).to.equal('1')
      })
      .trigger('keydown', { key: 'ArrowDown' })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        const activeCell = active?.closest<HTMLElement>('.sapUiTableDataCell')
        expect(activeCell?.dataset.ui5RowIndex).to.equal('0')
        expect(activeCell?.dataset.ui5ColumnIndex).to.equal('0')
      })
      .trigger('keydown', { key: 'ArrowUp' })

    cy.get('.sapUiTableHeaderDataCell[data-ui5-header-row-index="1"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableHeaderDataCell')?.dataset.ui5HeaderRowIndex).to.equal('1')
      })
  })

  it('pages through virtual rows and returns to the header', () => {
    visitTableStory('sap-ui-table-table--scroll-handle')

    cy.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .focus()
      .trigger('keydown', { key: 'PageDown' })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .trigger('keydown', { key: 'PageDown' })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="5"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        const activeCell = active?.closest<HTMLElement>('.sapUiTableDataCell')
        expect(activeCell?.dataset.ui5RowIndex).to.equal('5')
        expect(activeCell?.dataset.ui5ColumnIndex).to.equal('0')
      })
      .trigger('keydown', { key: 'PageDown' })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="11"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableDataCell')?.dataset.ui5RowIndex).to.equal('11')
      })
      .trigger('keydown', { key: 'PageUp' })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="6"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableDataCell')?.dataset.ui5RowIndex).to.equal('6')
      })
      .trigger('keydown', { key: 'PageUp' })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableDataCell')?.dataset.ui5RowIndex).to.equal('0')
      })
      .trigger('keydown', { key: 'PageUp' })

    cy.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableHeaderDataCell')?.dataset.ui5ColumnIndex).to.equal('0')
      })
  })

  it('moves five columns with Alt+PageUp/Alt+PageDown and scrolls horizontally', () => {
    visitTableStory('sap-ui-table-table--wide-keyboard-navigation')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .filter(':visible')
      .first()
      .focus()
      .trigger('keydown', { key: 'PageDown', altKey: true })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="5"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableDataCell')?.dataset.ui5ColumnIndex).to.equal('5')
        const scrollArea = $cell[0].closest<HTMLElement>('.ui5-grid-table-scroll')
        expect(scrollArea?.scrollLeft).to.be.greaterThan(0)
      })
      .trigger('keydown', { key: 'PageDown', altKey: true })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="10"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableDataCell')?.dataset.ui5ColumnIndex).to.equal('10')
      })
      .trigger('keydown', { key: 'PageDown', altKey: true })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="11"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableDataCell')?.dataset.ui5ColumnIndex).to.equal('11')
      })
      .trigger('keydown', { key: 'PageUp', altKey: true })

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="6"]')
      .filter(':visible')
      .first()
      .should(($cell) => {
        const active = $cell[0].ownerDocument.activeElement as Element | null
        expect(active?.closest<HTMLElement>('.sapUiTableDataCell')?.dataset.ui5ColumnIndex).to.equal('6')
      })
  })

  it('navigates cell actions with Tab, F2, and Alt+ArrowDown', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
      .filter(':visible')
      .first()
      .as('inputCell')

    cy.get('@inputCell').find('input').first().as('cellInput')

    cy.get('@inputCell').then(($cell) => {
      const cell = $cell[0] as HTMLElement
      cell.focus()
      cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }))
    })
    cy.get('@cellInput').should(($input) => {
      expect($input[0].ownerDocument.activeElement, 'F2 focuses the first tabbable control').to.equal($input[0])
    })

    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"] .sapMComboBox input').first().should(($comboBox) => {
      expect($comboBox[0].ownerDocument.activeElement, 'Tab advances to the next cell control').to.equal($comboBox[0])
    })

    cy.get('@cellInput').focus()
    cy.get('@cellInput').then(($input) => {
      $input[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }))
    })
    cy.get('@inputCell').should(($cell) => {
      expect($cell[0].ownerDocument.activeElement, 'F2 returns focus to the cell').to.equal($cell[0])
    })

    cy.get('@inputCell').then(($cell) => {
      $cell[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true }))
    })
    cy.get('@cellInput').should(($input) => {
      expect($input[0].ownerDocument.activeElement, 'Alt+ArrowDown focuses the first tabbable control').to.equal($input[0])
    })
  })

  it('restores the last data column when tabbing from the header and back', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="2"]').then(($cell) => {
      ;($cell[0] as HTMLElement).focus()
    })
    cy.get('.sapUiTableHeaderDataCell[data-ui5-column-index="0"]').then(($header) => {
      const header = $header[0] as HTMLElement
      header.focus()
      header.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    })
    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="2"]').should(($cell) => {
      expect($cell[0].ownerDocument.activeElement).to.equal($cell[0])
    }).then(($cell) => {
      const cell = $cell[0] as HTMLElement
      cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    })
    cy.get('.sapUiTableHeaderDataCell[data-ui5-column-index="2"]').should(($header) => {
      expect($header[0].ownerDocument.activeElement).to.equal($header[0])
    })
  })

  it('leaves the row selector on Tab and returns to the selection header on Shift+Tab', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="1"][data-ui5-column-index="0"]').then(($cell) => {
      ;($cell[0] as HTMLElement).focus()
    })
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]').then(($selector) => {
      const selector = $selector[0] as HTMLElement
      selector.focus()
      selector.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
      expect(selector.ownerDocument.activeElement, 'Tab moves to the table tab boundary').to.equal(
        selector.closest('.sapUiTable')?.querySelector('.sapUiTableCtrlAfter'),
      )

      selector.focus()
      selector.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
      expect(selector.ownerDocument.activeElement, 'Shift+Tab returns to the selection header').to.equal(
        selector.closest('.sapUiTable')?.querySelector('.sapUiTableRowSelectionHeaderCell'),
      )

      const selectionHeader = selector.closest('.sapUiTable')?.querySelector<HTMLElement>('.sapUiTableRowSelectionHeaderCell')
      selectionHeader?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
      expect(selector.ownerDocument.activeElement, 'Tab from the selection header restores the last data cell').to.equal(
        selector.closest('.sapUiTable')?.querySelector('.sapUiTableDataCell[data-ui5-row-index="1"][data-ui5-column-index="0"]'),
      )
    })
  })

  it('moves action-mode focus between row action controls vertically', () => {
    visitTableStory('sap-ui-table-table--row-action-keyboard-navigation')

    cy.get('[data-row-action-keyboard="HT-1000"]').then(($firstAction) => {
      const firstAction = $firstAction[0] as HTMLElement
      firstAction.closest<HTMLElement>('.sapUiTableRowActionCell')!.focus()
      firstAction.closest<HTMLElement>('.sapUiTableRowActionCell')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }))
      expect(firstAction.ownerDocument.activeElement).to.equal(firstAction)

      const downEvent = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
      firstAction.dispatchEvent(downEvent)
      expect(downEvent.defaultPrevented, 'ArrowDown is handled by action-mode navigation').to.equal(true)
    })

    cy.get('[data-row-action-keyboard="HT-1001"]').should(($secondAction) => {
      expect($secondAction[0].ownerDocument.activeElement, 'ArrowDown focuses the matching control in the next row').to.equal($secondAction[0])
    }).then(($secondAction) => {
      const upEvent = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })
      $secondAction[0].dispatchEvent(upEvent)
      expect(upEvent.defaultPrevented, 'ArrowUp is handled by action-mode navigation').to.equal(true)
    })

    cy.get('[data-row-action-keyboard="HT-1000"]').should(($firstAction) => {
      expect($firstAction[0].ownerDocument.activeElement, 'ArrowUp returns to the matching control in the previous row').to.equal($firstAction[0])
    })
  })

  it('enters cell action mode with plus and minus', () => {
    visitTableStory('sap-ui-table-table--basic')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
      .filter(':visible')
      .first()
      .as('inputCell')
    cy.get('@inputCell').find('input').first().as('cellInput')

    cy.get('@inputCell').then(($cell) => {
      const cell = $cell[0] as HTMLElement
      cell.focus()
      cell.dispatchEvent(new KeyboardEvent('keypress', { key: '+', bubbles: true, cancelable: true }))
    })
    cy.get('@cellInput').should(($input) => {
      expect($input[0].ownerDocument.activeElement, 'Plus focuses the first tabbable control').to.equal($input[0])
    })

    cy.get('@cellInput').then(($input) => {
      $input[0].dispatchEvent(new KeyboardEvent('keypress', { key: '-', bubbles: true, cancelable: true }))
    })
    cy.get('@cellInput').should(($input) => {
      expect($input[0].ownerDocument.activeElement, 'Minus keeps focus in the active control').to.equal($input[0])
    })
  })
})
