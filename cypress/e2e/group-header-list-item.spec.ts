function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.GroupHeaderListItem', () => {
  it('renders SAP title hierarchy and density dimensions', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-groupheaderlistitem--basic&viewMode=story`)
    cy.get('.sapMGHLI', { timeout: 15000 }).should(($item) => {
      expect($item).to.have.attr('role', 'listitem')
      expect($item.find('.sapMGHLITitle').text()).to.equal('Hardware')
      expect($item[0].getBoundingClientRect().width).to.equal(384)
    })

    cy.get('.sapMGHLI').should(($item) => {
      expect($item[0].getBoundingClientRect().height).to.equal(44)
    })
    cy.document().then((document) => {
      document.documentElement.classList.add('sapUiSizeCompact')
      document.body.classList.add('sapUiSizeCompact')
    })
    cy.get('.sapMGHLI').should(($item) => {
      // OpenUI5 keeps this group header at 44px in compact density as well.
      expect($item[0].getBoundingClientRect().height).to.equal(44)
    })
  })

  it('renders counter and title direction', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-groupheaderlistitem--with-count&viewMode=story`)
    cy.get('.sapMGHLICounter').should('have.text', ' (12 items)')
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-groupheaderlistitem--right-to-left-title&viewMode=story`)
    cy.get('.sapMGHLITitle').should('have.attr', 'dir', 'rtl')
  })

  it('does not render an action region', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-groupheaderlistitem--basic&viewMode=story`)
    cy.get('.sapMGHLI', { timeout: 15000 }).should('exist')
    cy.get('.sapMLIBActions').should('not.exist')
  })
})
