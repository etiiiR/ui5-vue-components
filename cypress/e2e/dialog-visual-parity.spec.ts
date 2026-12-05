describe('sap.m.Dialog Horizon visual parity', () => {
  it('uses the SAP dialog geometry and modal layer without default content padding', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(1280, 800)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-dialog--standard&viewMode=story&globals=ui5Density:cozy`)
    cy.get('#dialog-demo').should('be.visible').then(($dialog) => {
      const dialog = $dialog[0]!
      const titleGroup = dialog.querySelector<HTMLElement>('.sapMDialogTitleGroup')!
      const section = dialog.querySelector<HTMLElement>('.sapMDialogSection')!
      const scrollContent = dialog.querySelector<HTMLElement>('.sapMDialogScrollCont')!
      const footer = dialog.querySelector<HTMLElement>('.sapMDialogFooter')!
      const blockLayer = dialog.ownerDocument.querySelector<HTMLElement>('.sapMDialogBlockLayer')!
      const rect = dialog.getBoundingClientRect()

      expect(getComputedStyle(dialog).position).to.equal('fixed')
      expect(getComputedStyle(dialog).display).to.equal('flex')
      expect(getComputedStyle(dialog).borderRadius).to.equal('12px')
      expect(rect.width).to.equal(480)
      expect(titleGroup.getBoundingClientRect().height).to.equal(44)
      expect(section.getBoundingClientRect().top).to.equal(titleGroup.getBoundingClientRect().bottom)
      expect(getComputedStyle(scrollContent).padding).to.equal('0px')
      expect(footer.getBoundingClientRect().height).to.equal(44)
      expect(footer.getBoundingClientRect().bottom).to.equal(rect.bottom)
      expect(blockLayer.getBoundingClientRect().width).to.equal(1280)
      expect(blockLayer.getBoundingClientRect().height).to.equal(800)
      expect(getComputedStyle(blockLayer).opacity).to.equal('0.2')
    })
  })
})
