function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.Button visual parity matrix layout', () => {
  it('keeps diagnostic labels aligned and vertically centered beside every button', () => {
    cy.viewport(1200, 1200)
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-button--visual-parity-matrix&viewMode=story`)

    cy.get('.ui5-button-parity-row').should('have.length', 30).each(($row) => {
      const row = $row[0]
      const caption = row.querySelector<HTMLElement>('.parity-caption')!
      const button = row.querySelector<HTMLElement>('.sapMBtnBase')!
      const rowStyle = getComputedStyle(row)
      const captionStyle = getComputedStyle(caption)
      const captionRect = caption.getBoundingClientRect()
      const buttonRect = button.getBoundingClientRect()

      expect(caption.classList.contains('sapMLabel')).to.equal(true)
      expect(captionStyle.fontFamily).to.contain('72')
      expect(rowStyle.display).to.equal('flex')
      expect(rowStyle.alignItems).to.equal('center')
      expect(caption.getBoundingClientRect().width).to.equal(150)
      expect(captionRect.left).to.equal(row.getBoundingClientRect().left)
      expect(captionRect.top + captionRect.height / 2).to.be.closeTo(buttonRect.top + buttonRect.height / 2, 0.5)
    })
  })
})
