describe('sap.ui.table action-mode visibility', () => {
  it('does not tab through row selectors in action mode', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://127.0.0.1:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
      .filter(':visible')
      .first()
      .then(($cell) => {
        const cell = $cell[0] as HTMLElement
        cell.focus()
        const enterActionMode = new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true })
        cell.dispatchEvent(enterActionMode)

        expect(enterActionMode.defaultPrevented, 'F2 is handled by the table').to.equal(true)
        expect(cell.ownerDocument.activeElement?.tagName, 'F2 enters the row control').to.equal('INPUT')

        const selector = cell.ownerDocument.querySelector<HTMLElement>('.sapUiTableRowSelectionCell[data-ui5-row-index="0"]')!
        selector.focus()
        cy.press(Cypress.Keyboard.Keys.TAB)
        cy.focused().should(($focused) => {
          expect($focused[0], 'Tab leaves the row selector').not.to.equal(selector)
          expect($focused[0].closest('.sapUiTableRowSelectionCell'), 'Tab does not focus a row selector').to.equal(null)
        })
      })
  })

  it('does not enter action mode for a control hidden by its parent', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://127.0.0.1:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="1"]')
      .filter(':visible')
      .first()
      .as('inputCell')

    cy.get('@inputCell').then(($cell) => {
      const cell = $cell[0] as HTMLElement
      const input = $cell.find('input')[0] as HTMLInputElement
      input.parentElement!.style.display = 'none'
      cell.focus()
      const event = new KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true })
      cell.dispatchEvent(event)

      expect(event.defaultPrevented, 'F2 is handled by the table').to.equal(true)
      expect(cell.ownerDocument.activeElement, 'hidden controls are skipped').to.equal(cell)
    })
  })
})
