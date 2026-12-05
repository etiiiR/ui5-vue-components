function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.Switch', () => {
  it('toggles by pointer and reports its accessible switch state', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-switch--default&viewMode=story`)
    cy.get('.sapMSwtCont', { timeout: 15000 }).should('have.attr', 'role', 'switch').and('have.attr', 'aria-checked', 'false')
    cy.get('.sapMSwtCont').click().should('have.attr', 'aria-checked', 'true')
    cy.get('.sapMSwtCont').click().should('have.attr', 'aria-checked', 'false')
  })

  it('toggles with Enter and Space while retaining keyboard focus', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-switch--default&viewMode=story`)
    cy.get('.sapMSwtCont').focus().should('have.focus').type('{enter}')
    cy.get('.sapMSwtCont').should('have.attr', 'aria-checked', 'true').and('have.focus')
    cy.get('.sapMSwtCont').type(' ')
    cy.get('.sapMSwtCont').should('have.attr', 'aria-checked', 'false').and('have.focus')
  })

  it('keeps v-model state synchronized with both parent and user changes', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-switch--controlled&viewMode=story`)
    cy.get('.sapMSwtCont').should('have.attr', 'aria-checked', 'false')
    cy.get('[data-cy="switch-state"]').should('have.text', 'Off')

    cy.get('[data-cy="set-on"]').click()
    cy.get('.sapMSwtCont').should('have.attr', 'aria-checked', 'true')
    cy.get('[data-cy="switch-state"]').should('have.text', 'On')

    cy.get('.sapMSwtCont').click()
    cy.get('.sapMSwtCont').should('have.attr', 'aria-checked', 'false')
    cy.get('[data-cy="switch-state"]').should('have.text', 'Off')
  })

  it('follows mouse and touch drags in either direction', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-switch--default&viewMode=story`)
    cy.get('.sapMSwtCont', { timeout: 15000 }).should('have.css', 'touch-action', 'none')
    cy.get('.sapMSwtCont', { timeout: 15000 }).then(($switch) => {
      const rect = $switch[0]!.getBoundingClientRect()
      const y = rect.top + rect.height / 2
      cy.wrap($switch).trigger('pointerdown', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: rect.left + 12, clientY: y })
      cy.wrap($switch).trigger('pointermove', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: rect.left + 46, clientY: y })
      cy.wrap($switch).trigger('pointerup', { pointerId: 1, pointerType: 'mouse', button: 0, clientX: rect.left + 46, clientY: y })
    })
    cy.get('.sapMSwtCont').should('have.attr', 'aria-checked', 'true')

    cy.get('.sapMSwtCont').then(($switch) => {
      const rect = $switch[0]!.getBoundingClientRect()
      const y = rect.top + rect.height / 2
      cy.wrap($switch).trigger('pointerdown', { pointerId: 2, pointerType: 'mouse', button: 0, clientX: rect.left + 46, clientY: y })
      cy.wrap($switch).trigger('pointermove', { pointerId: 2, pointerType: 'mouse', button: 0, clientX: rect.left + 12, clientY: y })
      cy.wrap($switch).trigger('pointerup', { pointerId: 2, pointerType: 'mouse', button: 0, clientX: rect.left + 12, clientY: y })
    })
    cy.get('.sapMSwtCont').should('have.attr', 'aria-checked', 'false')

    cy.get('.sapMSwtCont').then(($switch) => {
      const rect = $switch[0]!.getBoundingClientRect()
      const y = rect.top + rect.height / 2
      cy.wrap($switch).trigger('pointerdown', { pointerId: 3, pointerType: 'touch', button: 0, clientX: rect.left + 12, clientY: y })
      cy.wrap($switch).trigger('pointermove', { pointerId: 3, pointerType: 'touch', button: 0, clientX: rect.left + 46, clientY: y })
      cy.wrap($switch).trigger('pointerup', { pointerId: 3, pointerType: 'touch', button: 0, clientX: rect.left + 46, clientY: y })
    })
    cy.get('.sapMSwtCont').should('have.attr', 'aria-checked', 'true')

    cy.document().then(document => document.documentElement.setAttribute('dir', 'rtl'))
    cy.get('.sapMSwtCont').then(($switch) => {
      const rect = $switch[0]!.getBoundingClientRect()
      const y = rect.top + rect.height / 2
      cy.wrap($switch).trigger('pointerdown', { pointerId: 4, pointerType: 'touch', button: 0, clientX: rect.left + 12, clientY: y })
      cy.wrap($switch).trigger('pointermove', { pointerId: 4, pointerType: 'touch', button: 0, clientX: rect.left + 46, clientY: y })
      cy.wrap($switch).trigger('pointerup', { pointerId: 4, pointerType: 'touch', button: 0, clientX: rect.left + 46, clientY: y })
    })
    cy.get('.sapMSwtCont').should('have.attr', 'aria-checked', 'false')
  })

  it('does not toggle when disabled or read only', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-switch--disabled&viewMode=story`)
    cy.get('.sapMSwtCont').should('have.attr', 'aria-disabled', 'true').and('have.attr', 'aria-checked', 'false')
    cy.get('.sapMSwtCont').click({ force: true }).should('have.attr', 'aria-checked', 'false')

    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-switch--read-only&viewMode=story`)
    cy.get('.sapMSwtCont').should('have.attr', 'aria-readonly', 'true').and('have.attr', 'aria-checked', 'true')
    cy.get('.sapMSwtCont').click({ force: true }).should('have.attr', 'aria-checked', 'true')
  })

  it('renders and remains interactive inside Toolbar at both densities', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-switch--toolbar-composition&viewMode=story`)
    const cases = [
      ['[data-cy="toolbar-cozy"]', '#toolbar-switch'],
      ['[data-cy="toolbar-compact"]', '#compact-toolbar-switch'],
    ] as const

    for (const [toolbar, control] of cases) {
      cy.get(toolbar).should('be.visible').within(() => {
        cy.get(control).should('be.visible').and('have.class', 'sapMBarChild').and('have.attr', 'role', 'switch').and('have.attr', 'aria-checked', 'false')
        cy.get(control).click().should('have.attr', 'aria-checked', 'true')
      })
    }
  })

  it('keeps the interactive Switch in OverflowToolbar while actions move to the menu', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-switch--overflow-toolbar-composition&viewMode=story`)
    cy.get('#switch-overflow-toolbar').should('be.visible')
    cy.get('#switch-overflow-toggle').should('be.visible').and('have.class', 'sapMOTBItem').and('have.attr', 'role', 'switch').and('have.attr', 'aria-checked', 'false')
    cy.get('#switch-overflow-save').should('not.be.visible')
    cy.get('#switch-overflow-share').should('not.be.visible')
    cy.get('.sapMOTBOverflowButton').should('be.visible').click()
    cy.contains('[role="menu"]', 'Save').should('be.visible')
    cy.contains('[role="menu"]', 'Share').should('be.visible')
    cy.get('#switch-overflow-toggle').should('be.visible').click().and('have.attr', 'aria-checked', 'true')
  })
})
