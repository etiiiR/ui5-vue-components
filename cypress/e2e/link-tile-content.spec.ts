function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.LinkTileContent', () => {
  it('matches the SAP tile link composition and base geometry', () => {
    cy.viewport(800, 300)
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-linktilecontent--basic&viewMode=story`)
    cy.get('.sapLTC').should('be.visible').then(($content) => {
      const view = $content[0].ownerDocument.defaultView!
      const style = view.getComputedStyle($content[0])
      expect(style.marginLeft).to.equal('48px')
      expect(style.height).to.equal('16px')
      expect($content.find('.sapLTCIcon')).to.have.length(1)
      expect($content.find('.sapMLnk').text()).to.equal('Explore products')
      expect($content.find('.sapMLnk').attr('href')).to.equal('#products')
    })
  })

  it('does not apply the Element tooltip aggregation to the internal HBox', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-linktilecontent--with-tooltip&viewMode=story`)
    cy.get('.sapLTC').should('be.visible').and('not.have.attr', 'title')
  })
})
