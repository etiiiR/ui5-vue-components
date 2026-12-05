const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

describe('sap.m.PagingButton locale', () => {
  it('updates default button tooltips with the active document language', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-pagingbutton--default&viewMode=story`)
    cy.get('.sapMPagingButton button').should('have.length', 2)
    cy.get('.sapMPagingButton button').eq(0).should('have.attr', 'title', 'Previous Page')
    cy.get('.sapMPagingButton button').eq(1).should('have.attr', 'title', 'Next Page')

    cy.document().then((document) => {
      document.documentElement.lang = 'de-DE'
    })
    cy.get('.sapMPagingButton button').eq(0).should('have.attr', 'title', 'Vorherige Seite')
    cy.get('.sapMPagingButton button').eq(1).should('have.attr', 'title', 'Nächste Seite')
  })
})
