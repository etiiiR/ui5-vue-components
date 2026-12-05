describe('sap.m.ListBase growing scroll-to-load', () => {
  it('loads the next page when the list reaches the scroll trigger', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-listbase--growing-scroll-to-load&viewMode=story`)

    cy.get('#listbase-growing-scroll-to-load [data-list-index]').should('have.length', 2)
    cy.get('.listbase-growing-scroll-container').scrollTo('bottom')
    cy.get('#listbase-growing-scroll-to-load [data-list-index]').should('have.length', 4)
    cy.get('.listbase-growing-scroll-container').scrollTo('bottom')
    cy.get('#listbase-growing-scroll-to-load [data-list-index]').should('have.length', 5)
    cy.get('#listbase-growing-scroll-to-load .sapMListGrowing').should('not.exist')
  })

  it('loads upwards when scrolling to the beginning and keeps the current content in view', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-listbase--growing-scroll-to-load-upwards&viewMode=story`)

    cy.get('#listbase-growing-scroll-to-load-upwards [data-list-index]').should('have.length', 2)
    cy.get('.listbase-growing-scroll-container').scrollTo('top')
    cy.get('#listbase-growing-scroll-to-load-upwards [data-list-index]').should('have.length', 4)
    cy.get('.listbase-growing-scroll-container').scrollTo('top')
    cy.get('#listbase-growing-scroll-to-load-upwards [data-list-index]').should('have.length', 5)
    cy.get('#listbase-growing-scroll-to-load-upwards .sapMListGrowing').should('not.exist')
  })
})
