describe('sap.m.Table generic column setup', () => {
  beforeEach(() => {
    cy.visit(`${Cypress.expose('storybookUrl')}/iframe.html?id=sap-m-table--generic&viewMode=story`)
  })

  it('renders rows from Vue data and allows cell content slots', () => {
    cy.get('.sapMTable:not(.sapMTableSample) [role="grid"]')
      .should('have.attr', 'aria-roledescription', 'Table')
      .within(() => {
        cy.get('thead [role="columnheader"]').should('have.length', 4)
        cy.get('tbody tr[role="row"]').should('have.length', 2)
        cy.get('tbody').should('contain.text', 'Notebook Basic 15')
        cy.get('tbody').should('contain.text', 'Computers')
        cy.get('tbody').should('contain.text', '956')
      })
  })

  it('moves responsive columns into SAP pop-in rows at phone width', () => {
    cy.viewport(500, 760)
    cy.get('.sapMTable:not(.sapMTableSample) [role="grid"]').within(() => {
      cy.get('thead [role="columnheader"]').should('have.length', 2)
      cy.get('.sapMListTblSubRow').should('have.length', 2)
      cy.get('.sapMListTblSubCntRow').should('have.length', 4)
      cy.get('.sapMListTblSubCntHdr').should('contain.text', 'Product')
      cy.get('.sapMListTblSubCntHdr').should('contain.text', 'Category')
    })
  })
})
