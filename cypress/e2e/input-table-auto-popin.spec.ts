describe('sap.m.Input tabular suggestions auto-popin', () => {
  it('moves low-importance columns into a responsive SAP-style pop-in row', () => {
    cy.visit('http://localhost:6006/iframe.html?id=sap-m-input--tabular-suggestions-auto-popin&viewMode=story')

    cy.get('.ui5-input-suggestions').should('be.visible').then(($popup) => {
      ($popup[0] as HTMLElement).style.width = '360px'
    })

    cy.get('.ui5-input-suggestions .sapMListTblHeaderCell').should('have.length', 2)
    cy.get('.ui5-input-suggestions .sapMListTblSubCntRow').should('have.length', 2)
    cy.get('.ui5-input-suggestions .sapMListTblSubCntRow').first().should('contain.text', 'Category')
    cy.get('.ui5-input-suggestions .sapMListTblSubCntVal').first().should('contain.text', 'Laptops')

    cy.get('.ui5-input-suggestions').then(($popup) => {
      ($popup[0] as HTMLElement).style.width = '500px'
    })

    cy.get('.ui5-input-suggestions .sapMListTblHeaderCell').should('have.length', 3)
    cy.get('.ui5-input-suggestions .sapMListTblSubRow').should('not.exist')
  })

  it('keeps a pop-in row selectable like its main suggestion row', () => {
    cy.viewport(360, 800)
    cy.visit('http://localhost:6006/iframe.html?id=sap-m-input--tabular-suggestions-auto-popin&viewMode=story')

    cy.get('.ui5-input-suggestions').should('be.visible').then(($popup) => {
      ($popup[0] as HTMLElement).style.width = '360px'
    })

    cy.get('.sapMListTblSubCntVal').first().click()
    cy.get('.ui5-input-suggestions').should('not.exist')
    cy.get('input').should('have.value', 'Notebook Basic 15')
  })
})
