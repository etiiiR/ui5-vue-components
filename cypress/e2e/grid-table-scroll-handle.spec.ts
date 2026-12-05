describe('sap.ui.table vertical scroll handle', () => {
  it('shows the current row range in the SAP Horizon handle and fades it after three seconds', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--scroll-handle&viewMode=story`)
    cy.get('.sapUiTableVSb').should('exist')
    cy.clock()

    cy.get('.sapUiTableVSb').then(($scrollbar) => {
      const scrollbar = $scrollbar[0] as HTMLElement
      scrollbar.scrollTop = 165
      scrollbar.dispatchEvent(new Event('scroll'))
    })

    cy.get('.sapUiTableVScrHandle')
      .should('have.class', 'sapUiTableVScrHandleVisible')
      .and('contain.text', 'Rows 6 - 11 of 40')
      .should('have.css', 'opacity', '1')
      .then(($handle) => {
        const style = getComputedStyle($handle[0])
        expect(style.height).to.equal('26px')
        expect(style.minWidth).to.equal('70px')
        expect(style.display).to.equal('flex')
        expect(style.opacity).to.equal('1')
        expect(style.backgroundColor).not.to.equal('rgba(0, 0, 0, 0)')
      })

    cy.tick(2999)
    cy.get('.sapUiTableVScrHandle').should('have.class', 'sapUiTableVScrHandleVisible')
    cy.tick(1)
    cy.get('.sapUiTableVScrHandle').should('not.have.class', 'sapUiTableVScrHandleVisible')

    cy.get('.sapUiTableVSb').then(($scrollbar) => {
      const scrollbar = $scrollbar[0] as HTMLElement
      scrollbar.dispatchEvent(new Event('scroll'))
    })
    cy.get('.sapUiTableVScrHandle').should('have.class', 'sapUiTableVScrHandleVisible')
    cy.get('.sapUiTableVScrHandle').trigger('pointerdown', {
      eventConstructor: 'PointerEvent',
      button: 0,
      clientY: 50,
    })
    cy.document().trigger('pointermove', { eventConstructor: 'PointerEvent', clientY: 100 })
    cy.document().trigger('pointerup', { eventConstructor: 'PointerEvent' })
    cy.get('.sapUiTableVSb').should(($scrollbar) => {
      expect(($scrollbar[0] as HTMLElement).scrollTop).to.be.greaterThan(165)
    })
  })
})
