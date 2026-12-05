describe('sap.m.MenuButton browser interactions', () => {
  it('opens the Regular menu from the keyboard and returns focus after selection', () => {
    cy.visit('http://127.0.0.1:6018/iframe.html?id=sap-m-menubutton--regular&viewMode=story')
    cy.get('#menu-button-internalBtn').should('be.visible').focus().trigger('keydown', { key: 'F4' })
    cy.get('#menu-button-menu-rp[role="menu"]').should('be.visible')
    cy.get('#menu-button-menu-rp .sapMMenuItem').first().click()
    cy.get('#menu-button-menu-rp').should('not.exist')
    cy.get('#menu-button-internalBtn').should('have.focus')
  })

  it('keeps the Split main action separate from opening the menu', () => {
    cy.visit('http://127.0.0.1:6018/iframe.html?id=sap-m-menubutton--split&viewMode=story')
    cy.get('#menu-button-internalBtn').click()
    cy.get('#menu-button-menu-rp').should('not.exist')
    cy.get('#menu-button-arrow').click()
    cy.get('#menu-button-menu-rp[role="menu"]').should('be.visible')
  })
})
