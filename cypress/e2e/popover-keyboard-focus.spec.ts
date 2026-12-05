describe('sap.m.Popover keyboard focus', () => {
  it('keeps Tab and Shift+Tab within the open popover', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-popover--standard&viewMode=story`)
    cy.get('#customer-popover').should('be.visible')
    cy.get('#customer-popover .sapMPopoverHeader .sapMBtn').should('have.length', 1).focus()
    cy.focused().trigger('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    cy.focused().closest('.sapMPopover').should('have.id', 'customer-popover')

    cy.focused().trigger('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
    cy.focused().closest('.sapMPopover').should('have.id', 'customer-popover')
  })

  it('closes on Escape and restores focus to the opening control', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-popover--standard&viewMode=story`)
    cy.get('#customer-popover').should('be.visible')
    cy.get('#customer-popover .sapMPopoverHeader .sapMBtn').focus().trigger('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    cy.get('#customer-popover').should('not.exist')
    cy.get('#popover-trigger').should('be.focused')
  })

  it('closes on an outside pointer when nonmodal', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-popover--standard&viewMode=story`)
    cy.get('#customer-popover').should('be.visible')
    cy.get('body').click(12, 12)
    cy.get('#customer-popover').should('not.exist')
  })

  it('stays open after an outside pointer when modal', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-popover--modal&viewMode=story`)
    cy.get('#customer-popover').should('be.visible')
    cy.get('body').click(12, 12)
    cy.get('#customer-popover').should('be.visible')
  })

  it('keeps a parent Popover open when interacting with a nested Popover', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-popover--nested&viewMode=story`)
    cy.get('#parent-popover').should('be.visible')
    cy.get('#nested-popover').should('be.visible').and('have.attr', 'data-sap-ui-integration-popup-content')
    cy.get('#nested-action').click()
    cy.get('#nested-popover').should('be.visible')
    cy.get('#parent-popover').should('be.visible')
  })
})
