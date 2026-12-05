describe('sap.m.Avatar visual parity', () => {
  it('matches the SAP cozy size, circle geometry, initials and semantic role', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(600, 300)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-avatar--initials&viewMode=story`)
    cy.get('.sapFAvatar', { timeout: 60000 }).should('have.length', 1).then(($avatars) => {
      const avatar = $avatars[0]
      const rect = avatar.getBoundingClientRect()
      const style = getComputedStyle(avatar)
      expect(rect.width).to.equal(48)
      expect(rect.height).to.equal(48)
      expect(style.borderRadius).to.equal('50%')
      expect(avatar.getAttribute('role')).to.equal('img')
      expect(avatar.querySelector('.sapFAvatarInitialsHolder')?.textContent).to.equal('JD')
      expect(avatar.classList.contains('sapFAvatarColorAccent6')).to.equal(true)
    })
  })
})
