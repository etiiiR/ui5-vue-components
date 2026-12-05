function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

describe('sap.m.Menu keyboard interaction', () => {
  it('opens from its anchor, moves through enabled items, selects with Enter, and restores focus', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-menu--default&viewMode=story`)
    cy.get('#menu-opener').should('be.visible').click()
    cy.get('#story-menu-rp[role="menu"]').should('be.visible').within(() => {
      cy.get('.sapMMenuItem').should('have.length', 3)
      cy.get('.sapMMenuItem').eq(0).should('have.focus')
    })

    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.get('#story-menu-rp .sapMMenuItem').eq(1).should('have.focus')
    cy.press(Cypress.Keyboard.Keys.ENTER)

    cy.get('#story-menu-rp').should('not.exist')
    cy.get('#menu-opener').should('have.focus')
  })

  it('closes with Escape without selecting and preserves the opener focus', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-menu--default&viewMode=story`)
    cy.get('#menu-opener').click()
    cy.get('#story-menu-rp[role="menu"]').should('be.visible')
    cy.press(Cypress.Keyboard.Keys.ESC)
    cy.get('#story-menu-rp').should('not.exist')
    cy.get('#menu-opener').should('have.focus')
  })

  it('switches to the full-screen dialog layout at phone width', () => {
    cy.viewport(375, 812)
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-menu--default&viewMode=story`)
    cy.get('#menu-opener').click()
    cy.get('#story-menu-rp.sapMDialog[role="dialog"]').should('be.visible')
    cy.get('.sapMMenuHeader .sapMMenuTitle').should('contain.text', 'Actions')
  })
})
