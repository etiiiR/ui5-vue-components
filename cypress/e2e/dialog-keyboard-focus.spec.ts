describe('sap.m.Dialog keyboard focus', () => {
  it('keeps Tab and Shift+Tab within the footer controls', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-dialog--standard&viewMode=story&args=open:false`)
    cy.contains('.sapMBtn', 'Open dialog', { timeout: 60000 }).click()
    cy.get('#dialog-demo').should('have.class', 'sapMDialogOpen')
    cy.get('#dialog-demo .sapMDialogFooter button').should('have.length', 2)
    cy.get('#dialog-demo .sapMDialogFooter button').first().focus().trigger('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
    cy.get('#dialog-demo .sapMDialogFooter button').last().should('have.focus')

    cy.focused().trigger('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    cy.get('#dialog-demo .sapMDialogFooter button').first().should('have.focus')
  })

  it('restores focus to the opener after Escape closes the dialog', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-dialog--standard&viewMode=story&args=open:false`)
    cy.contains('.sapMBtn', 'Open dialog').click()
    cy.get('#dialog-demo').should('have.class', 'sapMDialogOpen')
    cy.get('#dialog-demo').trigger('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    cy.contains('.sapMBtn', 'Open dialog').should('have.focus')
  })

  it('toggles fullscreen from the header button and Ctrl+Shift+F', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-dialog--fullscreen&viewMode=story`)
    cy.get('#dialog-fullscreen').should('have.class', 'sapMDialogOpen').and('not.have.class', 'sapMDialogStretched')
    cy.get('#dialog-fullscreen-fullscreen').should('have.attr', 'aria-label', 'Maximize').click()
    cy.get('#dialog-fullscreen').should('have.class', 'sapMDialogStretched')
    cy.get('#dialog-fullscreen-fullscreen').should('have.attr', 'aria-label', 'Restore')

    cy.get('#dialog-fullscreen').trigger('keydown', { key: 'f', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true })
    cy.get('#dialog-fullscreen').should('not.have.class', 'sapMDialogStretched')
    cy.get('#dialog-fullscreen-fullscreen').should('have.attr', 'aria-label', 'Maximize')
  })

  it('stretches to the phone viewport when stretchOnPhone is enabled', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(390, 844)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-dialog--phone-stretch&viewMode=story`)
    cy.get('#dialog-phone-stretch').should('have.class', 'sapMDialogOpen').and('have.class', 'sapMDialogStretched')
    cy.get('#dialog-phone-stretch').then(($dialog) => {
      const rect = $dialog[0]!.getBoundingClientRect()
      expect(rect.x).to.equal(0)
      expect(rect.y).to.equal(0)
      expect(rect.width).to.equal(390)
      expect(rect.height).to.equal(844)
    })
  })
})
