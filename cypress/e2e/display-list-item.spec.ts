function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.DisplayListItem', () => {
  it('renders the two-column item at SAP cozy and compact heights', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-displaylistitem--basic&viewMode=story`)
    cy.get('.sapMDLI', { timeout: 15000 }).should(($item) => {
      expect($item).to.have.attr('role', 'listitem')
      expect($item.text()).to.contain('Customer')
      expect($item.text()).to.contain('Northwind Traders')
      expect($item.find('.sapMDLILabel')).to.have.attr('for', $item.find('.sapMDLIValue').attr('id'))
      expect($item[0].getBoundingClientRect().width).to.equal(384)
      expect($item[0].getBoundingClientRect().height).to.equal(48)
    })

    cy.document().then((document) => {
      document.documentElement.classList.add('sapUiSizeCompact')
      document.body.classList.add('sapUiSizeCompact')
    })
    cy.get('.sapMDLI').should(($item) => {
      expect($item[0].getBoundingClientRect().height).to.equal(32)
      expect(getComputedStyle($item.find('.sapMDLILabel')[0]!).fontSize).to.equal('14px')
    })
  })

  it('sets value text direction and unread styling from props', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-displaylistitem--right-to-left-value&viewMode=story`)
    cy.get('.sapMDLIValue').should('have.attr', 'dir', 'rtl')
    // The value's dir attribute controls text direction. OpenUI5 aligns it
    // from the document's html[dir] selector, which remains LTR in this story.
    cy.get('.sapMDLIValue').should('have.css', 'text-align', 'right')
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-displaylistitem--unread&viewMode=story`)
    cy.get('.sapMDLI.sapMLIBUnread').should('exist')
    cy.get('.sapMDLILabel').should('have.css', 'font-weight', '700')
  })

  it('keeps long label and value inside the narrow list width', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-displaylistitem--narrow&viewMode=story`)
    cy.get('.sapMDLI').should(($item) => {
      const root = $item[0].getBoundingClientRect()
      expect(root.width).to.equal(224)
      expect($item.find('.sapMDLILabel').text()).to.contain('lengthy text')
      expect($item.find('.sapMDLIValue').text()).to.contain('Subsidiaries')
      expect($item.find('.sapMDLILabel')[0]!.getBoundingClientRect().right).to.be.at.most(root.right + 1)
      expect($item.find('.sapMDLIValue')[0]!.getBoundingClientRect().right).to.be.at.most(root.right + 1)
    })
  })

  it('renders as a direct List item control and participates in list arrow navigation', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-list--display-list-items&viewMode=story`)
    cy.get('#display-list-composition-listUl', { timeout: 20000 }).should(($list) => {
      expect($list.children('.sapMDLI')).to.have.length(2)
      expect($list.children('.sapMListNoData')).to.have.length(0)
    })
    cy.get('#display-list-composition-listUl').focus()
    cy.get('#display-list-customer').should('have.focus')
    cy.get('#display-list-customer').then(($item) => {
      $item[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    })
    cy.get('#display-list-supplier').should('have.focus')
  })
})
