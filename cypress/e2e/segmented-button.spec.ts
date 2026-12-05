const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

describe('sap.m.SegmentedButton', () => {
  it('supports arrow focus navigation and selects the focused segment with Space', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-segmentedbutton--basic&viewMode=story`)
    cy.get('.sapMSegB', { timeout: 60000 })
      .should('have.attr', 'role', 'listbox')
      .and('have.attr', 'aria-orientation', 'horizontal')
    cy.get('.sapMSegBBtn[role="option"]').should('have.length', 3)
    cy.get('.sapMSegBBtnSel').should('have.text', 'Week')

    cy.get('.sapMSegBBtn').eq(1).focus().trigger('keydown', { key: 'ArrowRight' })
    cy.get('.sapMSegBBtn').eq(2).should('be.focused')
    cy.get('.sapMSegBBtn').eq(1).should('have.attr', 'aria-selected', 'true')
    cy.get('.sapMSegBBtn').eq(2).trigger('keydown', { key: ' ', code: 'Space' })
    cy.get('.sapMSegBBtn').eq(2).should('have.attr', 'aria-selected', 'true')
    cy.get('.sapMSegBBtn').eq(1).should('have.attr', 'aria-selected', 'false')
  })

  it('prevents selection and keyboard focus for disabled segments', () => {
    cy.visit(`${storybookUrl}/?path=/story/sap-m-segmentedbutton--disabled`)
    cy.get('iframe#storybook-preview-iframe').its('0.contentDocument.body').should('not.be.empty').then(cy.wrap).find('.sapMSegB[aria-disabled="true"]', { timeout: 60000 }).should('exist')

    cy.get('iframe#storybook-preview-iframe').its('0.contentDocument').then((document) => {
      const first = document.querySelector<HTMLElement>('.sapMSegBBtn')
      first?.focus()
      first?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      expect(first?.getAttribute('tabindex')).to.equal('-1')
      expect(first?.getAttribute('aria-selected')).to.equal('false')
    })
  })
})
