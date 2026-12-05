describe('sap.m composite dialogs focus behavior', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  beforeEach(() => {
    cy.on('uncaught:exception', (error) => {
      if (error.message.includes('ResizeObserver loop completed with undelivered notifications'))
        return false
    })
  })

  it('closes SelectDialog on Escape, restores opener focus, and reports cancel', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-selectdialog--launchable&viewMode=story`)

    cy.get('#select-dialog-launch', { timeout: 60000 }).should('be.visible').click()
    cy.get('#select-dialog-composite-dialog').should('have.class', 'sapMDialogOpen')
    cy.get('#select-dialog-composite-searchField input').should('have.focus')
    cy.focused().type('{esc}')

    cy.get('#select-dialog-composite-dialog').should('not.exist')
    cy.get('#select-dialog-launch').should('have.focus')
    cy.get('#select-dialog-cancel-count').should('have.attr', 'data-count', '1')
  })

  it('focuses search on open and restores the opener after cancelling TableSelectDialog', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-tableselectdialog--focus-restore-probe&viewMode=story`)
    cy.get('#table-select-dialog-launch').click()
    cy.get('#table-select-dialog-focus').should('be.visible')
    cy.get('#table-select-dialog-focus-search').should('be.focused')

    cy.get('#table-select-dialog-focus').trigger('keydown', { key: 'Escape', bubbles: true, cancelable: true })

    cy.get('#table-select-dialog-focus').should('not.exist')
    cy.get('#table-select-dialog-launch').should('be.focused')
    cy.get('#table-select-dialog-cancel-count').should('have.attr', 'data-count', '1')
  })

  it('closes the desktop ResponsivePopover on Escape and restores its opener', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-responsivepopover--standard&viewMode=story&args=open:false`)
    cy.get('#responsive-trigger').click()

    cy.get('#responsive-details', { timeout: 60000 }).should('be.visible')
    cy.focused().type('{esc}')

    cy.get('#responsive-details').should('not.exist')
    cy.get('#responsive-trigger').should('have.focus')
  })

  it('closes the phone ResponsivePopover dialog on Escape and restores its opener', () => {
    cy.viewport(390, 844)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-responsivepopover--standard&viewMode=story&args=open:false`)
    cy.get('#responsive-trigger').click()

    cy.get('#responsive-details.sapMDialogOpen', { timeout: 60000 }).should('be.visible').and('have.class', 'sapMDialogStretched')
    cy.focused().type('{esc}')

    cy.get('#responsive-details').should('not.exist')
    cy.get('#responsive-trigger').should('have.focus')
  })
})
