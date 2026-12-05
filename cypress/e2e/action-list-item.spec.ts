function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.ActionListItem', () => {
  it('matches SAP cozy and compact row heights and centered text', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-actionlistitem--basic&viewMode=story`)
    cy.get('.sapMALI', { timeout: 15000 }).should(($item) => {
      expect($item).to.have.attr('role', 'listitem')
      expect($item.find('.sapMALIText').text()).to.equal('Open settings')
      expect($item[0].getBoundingClientRect().width).to.equal(384)
      expect($item[0].getBoundingClientRect().height).to.equal(44)
      expect(getComputedStyle($item.find('.sapMALIText')[0]!).textAlign).to.equal('center')
    })

    cy.document().then((document) => {
      document.documentElement.classList.add('sapUiSizeCompact')
      document.body.classList.add('sapUiSizeCompact')
    })
    cy.get('.sapMALI').should(($item) => {
      expect($item[0].getBoundingClientRect().height).to.equal(32)
    })
  })

  it('provides a focusable action row', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-actionlistitem--basic&viewMode=story`)
    cy.get('.sapMALI', { timeout: 15000 }).focus().should('have.focus')
    cy.get('.sapMALI').should('have.class', 'sapMLIBTypeActive')
  })

  it('renders ListItemAction in the inherited actions aggregation', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-actionlistitem--with-actions&viewMode=story`)
    cy.get('.sapMLIBActions .sapMLIAction', { timeout: 15000 }).should('have.attr', 'aria-label', 'More actions')
  })

  it('integrates as a direct list item, stays out of list selection, and fires its action', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-list--action-list-items&viewMode=story`)
    cy.get('#action-list-composition-listUl', { timeout: 60000 }).should(($list) => {
      expect($list.children('.sapMALI')).to.have.length(2)
      expect($list.find('.sapMLIBSelectM')).to.have.length(0)
    })
    cy.get('#action-list-press-count').should('have.text', '0')
    cy.get('#action-list-first').click()
    cy.get('#action-list-press-count').should('have.text', '1')
    cy.get('#action-list-composition-listUl').focus()
    cy.get('#action-list-first').should('have.focus')
    cy.get('#action-list-first').then(($item) => {
      $item[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    })
    cy.get('#action-list-second').should('have.focus')
  })
})
