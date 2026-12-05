function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.ImageContent', () => {
  it('matches SAP tile icon sizing and theme color in cozy and compact density', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-imagecontent--visual-parity-matrix&viewMode=story`)
    cy.get('.sapMImageContent').should('have.length', 3).each(($root, index) => {
      const root = $root[0]
      const icon = root.querySelector<HTMLElement>('.sapMImageContentImageIcon')!
      const rootRect = root.getBoundingClientRect()
      const iconStyle = getComputedStyle(icon)
      expect(rootRect.height).to.be.closeTo(62, 1)
      expect(rootRect.width).to.be.closeTo(144, 1)
      expect(iconStyle.fontSize).to.equal('28px')
      const probe = root.ownerDocument.createElement('span')
      probe.style.color = 'var(--sapTile_IconColor)'
      root.ownerDocument.body.append(probe)
      expect(iconStyle.color).to.equal(getComputedStyle(probe).color)
      probe.remove()
      if (index === 2)
        expect(root).to.have.attr('role', 'button')
    })
  })

  it('supports click and keyboard activation when the press event is observed', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-imagecontent--interactive&viewMode=story`)
    cy.get('.sapMImageContent').should('have.attr', 'role', 'button').and('have.attr', 'tabindex', '0')
    cy.get('.sapMImageContent').focus().type('{enter}')
    cy.get('[data-testid="press-count"]').should('have.text', '1')
    cy.get('.sapMImageContent').focus().type(' ')
    cy.get('[data-testid="press-count"]').should('have.text', '2')
    cy.get('.sapMImageContent').click()
    cy.get('[data-testid="press-count"]').should('have.text', '3')
  })

  it('updates focusability and accessible image semantics when Vue adds or removes a press listener', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-imagecontent--dynamic-press-listener&viewMode=story`)
    cy.get('.sapMImageContent').should('not.have.attr', 'tabindex')
    cy.get('.sapMImageContent').should('not.have.attr', 'role')
    cy.get('.sapMImageContentImageIcon').should('have.attr', 'aria-label', 'World map')

    cy.contains('Attach press listener').click()
    cy.get('.sapMImageContent').should('have.attr', 'tabindex', '0')
    cy.get('.sapMImageContent').should('have.attr', 'role', 'button')
    cy.get('.sapMImageContentImageIcon').should('have.attr', 'aria-hidden', 'true')

    cy.contains('Remove press listener').click()
    cy.get('.sapMImageContent').should('not.have.attr', 'tabindex')
    cy.get('.sapMImageContent').should('not.have.attr', 'role')
    cy.get('.sapMImageContentImageIcon').should('have.attr', 'aria-label', 'World map')
    cy.get('.sapMImageContentImageIcon').should('not.have.attr', 'aria-hidden')
  })

  it('renders the SAP inner Image for an empty source', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-imagecontent--empty-source&viewMode=story`)
    cy.get('.sapMImageContent > img.sapMImg.sapMImageContentImageIcon').should(($image) => {
      expect($image.length).to.equal(1)
      expect($image.attr('src') === undefined).to.equal(true)
      expect($image.attr('alt')).to.equal('')
    })
  })
})
