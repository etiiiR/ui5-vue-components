describe('dialog layout across content densities', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  for (const density of ['cozy', 'compact']) {
    function visitStory(storyId: string) {
      cy.visit(`${storybookUrl}/iframe.html?id=${storyId}&viewMode=story&globals=ui5Density:${density}`)
      cy.get('html', { timeout: 20000 }).should('have.class', density === 'compact' ? 'sapUiSizeCompact' : 'sapUiSizeCozy')
    }

    it(`fits the Manage Views search toolbar in ${density}`, () => {
      cy.viewport(1100, 800)
      visitStory('sap-m-variantmanagement--manage-views')
      cy.get('.sapMVarMngmtManageDialog', { timeout: 20000 }).should(($dialog) => {
        const dialog = $dialog[0]!
        const toolbar = dialog.querySelector('.sapMDialogSubHeader > .sapMIBar')!
        const content = dialog.querySelector('.sapMDialogSection')!
        expect(toolbar.getBoundingClientRect().bottom).to.be.closeTo(content.getBoundingClientRect().top, 0.5)
      })
    })

    it(`centers the newer personalization popup with its footer in view in ${density}`, () => {
      cy.viewport(1100, 820)
      visitStory('sap-m-p13n-popup--default')
      cy.get('#p13n-open', { timeout: 20000 }).click()
      cy.get('.sapMP13nPopup.sapMDialogOpen').should(($dialog) => {
        const { top, bottom } = $dialog[0]!.getBoundingClientRect()
        expect(top).to.be.greaterThan(0)
        expect(bottom).to.be.lessThan(820)
        expect(top).to.be.closeTo(820 - bottom, 1)
      })
    })
  }
})
