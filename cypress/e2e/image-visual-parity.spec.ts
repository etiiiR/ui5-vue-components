describe('sap.m.Image visual parity', () => {
  it('matches SAP image element dimensions, classes, accessibility, and background mode', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(800, 400)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-image--visual-parity-matrix&viewMode=story`)
    cy.get('.sapMImg', { timeout: 60000 }).should('have.length', 3)
    cy.get('img.sapMImg').first().should(($image) => {
      const rect = $image[0].getBoundingClientRect()
      expect(rect.width).to.equal(96)
      expect(rect.height).to.equal(64)
      expect($image.attr('alt')).to.equal('Workbench logo')
      expect($image.attr('role')).to.equal(undefined)
    })
    cy.get('span.sapMImg').should(($image) => {
      const rect = $image[0].getBoundingClientRect()
      expect(rect.width).to.equal(96)
      expect(rect.height).to.equal(64)
      expect($image[0].style.backgroundSize).to.equal('cover')
      expect($image[0].style.backgroundPosition).to.equal('initial')
    })
  })
})
