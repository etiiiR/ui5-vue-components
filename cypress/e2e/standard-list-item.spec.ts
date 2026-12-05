function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.StandardListItem', () => {
  it('matches the SAP list layout and density heights', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-standardlistitem--basic&viewMode=story`)
    cy.get('.sapMSLI', { timeout: 15000 }).should(($item) => {
      expect($item).to.have.attr('role', 'listitem')
      expect($item.find('.sapMSLITitle').text()).to.equal('Project documentation')
      expect($item.find('.sapMSLIDescription').text()).to.equal('Updated 5 minutes ago')
      expect($item[0].getBoundingClientRect().width).to.equal(384)
      expect($item[0].getBoundingClientRect().height).to.equal(80)
    })

    cy.document().then((document) => {
      document.documentElement.classList.add('sapUiSizeCompact')
      document.body.classList.add('sapUiSizeCompact')
    })
    cy.get('.sapMSLI').should(($item) => {
      expect($item[0].getBoundingClientRect().height).to.equal(80)
    })
  })

  it('renders icon and stateful info with wrapping enabled', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-standardlistitem--with-info&viewMode=story`)
    cy.get('.sapMSLIImgIcon').should('have.attr', 'data-sap-ui-icon-content')
    cy.get('.sapMObjStatus').should('have.class', 'sapMObjStatusWarning')
    cy.get('.sapMObjStatusText').should('have.text', 'In review')
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-standardlistitem--expandable&viewMode=story`)
    cy.get('.sapMSLI').should('have.class', 'sapMSLIWrapping')
    cy.get('#standard-list-item-expandable-titleButton')
      .should(($button) => {
        expect($button.text()).to.match(/^(Show More|Mehr anzeigen|Afficher plus)$/)
      })
      .click()
    cy.get('#standard-list-item-expandable-titleText').should('have.text', 'A long title that expands when requested by the user')
    cy.get('#standard-list-item-expandable-titleButton').should(($button) => {
      expect($button.text()).to.match(/^(Show Less|Weniger anzeigen|Afficher moins)$/)
    })
    cy.get('#standard-list-item-expandable-descriptionButton').focus().type('{enter}')
    cy.get('#standard-list-item-expandable-descriptionText').should('have.text', 'A long description that expands when requested by the user')
  })

  it('places sap.m.ListItemAction in the list item actions area', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-standardlistitem--with-action&viewMode=story`)
    cy.get('#standard-list-item-action-actions').should('have.class', 'sapMLIBActions')
    cy.get('#open-documentation-custom')
      .should('have.class', 'sapMLIAction')
      .and('have.attr', 'aria-label', 'Open documentation')
      .and('be.visible')
  })

  it('uses the effective Navigation type from a ListItemAction', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-standardlistitem--with-navigation-action&viewMode=story`)
    cy.get('#standard-list-item-navigation-action')
      .should('have.class', 'sapMLIBTypeNavigation')
      .and('have.attr', 'aria-label')
  })
})
