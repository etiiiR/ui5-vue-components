function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.ScrollContainer', () => {
  it('scrolls horizontal and vertical content inside its configured bounds', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-scrollcontainer--default&viewMode=story`)
    cy.get('.sapMScrollCont')
      .should('be.visible')
      .and('have.class', 'sapMScrollContVH')
      .and('have.css', 'overflow-x', 'auto')
      .and('have.css', 'overflow-y', 'auto')
      .then(($container) => {
        const container = $container[0]
        expect(container.scrollWidth).to.be.greaterThan(container.clientWidth)
        expect(container.scrollHeight).to.be.greaterThan(container.clientHeight)
        container.scrollTo(120, 80)
        expect(container.scrollLeft).to.equal(120)
        expect(container.scrollTop).to.equal(80)
      })
  })
})
