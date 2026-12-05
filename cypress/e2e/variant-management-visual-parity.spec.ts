describe('sap.m.VariantManagement Manage Views visual parity', () => {
  it('matches the OpenUI5 Manage Views dialog and responsive table geometry', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(1000, 720)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-variantmanagement--manage-views&viewMode=story&globals=ui5Density:cozy`)
    cy.get('#variant-management-manage-views-manage-dialog.sapMDialogOpen', { timeout: 20000 }).should('be.visible').then(($dialog) => {
      const dialog = $dialog[0]!
      const subHeader = dialog.querySelector('.sapMDialogSubHeader')!
      const search = subHeader.querySelector('.sapMSF')!
      const header = dialog.querySelector('.sapMVarMngmtManageList .sapMTableTH')!
      const favoriteColumn = dialog.querySelector('.sapMVarMngmtManageFavoriteColumn')!
      const nameColumn = dialog.querySelector('.sapMVarMngmtManageNameColumn')!
      const centeredHeaders = [...dialog.querySelectorAll('.sapMVarMngmtManageDefaultHeader, .sapMVarMngmtManageExecuteHeader')]
      const defaultLabel = dialog.querySelector('.sapMVarMngmtManageDefaultHeader .sapMColumnHeaderContent')!
      const rect = dialog.getBoundingClientRect()

      expect(getComputedStyle(dialog).position).to.equal('fixed')
      expect(rect.width).to.be.closeTo(640, 1)
      expect(rect.height).to.be.closeTo(375, 1)
      expect(search.getBoundingClientRect().top - subHeader.getBoundingClientRect().top).to.be.closeTo(0, 1)
      expect(header.getBoundingClientRect().height).to.be.closeTo(79, 1)
      expect(favoriteColumn.getBoundingClientRect().width).to.be.closeTo(56, 1)
      expect(nameColumn.getBoundingClientRect().width).to.be.closeTo(256, 1)
      expect(defaultLabel.getBoundingClientRect().height).to.be.lessThan(20)
      centeredHeaders.forEach((cell) => {
        const content = cell.querySelector('.sapMColumnHeaderContent')!
        const cellRect = cell.getBoundingClientRect()
        const contentRect = content.getBoundingClientRect()
        expect(Math.abs((cellRect.left + cellRect.right) / 2 - (contentRect.left + contentRect.right) / 2)).to.be.lessThan(1)
      })
    })
  })

  it('keeps the Manage Views dialog and pop-in fields usable on a narrow viewport', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(375, 800)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-variantmanagement--manage-views&viewMode=story&globals=ui5Density:cozy`)
    cy.document().then(document => document.fonts.ready)
    cy.get('#variant-management-manage-views-manage-dialog.sapMDialogOpen', { timeout: 20000 }).should('be.visible').then(($dialog) => {
      const dialog = $dialog[0]!
      const rect = dialog.getBoundingClientRect()
      const section = dialog.querySelector<HTMLElement>('.sapMDialogSection')!
      const sharingCells = [...dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtManageSharingCell')]
      const defaultCells = [...dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtManageDefaultCell')]
      const nameInput = dialog.querySelector<HTMLElement>('.sapMVarMngmtManageNameCell .sapMInputBase')!
      const nameInputs = [...dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtManageNameCell .sapMInputBase')]
      const defaultRadio = dialog.querySelector<HTMLElement>('.sapMVarMngmtManageDefaultCell .sapMRb')!
      const sharingValues = [...dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtManageSharingCell .sapMText')]
      const defaultRadios = [...dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtManageDefaultCell .sapMRb')]
      const favoriteIcons = [...dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtManageFavoriteCell .sapUiIcon')]
      const actionIcon = dialog.querySelector<HTMLElement>('.sapMVarMngmtManageActionCell .sapUiIcon')!

      expect(rect.x).to.be.closeTo(28, 1)
      expect(rect.y).to.be.closeTo(24, 1)
      expect(rect.width).to.be.closeTo(320, 1)
      expect(rect.height).to.be.closeTo(752, 1)
      expect(nameInput.getBoundingClientRect().x).to.be.closeTo(88.6, 0.5)
      expect(defaultRadio.getBoundingClientRect().x).to.be.closeTo(45, 0.5)
      expect(nameInputs).to.have.length(3)
      nameInputs.forEach((input, index) => expect(input.getBoundingClientRect().y).to.be.closeTo([172, 451, 730][index]!, 0.5))
      expect(sharingValues).to.have.length(3)
      sharingValues.slice(0, 2).forEach((value, index) => {
        expect(value.getBoundingClientRect().y).to.be.closeTo([226, 505][index]!, 0.5)
        expect(getComputedStyle(value).textAlign).to.equal('center')
      })
      expect(sharingValues[2]!.getBoundingClientRect().y).to.be.greaterThan(rect.bottom)
      expect(defaultRadios).to.have.length(3)
      defaultRadios.forEach((radio, index) => expect(radio.getBoundingClientRect().y).to.be.closeTo([271, 550, 829][index]!, 0.5))
      expect(defaultRadios[0]!.getAttribute('aria-checked')).to.equal('true')
      expect((defaultRadios[0]!.querySelector('input') as HTMLInputElement).checked).to.equal(true)
      defaultRadios.slice(1).forEach((radio) => {
        expect(radio.getAttribute('aria-checked')).to.equal('false')
        expect((radio.querySelector('input') as HTMLInputElement).checked).to.equal(false)
      })
      expect(favoriteIcons).to.have.length(3)
      favoriteIcons.forEach((icon, index) => expect(icon.getBoundingClientRect().y).to.be.closeTo([182.65625, 459, 738][index]!, 0.5))
      expect(actionIcon.getBoundingClientRect().left).to.be.within(rect.left, rect.right)
      expect(actionIcon.getBoundingClientRect().y).to.be.closeTo(452, 0.5)
      expect(dialog.querySelector('.sapMDialogResizeHandle')).not.to.equal(null)
      expect(section.scrollWidth).to.be.at.most(section.clientWidth)
      expect(section.scrollHeight).to.be.closeTo(885, 1)
      expect(sharingCells).to.have.length.greaterThan(0)
      expect(defaultCells).to.have.length.greaterThan(0)
      sharingCells.forEach(cell => expect(getComputedStyle(cell).display).to.equal('flex'))
      defaultCells.forEach(cell => expect(getComputedStyle(cell).display).to.equal('flex'))
    })
  })

  it('keeps compact mobile variant rows at SAPUI5 heights', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(375, 800)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-variantmanagement--manage-views&viewMode=story&globals=ui5Density:compact`)
    cy.get('#variant-management-manage-views-manage-dialog.sapMDialogOpen', { timeout: 20000 }).should('be.visible').then(($dialog) => {
      const dialog = $dialog[0]!
      const rows = [...dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtManageList > table.sapMListTbl > tbody > .sapMListTblRow')]
      const nameInputs = [...dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtManageNameCell .sapMInputBase')]
      const defaultRadios = [...dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtManageDefaultCell .sapMRb')]
      const executeCheckboxes = [...dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtManageExecuteCell .sapMCb')]
      const sharingValues = [...dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtManageSharingCell .sapMText')]

      expect(rows).to.have.length(3)
      expect(nameInputs).to.have.length(3)
      expect(defaultRadios).to.have.length(3)
      expect(executeCheckboxes).to.have.length(3)
      expect(sharingValues).to.have.length(3)
      rows.forEach((row, index) => {
        const rect = row.getBoundingClientRect()
        expect(rect.y).to.be.closeTo([133, 368, 603][index]!, 0.5)
        expect(rect.height).to.be.closeTo([235, 235, 236][index]!, 0.5)
      })
      nameInputs.forEach((input, index) => {
        expect(input.getBoundingClientRect().y).to.be.closeTo([141, 376, 611][index]!, 0.5)
      })
      defaultRadios.forEach((radio, index) => {
        expect(radio.getBoundingClientRect().y).to.be.closeTo([225, 460, 695][index]!, 0.5)
      })
      executeCheckboxes.forEach((checkbox, index) => {
        expect(checkbox.getBoundingClientRect().y).to.be.closeTo([286, 521, 756][index]!, 0.5)
      })
      sharingValues.forEach((value, index) => {
        expect(value.getBoundingClientRect().y).to.be.closeTo([180, 415, 650][index]!, 0.5)
      })
    })
  })
})
