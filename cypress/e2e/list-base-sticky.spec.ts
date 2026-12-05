describe('sap.m.ListBase sticky headers', () => {
  it('keeps the configured header and info toolbar fixed in the scrolling container', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-listbase--sticky-headers&viewMode=story`)

    cy.get('#listbase-sticky-headers').should('have.class', 'sapMSticky').and('have.class', 'sapMSticky3')
    cy.get('#listbase-sticky-headers > .sapMListHdr').should('have.css', 'position', 'sticky')
    cy.get('#listbase-sticky-headers > .sapMListInfoTBarContainer').should('have.css', 'position', 'sticky')
    cy.get('.listbase-sticky-scroll-container').scrollTo(0, 120)
    cy.get('.listbase-sticky-scroll-container').then(($container) => {
      const containerTop = $container[0].getBoundingClientRect().top
      cy.get('#listbase-sticky-headers > .sapMListHdr').then(($header) => {
        const header = $header[0].getBoundingClientRect()
        expect(header.top).to.be.closeTo(containerTop, 1)
        cy.get('#listbase-sticky-headers > .sapMListInfoTBarContainer').then(($infoToolbar) => {
          const infoToolbar = $infoToolbar[0].getBoundingClientRect()
          expect(infoToolbar.top).to.be.closeTo(containerTop + header.height, 1)
        })
      })
    })
  })
})
