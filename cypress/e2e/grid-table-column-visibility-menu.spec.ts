describe('sap.ui.table column visibility menu', () => {
  it('navigates the column menu with arrows and returns focus after Escape', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--column-visibility-menu&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    cy.get('.sapUiTableHeaderDataCell').first().then(($header) => {
      const MouseEventCtor = $header[0].ownerDocument.defaultView!.MouseEvent
      $header[0].dispatchEvent(new MouseEventCtor('contextmenu', {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: 220,
        clientY: 140,
      }))
    })

    const menuItems = '.ui5-grid-table-column-menu [role="menuitem"]'
    cy.get(menuItems).first().should('contain.text', 'Columns').should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
      expect($item).to.have.class('sapUiMnuItmHov')
    })
    cy.press(Cypress.Keyboard.Keys.RIGHT)
    const columnItems = '.ui5-grid-table-column-menu [role="menuitemcheckbox"]'
    cy.get(columnItems).first().should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    })
    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.get(columnItems).eq(1).should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
      expect($item).to.have.class('sapUiMnuItmHov')
    })
    cy.press(Cypress.Keyboard.Keys.UP)
    cy.get(columnItems).first().should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    })
    cy.get(columnItems).first().trigger('keydown', { key: 'End' })
    cy.get(columnItems).last().should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    })
    cy.get(columnItems).last().trigger('keydown', { key: 'Home' })
    cy.get(columnItems).first().should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    })
    cy.get(columnItems).first().trigger('keydown', { key: 'PageDown' })
    cy.get(columnItems).last().should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    })
    cy.get(columnItems).last().trigger('keydown', { key: 'PageUp' })
    cy.get(columnItems).first().should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    })
    cy.press(Cypress.Keyboard.Keys.LEFT)
    cy.get(menuItems).first().should('contain.text', 'Columns').should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    })
    cy.press(Cypress.Keyboard.Keys.RIGHT)
    cy.get(columnItems).first().should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    })
    cy.press(Cypress.Keyboard.Keys.ESC)
    cy.get(menuItems).first().should('contain.text', 'Columns').should(($item) => {
      expect($item[0].ownerDocument.activeElement).to.equal($item[0])
    })
    cy.press(Cypress.Keyboard.Keys.ESC)
    cy.get('.ui5-grid-table-column-menu').should('not.exist')
    cy.get('.sapUiTableHeaderDataCell').first().should(($header) => {
      expect($header[0].ownerDocument.activeElement).to.equal($header[0])
    })
  })

  it('renders the compact Horizon menu and toggles a column', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--column-visibility-menu&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')
    cy.window().then((window) => {
      window.document.body.style.minHeight = '1200px'
      window.scrollTo(0, 120)
    })

    cy.get('.sapUiTableHeaderDataCell').first().then(($header) => {
      const MouseEventCtor = $header[0].ownerDocument.defaultView!.MouseEvent
      const event = new MouseEventCtor('contextmenu', {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: 220,
        clientY: 140,
      })
      $header[0].dispatchEvent(event)
      expect(event.defaultPrevented).to.equal(true)
    })

    cy.get('.ui5-grid-table-column-menu')
      .should('be.visible')
      .then(($menu) => {
        const style = getComputedStyle($menu[0])
        const rect = $menu[0].getBoundingClientRect()
        expect(style.position).to.equal('absolute')
        expect($menu[0].parentElement).to.equal($menu[0].ownerDocument.body)
        expect(rect.top).to.be.closeTo(140, 1)
        expect(style.minWidth).to.equal('80px')
        expect(style.backgroundColor).not.to.equal('rgba(0, 0, 0, 0)')
      })
    cy.get('.ui5-grid-table-column-menu > .sapUiMnuLst')
      .should('have.attr', 'role', 'menu')
      .and('have.attr', 'aria-label', 'Column menu')
      .and('match', 'ul')
    cy.get('.ui5-grid-table-column-menu [role="menuitem"]')
      .should('match', 'li')
    cy.get('.ui5-grid-table-column-menu [role="menuitem"]')
      .should('contain.text', 'Columns')
      .click()
    cy.get('.ui5-grid-table-column-submenu > .sapUiMnuLst')
      .should('have.attr', 'role', 'menu')
      .and('have.attr', 'aria-label', 'Columns')
      .and('match', 'ul')
    cy.get('.ui5-grid-table-column-submenu [role="menuitemcheckbox"]')
      .should('match', 'li')
    cy.get('.ui5-grid-table-column-menu [role="menuitemcheckbox"]')
      .should('have.length', 3)
      .and('have.css', 'height', '33px')
      .first()
      .click()

    cy.get('.sapUiTableHeaderDataCell').should('have.length', 2)
    cy.get('.sapUiTableDataCell').should('have.length', 6)
    cy.get('.ui5-grid-table-column-menu [role="menuitemcheckbox"]')
      .first()
      .should('have.attr', 'aria-checked', 'false')
  })
})
