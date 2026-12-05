function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

describe('sap.ui.table Interactive row-resizer menu', () => {
  it('navigates with SAP menu keys, closes on Tab, and restores focus on Escape', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--interactive-rows&viewMode=story`)
    cy.get('.sapUiTableHeightResizer', { timeout: 60000 }).should('be.visible').trigger('contextmenu')
    cy.get('[role="menuitem"]').should('have.length', 4).first().should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    }).then(($item) => {
      const event = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
      $item[0].dispatchEvent(event)
      expect(event.defaultPrevented).to.equal(true)
    })
    cy.get('[role="menuitem"]').eq(1).should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    }).then(($item) => {
      $item[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    })
    cy.get('[role="menuitem"]').eq(3).should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    }).then(($item) => {
      $item[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true, cancelable: true }))
    })
    cy.get('[role="menuitem"]').first().should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
      $item[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    })
    cy.get('[role="menu"]').should('not.exist')
    cy.document().should((document) => {
      expect(document.activeElement, 'Tab leaves the menu and the final table tab stop').to.equal(document.body)
    })

    cy.get('.sapUiTableHeightResizer').trigger('contextmenu')
    cy.get('[role="menuitem"]').first().trigger('keydown', { key: 'Escape' })
    cy.get('[role="menu"]').should('not.exist')
    cy.get('.sapUiTableHeightResizer').should(($resizer) => {
      expect($resizer[0].ownerDocument.activeElement).to.equal($resizer[0])
    })
  })
})
