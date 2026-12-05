function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.Label alignment', () => {
  it('centers the label text and maps the other textAlign values', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-label--alignment-parity&viewMode=story`)
    cy.get('.sapMLabel', { timeout: 60000 }).should('have.length', 5)
    cy.get('.sapMLabel').eq(1).should('have.css', 'text-align', 'center').find('.sapMLabelInner').should('have.css', 'justify-content', 'center')
    cy.get('.sapMLabel').eq(2).should('have.css', 'text-align', 'right').find('.sapMLabelInner').should('have.css', 'justify-content', 'flex-end')
    cy.get('.sapMLabel').eq(3).should('have.css', 'text-align', 'start').find('.sapMLabelInner').should('have.css', 'justify-content', 'left')
    cy.get('.sapMLabel').eq(4).should('have.css', 'text-align', 'right').find('.sapMLabelInner').should('have.css', 'justify-content', 'right')
  })

  it('renders OpenUI5 access-key highlight reference styling', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-label--access-key-highlight&viewMode=story`)
    cy.get('.sapMLabelTextWrapper').should(($wrapper) => {
      expect($wrapper).to.have.class('sapUiAccKeysHighlighDom')
      expect(getComputedStyle($wrapper[0], '::first-letter').textDecorationLine).to.equal('underline')
    })
  })
})
