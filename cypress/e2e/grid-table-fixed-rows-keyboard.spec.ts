describe('sap.ui.table fixed-row keyboard navigation', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  it('tabs through row selectors and controls in fixed, scrollable, and bottom rows', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--fixed-rows-action-mode-keyboard-navigation&viewMode=story`)

    const focusedRowSelector = (index: number) => cy.get(`.sapUiTableRowSelectionCell[data-ui5-row-index="${index}"]`).should(($selector) => {
      expect($selector[0].ownerDocument.activeElement, `row ${index} selector receives focus`).to.equal($selector[0])
    })
    const focusedControl = (name: string) => cy.get(`[data-fixed-row-control="${name}"]`).should(($control) => {
      expect($control[0].ownerDocument.activeElement, `${name} receives focus`).to.equal($control[0])
    })

    cy.get('[data-fixed-row-control="Product 1"]').focus()
    focusedControl('Product 1')
    cy.press(Cypress.Keyboard.Keys.TAB)
    focusedRowSelector(1)
    cy.press(Cypress.Keyboard.Keys.TAB)
    focusedControl('Product 2')
    cy.press(Cypress.Keyboard.Keys.TAB)
    focusedRowSelector(2)
    cy.press(Cypress.Keyboard.Keys.TAB)
    focusedControl('Product 3')
    cy.press(Cypress.Keyboard.Keys.TAB)
    focusedRowSelector(3)
    cy.press(Cypress.Keyboard.Keys.TAB)
    focusedControl('Product 4')

    // The last control in the scrollable section advances the virtual window by one row.
    cy.press(Cypress.Keyboard.Keys.TAB)
    focusedRowSelector(4)
    cy.get('.sapUiTableRowLastFixedTop[data-ui5-row-index="0"]').should('be.visible')
    cy.get('.sapUiTableRowFirstFixedBottom[data-ui5-row-index="11"]').should('be.visible')
    cy.get('.sapUiTableRowFirstScrollable[data-ui5-row-index="2"]').should('be.visible')

    // Fixed bottom row remains the final row in the action-mode tab order.
    for (let row = 4; row < 10; row++) {
      cy.press(Cypress.Keyboard.Keys.TAB)
      focusedControl(`Product ${row + 1}`)
      cy.press(Cypress.Keyboard.Keys.TAB)
      focusedRowSelector(row + 1)
    }
    cy.press(Cypress.Keyboard.Keys.TAB)
    focusedControl('Product 11')
    cy.press(Cypress.Keyboard.Keys.TAB)
    focusedRowSelector(11)
    cy.press(Cypress.Keyboard.Keys.TAB)
    focusedControl('Product 12')
  })
})
